// Schreibt die Datenbank (Figuren, Klassen, Faehigkeiten, Gegenstaende, Ausruestung, Gegner, Gruppen, System-Texte).
// Aufruf: node db.mjs   (ueberschreibt die Dateien im Projekt)
import fs from 'fs';
import path from 'path';
import * as GESCHICHTE from './story_anfang_db.mjs';   // Geschichte S1-S6: CE 1 Weltkarte mit Ziel, CE 3 Ziel, Gegner 48, Truppe 68
import { PROJ } from './lib.mjs';
import { ACT, SW, VAR, IT, WP, AR, TR } from './ids.mjs';
import { gemeinsameEreignisse, truppenSeiten } from './story_teil2.mjs';   // Geschichte S7-S14: CE 2, 4, 5, 6 und Seite 2 der Endkampf-Gruppe
import { svAufstellung, svGroesse, seitenPluginEintragen } from './seite.mjs';

// Update v0.2 Punkt 6: Kampf in Seitenansicht. false = alte Frontansicht (Bilder, Aufstellung und Plugin schalten mit um).
const SEITENANSICHT = true;

const D = f => path.join(PROJ, 'data', f);
const read = f => JSON.parse(fs.readFileSync(D(f), 'utf8'));
const write = (f, arr) => fs.writeFileSync(D(f), JSON.stringify(arr));
const list = (n, make) => { const a = [null]; for (let i = 1; i <= n; i++) a.push(make(i)); return a; };

// ---------------- System ----------------
const sys = read('System.json');
const moor = JSON.parse(fs.readFileSync('C:/Claude/RPG Maker/RPG Maker MV/Das Haus am Moor/Projekt/data/System.json', 'utf8'));
sys.terms = moor.terms;                 // deutsche Menue- und Kampftexte (nur gelesen)
sys.terms.basic = ['Stufe', 'St', 'LP', 'LP', 'MP', 'MP', 'TP', 'TP', 'EP', 'EP'];
sys.gameTitle = JSON.parse(fs.readFileSync(new URL('../spielname.json', import.meta.url), 'utf8')).titel;   // Spielname: Werkzeuge/spielname.json
sys.title1Name = 'Tower1'; sys.title2Name = '';   // Titelbild aus dem RTP: der Turm im wirbelnden Himmel
sys.currencyUnit = 'G';
sys.locale = 'de_DE';
sys.partyMembers = [ACT.jorin];
sys.elements = ['', 'Physisch', 'Feuer', 'Eis', 'Blitz', 'Wasser', 'Erde', 'Wind', 'Licht', 'Schatten'];
sys.skillTypes = ['', 'Magie', 'Technik'];
sys.weaponTypes = ['', 'Dolch', 'Schwert', 'Stab', 'Faust'];
sys.armorTypes = ['', 'Kleidung', 'Leichte Rüstung', 'Schwere Rüstung', 'Schild', 'Schmuck'];
sys.equipTypes = ['', 'Waffe', 'Schild', 'Kopf', 'Körper', 'Schmuck'];
sys.switches = Array(101).fill(''); for (const [k, v] of Object.entries(SW)) sys.switches[v] = k;
sys.variables = Array(51).fill(''); sys.variables[VAR.siegel] = 'Siegel'; sys.variables[VAR.geheimnisse] = 'Geheimnisse';
sys.titleBgm = { name: 'Theme1', pan: 0, pitch: 100, volume: 80 };
sys.battleBgm = { name: 'Battle1', pan: 0, pitch: 100, volume: 80 };
for (const v of ['boat', 'ship', 'airship']) sys[v].bgm = { name: 'Ship2', pan: 0, pitch: 100, volume: 81 };   // Ship1 knackt an der Loop-Naht (WeltKlang, Abschnitt 3.4)
sys.optDisplayTp = true; sys.optExtraExp = true; sys.optSideView = SEITENANSICHT; sys.optFollowers = true;
// Angriffsbewegung und Waffenbild je Waffentyp (Index = wtypeId; Bilder aus img/system/Weapons1.png).
// type 0 = Stoß, 1 = Schwung, 2 = Schuss. Bild 1 Dolch, 2 Schwert, 6 Stab, 11 Handschuh.
// Ohne diese Liste gelten die 13 Einträge der Vorlage: Stab-Träger schwängen einen Flegel (3), Brakka eine Axt (4).
sys.attackMotions = [[0, 0], [1, 1], [1, 2], [1, 6], [0, 11]].map(([type, weaponImageId]) => ({ type, weaponImageId }));
if (sys.attackMotions.length !== sys.weaponTypes.length) throw new Error('db.mjs: attackMotions passt nicht zu weaponTypes');
for (const [k, v] of Object.entries(VAR)) if (!sys.variables[v]) sys.variables[v] = k;   // Namen der übrigen Variablen (Editor)
write('System.json', sys);

// ---------------- Faehigkeiten ----------------
const S = [];
const sk = (id, name, o) => { S[id] = { id, animationId: o.anim ?? 1, damage: { critical: !!o.crit, elementId: o.el ?? 0, formula: o.f || '0', type: o.dmgType ?? (o.f ? 1 : 0), variance: 20 },
  description: o.desc || '', effects: o.effects || [], hitType: o.hit ?? 1, iconIndex: o.icon ?? 76, message1: o.msg || ' setzt %1 ein!', message2: '', mpCost: o.mp || 0, name, note: '',
  occasion: o.occ ?? 1, repeats: o.rep || 1, requiredWtypeId1: 0, requiredWtypeId2: 0, scope: o.scope ?? 1, speed: o.speed || 0, stypeId: o.stype ?? 2, successRate: 100, tpCost: o.tp || 0, tpGain: o.tpg ?? 5 }; };
sk(1, 'Angriff', { f: 'a.atk * 4 - b.def * 2', el: -1, msg: ' greift an!', crit: true, icon: 76, stype: 0, tpg: 10 });
sk(2, 'Abwehr', { scope: 11, hit: 0, effects: [{ code: 21, dataId: 2, value1: 1, value2: 0 }], msg: ' wehrt ab.', icon: 81, stype: 0, speed: 2000, anim: 0 });
// Jorin (Held, Technik)
sk(10, 'Schwerthieb', { f: 'a.atk * 5 - b.def * 2', el: 1, anim: 6, mp: 3, icon: 97, desc: 'Ein kräftiger Hieb.', crit: true });
sk(11, 'Wirbelklinge', { f: 'a.atk * 4 - b.def * 2', el: 1, anim: 25, mp: 8, scope: 2, icon: 97, desc: 'Trifft alle Gegner.' });
sk(12, 'Kampfschrei', { scope: 8, hit: 0, anim: 51, mp: 6, effects: [{ code: 31, dataId: 2, value1: 4, value2: 0 }], icon: 10, desc: 'Erhöht den Angriff der Gruppe.', dmgType: 0 });
sk(13, 'Lichtschwert', { f: 'a.atk * 6 + a.mat * 2 - b.def * 2', el: 8, anim: 24, mp: 16, icon: 70, desc: 'Heiliger Schlag, stark gegen Schatten.' });
sk(14, 'Morgenstoß', { f: 'a.atk * 9 - b.def * 2', el: 8, anim: 117, mp: 30, icon: 70, desc: 'Die Kraft aller Siegel in einem Stoß.', crit: true });
// Selva (Magierin)
sk(20, 'Funke', { f: 'a.mat * 3 - b.mdf', el: 2, anim: 66, mp: 4, hit: 2, stype: 1, icon: 64, desc: 'Feuer auf einen Gegner.' });
sk(21, 'Frost', { f: 'a.mat * 3 - b.mdf', el: 3, anim: 71, mp: 4, hit: 2, stype: 1, icon: 65, desc: 'Eis auf einen Gegner.' });
sk(22, 'Blitz', { f: 'a.mat * 3 - b.mdf', el: 4, anim: 76, mp: 4, hit: 2, stype: 1, icon: 66, desc: 'Blitz auf einen Gegner.' });
sk(23, 'Feuersturm', { f: 'a.mat * 3 - b.mdf', el: 2, anim: 68, mp: 12, hit: 2, stype: 1, scope: 2, icon: 64, desc: 'Feuer auf alle Gegner.' });
sk(24, 'Eissturm', { f: 'a.mat * 3 - b.mdf', el: 3, anim: 73, mp: 12, hit: 2, stype: 1, scope: 2, icon: 65, desc: 'Eis auf alle Gegner.' });
sk(25, 'Gewitter', { f: 'a.mat * 3.5 - b.mdf', el: 4, anim: 78, mp: 16, hit: 2, stype: 1, scope: 2, icon: 66, desc: 'Blitze auf alle Gegner.' });
sk(26, 'Waldzorn', { f: 'a.mat * 6 - b.mdf', el: 6, anim: 89, mp: 28, hit: 2, stype: 1, scope: 2, icon: 68, desc: 'Die Wurzeln des Waldes erheben sich.' });
// Brakka (Raufbold)
sk(30, 'Doppelschlag', { f: 'a.atk * 3 - b.def * 2', el: 1, anim: 1, mp: 0, tp: 20, rep: 2, icon: 77, desc: 'Zwei schnelle Schläge.' });
sk(31, 'Felsfaust', { f: 'a.atk * 6 - b.def * 2', el: 6, anim: 39, tp: 35, icon: 68, desc: 'Ein Schlag wie ein Steinschlag.' });
sk(32, 'Bergschrei', { scope: 11, hit: 0, anim: 37, mp: 5, effects: [{ code: 31, dataId: 3, value1: 5, value2: 0 }, { code: 31, dataId: 2, value1: 5, value2: 0 }], icon: 10, desc: 'Brakka stärkt sich selbst.', dmgType: 0 });
sk(33, 'Erdbeben', { f: 'a.atk * 4 - b.def', el: 6, anim: 88, tp: 50, scope: 2, icon: 68, desc: 'Erschüttert alle Gegner.' });
// Mira (Heilerin)
sk(40, 'Heilen', { f: 'a.mat * 2 + 40', dmgType: 3, anim: 41, mp: 5, hit: 0, stype: 1, scope: 7, occ: 0, icon: 72, desc: 'Heilt einen Verbündeten.' });
sk(41, 'Großheilung', { f: 'a.mat * 2 + 60', dmgType: 3, anim: 43, mp: 14, hit: 0, stype: 1, scope: 8, occ: 0, icon: 72, desc: 'Heilt die ganze Gruppe.' });
sk(42, 'Reinigen', { anim: 45, mp: 4, hit: 0, stype: 1, scope: 7, occ: 0, icon: 72, effects: [4, 5, 6, 8, 10].map(s => ({ code: 22, dataId: s, value1: 1, value2: 0 })), desc: 'Entfernt Gift und andere Leiden.' });
sk(43, 'Wiederbeleben', { anim: 49, mp: 20, hit: 0, stype: 1, scope: 9, occ: 0, icon: 72, effects: [{ code: 22, dataId: 1, value1: 1, value2: 0 }, { code: 11, dataId: 0, value1: 0.5, value2: 0 }], desc: 'Holt einen Gefallenen zurück.' });
sk(44, 'Schutzwelle', { scope: 8, hit: 0, anim: 53, mp: 10, stype: 1, effects: [{ code: 31, dataId: 3, value1: 4, value2: 0 }, { code: 31, dataId: 5, value1: 4, value2: 0 }], icon: 15, desc: 'Erhöht die Abwehr der Gruppe.', dmgType: 0 });
sk(45, 'Gezeitenstrahl', { f: 'a.mat * 4 - b.mdf', el: 5, anim: 82, mp: 10, hit: 2, stype: 1, icon: 67, desc: 'Wasserstrahl auf einen Gegner.' });
// Fenn (Schurke)
sk(50, 'Stehlen', { anim: 16, mp: 0, tp: 10, icon: 84, desc: 'Stiehlt ein wenig Gold.', effects: [{ code: 44, dataId: 30, value1: 1, value2: 0 }], dmgType: 0 });
sk(51, 'Giftklinge', { f: 'a.atk * 4 - b.def * 2', el: 1, anim: 59, mp: 5, icon: 96, effects: [{ code: 21, dataId: 4, value1: 0.6, value2: 0 }], desc: 'Schnitt mit Gift.' });
sk(52, 'Schattenschritt', { f: 'a.atk * 3 + a.agi - b.def * 2', el: 9, anim: 17, mp: 8, rep: 3, scope: 3, icon: 96, desc: 'Drei schnelle Treffer auf zufällige Gegner.' });
sk(53, 'Rauchwolke', { scope: 2, hit: 0, anim: 35, mp: 8, icon: 84, effects: [{ code: 21, dataId: 5, value1: 0.6, value2: 0 }], desc: 'Blendet alle Gegner.', dmgType: 0 });
// Gegner
sk(80, 'Biss', { f: 'a.atk * 4 - b.def * 2', anim: 16, msg: ' beißt zu!' });
sk(81, 'Giftstachel', { f: 'a.atk * 3 - b.def * 2', anim: 11, effects: [{ code: 21, dataId: 4, value1: 0.3, value2: 0 }], msg: ' sticht mit Gift!' });
sk(82, 'Feueratem', { f: 'a.mat * 3 - b.mdf', el: 2, anim: 32, scope: 2, hit: 2, msg: ' speit Feuer!' });
sk(83, 'Eisatem', { f: 'a.mat * 3 - b.mdf', el: 3, anim: 32, scope: 2, hit: 2, msg: ' speit Eis!' });
sk(84, 'Schattenstoß', { f: 'a.mat * 4 - b.mdf', el: 9, anim: 101, hit: 2, msg: ' schleudert Schatten!' });
sk(85, 'Schattenwelle', { f: 'a.mat * 3 - b.mdf', el: 9, anim: 103, scope: 2, hit: 2, msg: ' entfesselt eine Schattenwelle!' });
sk(86, 'Wurzelgriff', { f: 'a.atk * 3 - b.def', anim: 57, effects: [{ code: 21, dataId: 11, value1: 0.3, value2: 0 }], msg: ' umschlingt mit Wurzeln!' });
sk(87, 'Steinwurf', { f: 'a.atk * 5 - b.def * 2', el: 6, anim: 86, msg: ' wirft einen Felsbrocken!' });
sk(88, 'Schlafstaub', { scope: 2, hit: 2, anim: 33, effects: [{ code: 21, dataId: 10, value1: 0.4, value2: 0 }], msg: ' verstreut Schlafstaub!', dmgType: 0 });
sk(89, 'Heilen (Gegner)', { f: 'a.mat * 2 + 50', dmgType: 3, anim: 41, scope: 11, hit: 0, msg: ' heilt sich.' });
sk(90, 'Wasserstrudel', { f: 'a.mat * 3 - b.mdf', el: 5, anim: 83, scope: 2, hit: 2, msg: ' ruft einen Strudel!' });
sk(91, 'Wüstensturm', { f: 'a.mat * 3 - b.mdf', el: 7, anim: 93, scope: 2, hit: 2, msg: ' entfacht einen Sandsturm!' });
const skills = [null]; for (let i = 1; i < S.length; i++) skills.push(S[i] || { id: i, animationId: 0, damage: { critical: false, elementId: 0, formula: '0', type: 0, variance: 20 }, description: '', effects: [], hitType: 0, iconIndex: 0, message1: '', message2: '', mpCost: 0, name: '', note: '', occasion: 3, repeats: 1, requiredWtypeId1: 0, requiredWtypeId2: 0, scope: 0, speed: 0, stypeId: 0, successRate: 100, tpCost: 0, tpGain: 0 });
write('Skills.json', skills);

// ---------------- Klassen ----------------
const curve = (lv1, lv99) => Array.from({ length: 100 }, (_, l) => Math.round(lv1 + (lv99 - lv1) * Math.pow(Math.max(0, l - 1) / 98, 1.15)));
const baseTraits = [{ code: 23, dataId: 0, value: 1 }, { code: 22, dataId: 0, value: 0.95 }, { code: 22, dataId: 1, value: 0.05 }, { code: 22, dataId: 2, value: 0.04 }];
const cls = (id, name, p, wtypes, atypes, stypes, learn, extra = []) => ({ id, expParams: [30, 20, 30, 30], name, note: '',
  traits: [...baseTraits, ...wtypes.map(w => ({ code: 51, dataId: w, value: 1 })), ...atypes.map(a => ({ code: 52, dataId: a, value: 1 })), ...stypes.map(s => ({ code: 41, dataId: s, value: 1 })), ...extra],
  learnings: learn.map(([level, skillId]) => ({ level, note: '', skillId })), params: p.map(([a, b]) => curve(a, b)) });
const classes = [null,
  cls(1, 'Held', [[450, 7500], [40, 900], [16, 420], [14, 380], [10, 280], [12, 320], [14, 330], [12, 300]], [2], [1, 2, 3, 4], [2], [[2, 10], [6, 12], [12, 11], [20, 13], [32, 14]]),
  cls(2, 'Magierin', [[300, 5200], [80, 1800], [8, 230], [9, 250], [20, 520], [16, 430], [13, 320], [14, 330]], [3], [1, 5], [1], [[1, 20], [3, 21], [5, 22], [10, 23], [14, 24], [18, 25], [30, 26]]),
  cls(3, 'Raufbold', [[560, 9000], [20, 500], [20, 480], [16, 420], [6, 180], [10, 260], [12, 300], [10, 260]], [4], [1, 2], [2], [[1, 30], [6, 32], [12, 31], [22, 33]], [{ code: 22, dataId: 2, value: 0.1 }]),
  cls(4, 'Heilerin', [[340, 5800], [70, 1600], [9, 240], [11, 290], [16, 440], [20, 520], [12, 300], [16, 380]], [3], [1, 5], [1], [[1, 40], [4, 42], [8, 45], [12, 41], [16, 44], [24, 43]]),
  cls(5, 'Schurke', [[380, 6200], [36, 800], [14, 380], [11, 300], [10, 260], [11, 280], [22, 520], [20, 480]], [1], [1, 2, 5], [2], [[1, 50], [3, 51], [9, 53], [15, 52]], [{ code: 22, dataId: 1, value: 0.12 }, { code: 22, dataId: 2, value: 0.12 }])
];
write('Classes.json', classes);

// ---------------- Figuren ----------------
const actor = (id, name, nick, classId, ch, idx, equips, profile, level = 1) => {
  // RTP-Regel: Laufbild ActorN Nr. i (0–7) gehört zu Kampfbild ActorN_(i+1)
  const battlerName = SEITENANSICHT ? `${ch}_${idx + 1}` : '';
  if (battlerName && !fs.existsSync(path.join(PROJ, 'img/sv_actors', battlerName + '.png')))
    throw new Error(`db.mjs: Kampfbild img/sv_actors/${battlerName}.png fehlt (${name})`);
  return { id, battlerName, characterIndex: idx, characterName: ch, classId, equips, faceIndex: idx, faceName: ch,
    traits: [], initialLevel: level, maxLevel: 99, name, nickname: nick, note: '', profile };
};
write('Actors.json', [null,
  actor(1, 'Jorin', 'der Bauernsohn', 1, 'Actor1', 4, [WP.holzschwert, AR.holzschild, 0, AR.stoffkleid, 0], 'Junger Bauer aus Lindenfeld.\nMutig, manchmal zu schnell.'),
  actor(2, 'Selva', 'Hüterin des Waldes', 2, 'Actor3', 7, [WP.eichenstab, 0, AR.zauberhut, AR.stoffkleid, 0], 'Magierin vom Waldvolk aus Sylvenheim.\nSpricht mit Bäumen.', 6),
  actor(3, 'Brakka', 'die Felsfaust', 3, 'Actor1', 2, [WP.lederfaust, 0, 0, AR.lederruestung, 0], 'Raufbold vom Bergvolk aus Felsenhall.\nLacht laut, schlägt härter.', 9),
  actor(4, 'Mira', 'Stimme der Gezeiten', 4, 'Actor2', 3, [WP.heilerstab, 0, 0, AR.stoffkleid, 0], 'Heilerin vom Gezeitenvolk aus Möwenkap.\nRuhig wie die See bei Ebbe.', 4),
  actor(5, 'Fenn', 'der Sandfuchs', 5, 'Actor3', 6, [WP.dolch, 0, AR.lederkappe, AR.lederruestung, 0], 'Schurke vom Sandvolk aus der Oase Sahir.\nKnackt jedes Schloss.', 8)
]);

// ---------------- Gegenstaende ----------------
const item = (id, name, o) => ({ id, animationId: o.anim ?? 41, consumable: o.key ? false : true, damage: { critical: false, elementId: o.el ?? 0, formula: o.f || '0', type: o.dmgType ?? 0, variance: 20 },
  description: o.desc || '', effects: o.effects || [], hitType: o.hit ?? 0, iconIndex: o.icon ?? 176, itypeId: o.key ? 2 : 1, name, note: '', occasion: o.occ ?? (o.key ? 3 : 0), price: o.price ?? 0,
  repeats: 1, scope: o.scope ?? 7, speed: 0, successRate: 100, tpGain: 0 });
const I = [null];
const addI = (id, name, o) => { I[id] = item(id, name, o); };
addI(IT.heiltrank, 'Heiltrank', { price: 30, icon: 176, effects: [{ code: 11, dataId: 0, value1: 0, value2: 150 }], desc: 'Stellt 150 LP wieder her.' });
addI(IT.grHeiltrank, 'Großer Heiltrank', { price: 150, icon: 177, effects: [{ code: 11, dataId: 0, value1: 0, value2: 600 }], desc: 'Stellt 600 LP wieder her.' });
addI(IT.manatrank, 'Manatrank', { price: 80, icon: 178, effects: [{ code: 12, dataId: 0, value1: 0, value2: 50 }], desc: 'Stellt 50 MP wieder her.' });
addI(IT.gegengift, 'Gegengift', { price: 15, icon: 179, anim: 45, effects: [{ code: 22, dataId: 4, value1: 1, value2: 0 }], desc: 'Heilt Gift.' });
addI(IT.phoenix, 'Phönixfeder', { price: 300, icon: 182, anim: 49, scope: 9, effects: [{ code: 22, dataId: 1, value1: 1, value2: 0 }, { code: 11, dataId: 0, value1: 0.3, value2: 0 }], desc: 'Weckt einen Gefallenen auf.' });
addI(IT.elixier, 'Elixier', { price: 1000, icon: 180, scope: 8, effects: [{ code: 11, dataId: 0, value1: 1, value2: 0 }, { code: 12, dataId: 0, value1: 1, value2: 0 }], desc: 'Volle LP und MP für alle.' });
addI(IT.rauchkugel, 'Rauchkugel', { price: 40, icon: 189, occ: 1, scope: 11, anim: 35, effects: [{ code: 41, dataId: 0, value1: 0, value2: 0 }], desc: 'Sichere Flucht aus dem Kampf.' });
addI(IT.feuerbombe, 'Feuerbombe', { price: 60, icon: 64, occ: 1, scope: 2, anim: 68, hit: 0, f: '120', dmgType: 1, el: 2, desc: '120 Feuerschaden an allen Gegnern.' });
addI(IT.wanderbrot, 'Wanderbrot', { price: 10, icon: 181, effects: [{ code: 11, dataId: 0, value1: 0, value2: 60 }], desc: 'Stellt 60 LP wieder her. Lecker!' });
const keyI = [[IT.siegelWald, 'Waldsiegel', 'Ein grüner Stein mit Blattmuster.'], [IT.siegelBerg, 'Bergsiegel', 'Ein schwerer grauer Stein.'], [IT.siegelSand, 'Sandsiegel', 'Ein warmer goldener Stein.'],
  [IT.siegelMoor, 'Moorsiegel', 'Ein feuchter dunkler Stein.'], [IT.siegelFrost, 'Frostsiegel', 'Ein eiskalter blauer Stein.'], [IT.siegelMeer, 'Meersiegel', 'Ein Stein, der nach Salz riecht.'],
  [IT.honig, 'Königshonig', 'Goldener Honig aus der Bienenhöhle.'], [IT.weltkarte, 'Weltkarte', 'Taste: Karte in Gegenständen benutzen.'], [IT.bootSchein, 'Bootsschein', 'Erlaubt, das Boot in Möwenkap zu nehmen.'],
  [IT.minenSchluessel, 'Minenschlüssel', 'Öffnet das Tor der Alten Zwergenmine.']];
keyI.forEach(([id, name, desc], k) => addI(id, name, { key: true, icon: 160 + k, desc }));
I[IT.weltkarte].occasion = 2; I[IT.weltkarte].scope = 0; I[IT.weltkarte].effects = [{ code: 44, dataId: 1, value1: 1, value2: 0 }];
addI(IT.sternenbuch, 'Sternenbuch', { key: true, icon: 187, desc: 'Morvaks altes Buch über die Sterne.\nVorne steht: „Für M., von B.“' });   // Bertas Geheimnis (S8)
for (let i = 1; i < I.length; i++) if (!I[i]) I[i] = item(i, '', { key: true, icon: 0 });
write('Items.json', I);

// ---------------- Waffen ----------------
const wpn = (id, name, wtype, atk, mat, price, icon, el = 1, extra = [], desc = '') => ({ id, animationId: [0, 11, 6, 1, 1][wtype], description: desc, etypeId: 1,
  traits: [{ code: 31, dataId: el, value: 0 }, { code: 22, dataId: 0, value: 0 }, ...extra], iconIndex: icon, name, note: '', params: [0, 0, atk, 0, mat, 0, 0, 0], price, wtypeId: wtype });
const W = [null,
  wpn(1, 'Holzschwert', 2, 8, 0, 60, 97), wpn(2, 'Eisenschwert', 2, 18, 0, 300, 97), wpn(3, 'Stahlschwert', 2, 32, 0, 1200, 97), wpn(4, 'Runenschwert', 2, 52, 10, 4000, 97),
  wpn(5, 'Eichenstab', 3, 4, 10, 80, 101), wpn(6, 'Kristallstab', 3, 8, 24, 900, 101), wpn(7, 'Sternenstab', 3, 12, 45, 3800, 101),
  wpn(8, 'Lederfäuste', 4, 12, 0, 100, 106), wpn(9, 'Eisenfäuste', 4, 26, 0, 700, 106), wpn(10, 'Drachenfäuste', 4, 50, 0, 4200, 106),
  wpn(11, 'Dolch', 1, 10, 0, 70, 96), wpn(12, 'Krummdolch', 1, 22, 0, 650, 96), wpn(13, 'Schattendolch', 1, 44, 0, 3900, 96, 9),
  wpn(14, 'Heilerstab', 3, 5, 12, 90, 101), wpn(15, 'Muschelstab', 3, 9, 26, 950, 101, 5), wpn(16, 'Lichtstab', 3, 13, 46, 4000, 101, 8),
  wpn(17, 'Morgenklinge', 2, 80, 30, 0, 97, 8, [], 'Die legendäre Klinge der sechs Völker.')
];
write('Weapons.json', W);

// ---------------- Ruestungen ----------------
const arm = (id, name, atype, etype, def, mdf, price, icon, extra = [], params = null) => ({ id, atypeId: atype, description: '', etypeId: etype, traits: [{ code: 22, dataId: 1, value: 0 }, ...extra],
  iconIndex: icon, name, note: '', params: params || [0, 0, 0, def, 0, mdf, 0, 0], price });
write('Armors.json', [null,
  arm(1, 'Holzschild', 4, 2, 6, 2, 60, 128), arm(2, 'Eisenschild', 4, 2, 14, 4, 450, 128), arm(3, 'Spiegelschild', 4, 2, 24, 18, 2500, 129),
  arm(4, 'Lederkappe', 1, 3, 4, 2, 50, 130), arm(5, 'Eisenhelm', 3, 3, 12, 3, 500, 131), arm(6, 'Zauberhut', 1, 3, 3, 10, 400, 130),
  arm(7, 'Stoffkleid', 1, 4, 5, 5, 40, 135), arm(8, 'Lederrüstung', 2, 4, 12, 4, 200, 136), arm(9, 'Kettenhemd', 3, 4, 22, 6, 900, 137),
  arm(10, 'Magierrobe', 1, 4, 10, 22, 1100, 135), arm(11, 'Plattenpanzer', 3, 4, 40, 10, 3500, 137),
  arm(12, 'Glücksring', 5, 5, 0, 0, 800, 145, [], [0, 0, 0, 0, 0, 0, 0, 30]), arm(13, 'Lebensamulett', 5, 5, 0, 0, 1500, 146, [], [200, 0, 0, 0, 0, 0, 0, 0]),
  arm(14, 'Windstiefel', 5, 5, 0, 0, 1200, 147, [], [0, 0, 0, 0, 0, 0, 25, 0]), arm(15, 'Frostmantel', 5, 5, 6, 12, 1800, 148, [{ code: 11, dataId: 3, value: 0.5 }]),
  arm(16, 'Sonnenamulett', 5, 5, 0, 15, 2000, 149, [{ code: 11, dataId: 9, value: 0.5 }])
]);

// ---------------- Gegner ----------------
// [name, battler, tier, skills, element-Schwaeche, hue, mult]
const EN = [];
const mkEnemy = (id, name, img, tier, acts = [], o = {}) => {
  const m = o.mult || 1, t = tier;
  const sm = o.boss ? 1.1 : Math.sqrt(m), sd = o.boss ? 1.0 : Math.sqrt(m);
  const hp = Math.round((40 + 55 * Math.pow(t, 1.7)) * m), atk = Math.round((10 + 11 * t) * (o.atkm || 1) * sm), def = Math.round((6 + 9 * t) * sd);
  const mat = Math.round((8 + 11 * t) * (o.matm || 1) * sm), mdf = Math.round((6 + 9 * t) * sd), agi = Math.round(10 + 8 * t), luk = 10 + 4 * t;
  EN[id] = { id, name, battlerName: img, battlerHue: o.hue || 0, note: '', exp: Math.round((6 + 9 * Math.pow(t, 1.6)) * m * 2), gold: Math.round((4 + 7 * Math.pow(t, 1.5)) * m),
    params: [hp, Math.round(20 + 10 * t), atk, def, mat, mdf, agi, luk],
    traits: [{ code: 22, dataId: 0, value: 0.95 }, { code: 22, dataId: 1, value: 0.05 }, { code: 31, dataId: 1, value: 0 }, ...(o.weak || []).map(e => ({ code: 11, dataId: e, value: 2 })), ...(o.resist || []).map(e => ({ code: 11, dataId: e, value: 0.5 })), ...(o.boss ? [8, 9, 10, 11, 12].map(s => ({ code: 14, dataId: s, value: 1 })) : [])],
    actions: [{ conditionParam1: 0, conditionParam2: 0, conditionType: 0, rating: 5, skillId: 1 }, ...acts.map(s => ({ conditionParam1: 0, conditionParam2: 0, conditionType: 0, rating: 5, skillId: s }))],
    dropItems: [{ dataId: o.drop || IT.heiltrank, denominator: o.boss ? 1 : 8, kind: 1 }, { dataId: IT.manatrank, denominator: 20, kind: o.boss ? 0 : 1 }, { dataId: 1, denominator: 1, kind: 0 }] };
};
// Wiese / Strand (Stufe 1-2)
mkEnemy(1, 'Schleimling', 'Slime', 1); mkEnemy(2, 'Feldratte', 'Rat', 1, [80]); mkEnemy(3, 'Wespe', 'Hornet', 1.3, [81]); mkEnemy(4, 'Fledermaus', 'Bat', 1.5, [80]);
mkEnemy(5, 'Strandkrabbler', 'Sahuagin', 2, [80], { hue: 160 }); mkEnemy(6, 'Qualle', 'Jellyfish', 2, [81], { weak: [4] });
// Wald (2-3)
mkEnemy(7, 'Waldspinne', 'Spider', 2.3, [81]); mkEnemy(8, 'Würgranke', 'Plant', 2.5, [86, 88], { weak: [2] }); mkEnemy(9, 'Waldwolf', 'Werewolf', 2.8, [80]); mkEnemy(10, 'Irrlicht', 'Willowisp', 2.6, [84], { matm: 1.3 });
// Sumpf (3)
mkEnemy(11, 'Moorleiche', 'Zombie', 3.2, [81], { weak: [2, 8] }); mkEnemy(12, 'Sumpfschlange', 'Snake', 3, [81]); mkEnemy(13, 'Nebelgeist', 'Ghost', 3.4, [84], { weak: [8] });
// Steppe / Wueste (3-4)
mkEnemy(14, 'Skorpion', 'Scorpion', 3.4, [81]); mkEnemy(15, 'Basilisk', 'Cockatrice', 3.8, [80]); mkEnemy(16, 'Sandgeist', 'Firespirit', 3.8, [82, 91], { weak: [3, 5] }); mkEnemy(17, 'Schatzmimik', 'Mimic', 4, [80], { mult: 1.4, drop: IT.grHeiltrank });
// Berge (4)
mkEnemy(18, 'Ork', 'Orc', 4, [87]); mkEnemy(19, 'Oger', 'Ogre', 4.6, [87], { mult: 1.3 }); mkEnemy(20, 'Gargyl', 'Gargoyle', 4.4, [84], { resist: [1] }); mkEnemy(21, 'Erdgeist', 'Earthspirit', 4.2, [87], { weak: [7] });
// Schnee (4-5)
mkEnemy(22, 'Schneewolf', 'Werewolf', 4.6, [80], { hue: 200, weak: [2] }); mkEnemy(23, 'Eisgeist', 'Waterspirit', 4.8, [83], { hue: 180, weak: [2] }); mkEnemy(24, 'Frostriese', 'Irongiant', 5.2, [87], { mult: 1.4, hue: 190, weak: [2] }); mkEnemy(25, 'Sturmgeist', 'Windspirit', 5, [91]);
// Schattenland (6)
mkEnemy(26, 'Schattendämon', 'Demon', 6, [84, 85], { weak: [8] }); mkEnemy(27, 'Sensenmann', 'Death', 6.4, [84], { weak: [8] }); mkEnemy(28, 'Vampir', 'Vampire', 6.2, [84], { weak: [8, 2] });
mkEnemy(29, 'Chimäre', 'Chimera', 6.6, [82], { mult: 1.4 }); mkEnemy(30, 'Starrauge', 'Gazer', 6, [85, 88], { weak: [8] });
// Hoehlen-Allerlei
mkEnemy(31, 'Höhlenschleim', 'Slime', 2, [], { hue: 100 }); mkEnemy(32, 'Skelett', 'Skeleton', 3.5, [80], { weak: [8] }); mkEnemy(33, 'Grabpuppe', 'Puppet', 4, [88]);
mkEnemy(34, 'Wurzeltroll', 'Ogre', 2.8, [86], { hue: 90 });
// Bosse
mkEnemy(40, 'Hornissenkönigin', 'Hornet', 1.6, [81], { mult: 3, boss: true, hue: 30, drop: IT.heiltrank });
mkEnemy(41, 'Wurzelgeist', 'Plant', 3.5, [86, 88, 89], { mult: 5, boss: true, hue: 300, weak: [2], drop: IT.grHeiltrank });
mkEnemy(42, 'Steinriese', 'Irongiant', 4.5, [87], { mult: 5.5, boss: true, weak: [5], drop: IT.grHeiltrank });
mkEnemy(43, 'Grabwächterin', 'Lamia', 4.5, [82, 91, 88], { mult: 5.5, boss: true, weak: [5], drop: IT.grHeiltrank });
mkEnemy(44, 'Moorhydra', 'Snake', 4.5, [81, 90], { mult: 5.5, boss: true, hue: 120, weak: [2], drop: IT.grHeiltrank });
mkEnemy(45, 'Frostdrache', 'Dragon', 5.5, [83, 80], { mult: 6, boss: true, hue: 180, weak: [2], drop: IT.elixier });
mkEnemy(46, 'Tiefenkraken', 'Jellyfish', 5, [90, 81], { mult: 6, boss: true, hue: 260, weak: [4], drop: IT.elixier });
mkEnemy(47, 'Morvak, der Schattenweber', 'Darklord', 8, [84, 85, 85], { mult: 15, boss: true, weak: [8], drop: IT.elixier });   // mult 15: Morgenklinge und Lichtschwäche (v0.2)
const enemies = [null]; for (let i = 1; i <= 47; i++) enemies.push(EN[i] || { ...EN[1], id: i, name: '' });
{ const g = GESCHICHTE.gegner48(enemies[1]); enemies[g.id] = g; }   // Schattenfetzen (Lernkampf S5)
write('Enemies.json', enemies);

// ---------------- Gruppen ----------------
const tpage = () => ({ conditions: { actorHp: 50, actorId: 1, actorValid: false, enemyHp: 50, enemyIndex: 0, enemyValid: false, switchId: 1, switchValid: false, turnA: 0, turnB: 0, turnEnding: false, turnValid: false }, list: [{ code: 0, indent: 0, parameters: [] }], span: 0 });
const troop = (id, ids, name) => { const n = ids.length;
  // Seitenansicht: Aufstellung aus den Bildgrößen (seite.mjs, Spezifikation Seitenansicht Abschnitt 4)
  const pos = SEITENANSICHT ? svAufstellung(ids.map(e => svGroesse(EN[e].battlerName)))
    : (n === 1 ? [408] : n === 2 ? [300, 516] : n === 3 ? [220, 408, 596] : [160, 330, 490, 660]).map(x => ({ x, y: 436 }));
  return { id, name: name || ids.map(i => EN[i].name).join(', '), members: ids.map((e, k) => ({ enemyId: e, x: pos[k].x, y: pos[k].y, hidden: false })), pages: [tpage()] }; };
export const TROOPS = {
  wiese: [[1, 1], [2, 2], [1, 3], [3], [2, 1]], strand: [[5, 5], [6, 6], [5, 6], [6, 1, 6]],
  wald: [[7, 7], [8], [9, 7], [10, 10], [9, 9]], sumpf: [[11, 12], [12, 12], [13, 11], [11, 13, 11]],
  steppe: [[14, 15], [15, 15], [14, 14, 14], [17]], wueste: [[14, 16], [16, 16], [15, 16], [17]],
  berg: [[18, 18], [19], [20, 18], [21, 21]], schnee: [[22, 22], [23, 22], [24], [25, 23]],
  schatten: [[30, 26], [27], [28, 26], [29], [30, 30]], hoehle: [[31, 31], [4, 31], [31, 4, 4]], bienen: [[4], [3, 1], [1, 1], [3, 3]], gruft: [[32, 32], [33, 32], [32, 33, 32]], wurzel: [[34, 8], [8, 7], [34, 7]]
};
// wurzel [34, 7] statt [34, 34]: zwei Trolle (469×417) passen in der Seitenansicht nicht nebeneinander (Spezifikation Seitenansicht 8, E2)
// schatten [30, 26] statt [26, 26] (Nachbesserung 1): zwei Schattendaemonen (328×338) verdeckten sich in der Seitenansicht stark (hinten
// nur 57 % sichtbar). Das Starrauge (183×216) hat dieselben Werte (LP, Angriff, EXP, Gold), die Gruppe bleibt gleich stark.
const troops = [null]; const troopIdx = {}; let tid = 1;
for (const [k, arr] of Object.entries(TROOPS)) { troopIdx[k] = []; for (const t of arr) { troops[tid] = troop(tid, t); troopIdx[k].push(tid); tid++; } }
const bosses = [[TR.bienenBoss, [40, 3]], [TR.wurzelBoss, [41]], [TR.mineBoss, [42]], [TR.grabBoss, [43, 33]], [TR.tempelBoss, [44]], [TR.grotteBoss, [45]], [TR.inselBoss, [46, 6, 6]], [TR.endBoss, [47]]];
{ const g = GESCHICHTE.truppe68(tpage);   // Schattenüberfall (Lernkampf S5)
  // Seitenansicht: Aufstellung aus den Bildgrößen wie bei allen Gruppen (seite.mjs); die festen Werte der Frontansicht verdeckten die Gruppe
  if (SEITENANSICHT) { const pos = svAufstellung(g.members.map(m => svGroesse(enemies[m.enemyId].battlerName))); g.members.forEach((m, k) => { m.x = pos[k].x; m.y = pos[k].y; }); }
  troops[g.id] = g; }
for (let i = tid; i < 60; i++) troops[i] = troop(i, [1], '');
for (const [id, m] of bosses) troops[id] = troop(id, m);
for (const [id, seiten] of Object.entries(truppenSeiten())) troops[id].pages.push(...seiten);   // Endkampf: Morvak bei 50 % LP (S12)
write('Troops.json', troops);
fs.writeFileSync(new URL('./troops.json', import.meta.url), JSON.stringify(troopIdx));

// ---------------- Zustaende: deutsche Texte ----------------
const st = read('States.json');
const ger = { 1: ['Kampfunfähig', ' fällt!', ' fällt!', '', ' steht wieder auf!'], 2: ['Abwehr', '', '', '', ''], 4: ['Gift', ' ist vergiftet!', ' ist vergiftet!', '', ' ist nicht mehr vergiftet.'],
  5: ['Blind', ' ist geblendet!', ' ist geblendet!', '', ' sieht wieder.'], 6: ['Stumm', ' ist verstummt!', ' ist verstummt!', '', ' kann wieder sprechen.'],
  7: ['Wut', ' rast vor Wut!', ' rast vor Wut!', '', ' beruhigt sich.'], 8: ['Verwirrt', ' ist verwirrt!', ' ist verwirrt!', '', ' ist wieder klar.'],
  9: ['Betört', ' ist betört!', ' ist betört!', '', ' kommt zu sich.'], 10: ['Schlaf', ' schläft ein!', ' schläft ein!', ' schläft.', ' wacht auf!'], 11: ['Gelähmt', ' ist gelähmt!', ' ist gelähmt!', '', ' kann sich wieder bewegen.'], 12: ['Betäubt', ' ist betäubt!', ' ist betäubt!', '', ' ist wieder bei sich.'] };
for (const [id, [name, m1, m2, m3, m4]] of Object.entries(ger)) if (st[id]) Object.assign(st[id], { name, message1: m1, message2: m2, message3: m3, message4: m4 });
// Gift fairer fuer den Anfang: 5 % statt 10 % pro Runde, endet nach dem Kampf
if (st[4]) { st[4].traits = st[4].traits.map(t => t.code === 22 && t.dataId === 7 ? { ...t, value: -0.05 } : t); st[4].removeAtBattleEnd = true; }
write('States.json', st);
await import('./db_funde.mjs');   // Fundstücke: Zustände 11/12, Schmuck für Held und Raufbold, Menütexte, Beschreibungen

// ---------------- Allgemeine Ereignisse ----------------
const ce = (id, name, list) => ({ id, list: [...list.map(c => ({ indent: 0, ...c })), { code: 0, indent: 0, parameters: [] }], name, switchId: 1, trigger: 0 });
const CE = [null];
for (const [id, c] of Object.entries(GESCHICHTE.gemeinsameEreignisse())) CE[id] = ce(+id, c.name, c.list);   // Weltkarte mit Ziel und Tipp, Ziel
CE[30] = ce(30, 'Stehlen', [
  { code: 355, indent: 0, parameters: ['var g = 15 + Math.randomInt(50); $gameParty.gainGold(g); $gameVariables.setValue(3, g);'] },
  { code: 101, indent: 0, parameters: ['', 0, 0, 2] }, { code: 401, indent: 0, parameters: ['Fenn hat \\V[3] Gold stibitzt!'] }
]);
for (const [id, c] of Object.entries(gemeinsameEreignisse())) CE[id] = ce(+id, c.name, c.list);   // Wendepunkt, Turmtor, Nachtgespräch, Morgenklinge
for (let i = 1; i <= 30; i++) if (!CE[i]) CE[i] = ce(i, '', []);
write('CommonEvents.json', CE);

// WeltSeitenansicht in js/plugins.js eintragen bzw. an SEITENANSICHT anpassen (seite.mjs; nur anhängen, nichts umsortieren)
seitenPluginEintragen(SEITENANSICHT);

console.log('Datenbank geschrieben:', Object.keys(troopIdx).map(k => k + ' ' + troopIdx[k].join('/')).join(' | '));
