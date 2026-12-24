// Inhalt fuer Wohnhaeuser: Jedes betretbare Haus bietet etwas (Qualitaet ueber Quantitaet).
// Angebote: Aufgabe (Gegenstand bringen -> Belohnung), Truhe, Hinweis (Weg zu einem Dungeon + kleines Geschenk),
// Heilen, Tausch, Geschichten (Erfahrung), Essen.
import fs from 'fs';
import path from 'path';
import { PROJ } from './lib.mjs';
import { IT, WP, AR } from './ids.mjs';

const load = f => JSON.parse(fs.readFileSync(path.join(PROJ, 'data', f), 'utf8'));
let NAMES = null;
const names = () => NAMES || (NAMES = { item: load('Items.json'), weapon: load('Weapons.json'), armor: load('Armors.json') });
const nameOf = (kind, id) => names()[kind][id].name;

// Belohnungen je Stufe des Ortes (0 = Start, 5 = spaet)
const REWARD = [
  [['armor', AR.lederkappe], ['armor', AR.holzschild], ['weapon', WP.dolch], ['armor', AR.stoffkleid]],
  [['armor', AR.lederruestung], ['weapon', WP.eichenstab], ['weapon', WP.lederfaust], ['armor', AR.zauberhut], ['armor', AR.gluecksring]],
  [['weapon', WP.eisenschwert], ['armor', AR.eisenhelm], ['armor', AR.eisenschild], ['weapon', WP.heilerstab], ['armor', AR.windstiefel]],
  [['weapon', WP.krummdolch], ['weapon', WP.eisenfaust], ['armor', AR.kettenhemd], ['armor', AR.magierrobe], ['armor', AR.lebensamulett]],
  [['weapon', WP.kristallstab], ['weapon', WP.muschelstab], ['armor', AR.spiegelschild], ['armor', AR.sonnenamulett], ['armor', AR.gluecksring]],
  [['armor', AR.frostmantel], ['armor', AR.plattenpanzer], ['weapon', WP.stahlschwert], ['armor', AR.lebensamulett], ['armor', AR.windstiefel]]
];
// Bitten: [Gegenstand, Anzahl, Bitte, Dank]
const REQUESTS = [
  [IT.gegengift, 1, ['Mein Bruder ist im Wald auf eine Giftspinne getreten.', 'Hättest du ein Gegengift für ihn?'], ['Danke! Er hat schon wieder Farbe im Gesicht.']],
  [IT.wanderbrot, 2, ['Ich breche morgen zu meiner Schwester auf,', 'aber mir fehlt Proviant. Zwei Wanderbrote würden reichen.'], ['Wunderbar, jetzt komme ich gut über die Pässe.']],
  [IT.manatrank, 1, ['Ich übe heimlich Zauberei und habe mich völlig verausgabt.', 'Ein Manatrank würde mir sehr helfen. Verrat mich nicht!'], ['Ah, schon besser. Sieh mal: ein kleines Licht!']],
  [IT.feuerbombe, 1, ['Ein Felsbrocken ist vor meine Kellertür gerollt.', 'Mit einer Feuerbombe bekäme ich ihn weg.'], ['BUMM! Der Keller ist wieder frei. Danke!']],
  [IT.heiltrank, 3, ['Meine Kinder spielen immer Abenteurer und schrammen sich auf.', 'Drei Heiltränke als Vorrat wären ein Segen.'], ['Jetzt kann ich wieder ruhig schlafen.']]
];
const HONEY = [IT.honig, 1, ['Ich backe den besten Honigkuchen der Grünmark.', 'Aber die Bienen in der Bienenhöhle sind wild geworden.', 'Bringst du mir Königshonig, wenn du dort warst?'], ['Königshonig! Daraus backe ich einen Kuchen für das ganze Dorf.']];
const ORDER = ['auftrag', 'truhe', 'hinweis', 'heilen', 'lehre', 'auftrag', 'tausch', 'truhe', 'koch', 'hinweis'];
const DIRS = ['Osten', 'Südosten', 'Süden', 'Südwesten', 'Westen', 'Nordwesten', 'Norden', 'Nordosten'];
const byDist = P => (P.ctx.dungeons || []).map(d => ({ ...d, dist: Math.hypot(d.mx - P.t.mx, d.my - P.t.my) })).filter(d => d.name !== 'Schattenturm').sort((a, b) => a.dist - b.dist);
// Dungeon-Hinweis fuer Karten in Innenraeumen (interior_events.mjs): gleiche Logik wie das Angebot "hinweis"
// Dungeon-Name mit Artikel am Satzanfang
export const mitArtikel = n => ({ Sonnengrab: 'Das Sonnengrab', Schattenturm: 'Der Schattenturm', 'Versunkener Tempel': 'Der Versunkene Tempel' }[n] || 'Die ' + n);
export function dungeonHint(P, i = 0) {
  const list = byDist(P), d = list[i % Math.max(1, list.length)];
  if (!d) return null;
  const a = Math.atan2(d.my - P.t.my, d.mx - P.t.mx), dir = DIRS[((Math.round(a / (Math.PI / 4)) % 8) + 8) % 8];
  const far = d.dist < 120 ? 'gar nicht weit' : d.dist < 260 ? 'einen guten Tagesmarsch' : 'viele Tage';
  return { name: d.name, dir, far };
}

export function makeFurnisher(P, E, { tier = 0, honey = false } = {}) {
  let k = (P.t.name.length * 3) % ORDER.length, req = (P.t.name.length * 5) % REQUESTS.length, rew = 0, hint = 0, honeyUsed = !honey;
  const say = (nm, lines) => E.text([`\\C[6]${nm}:\\C[0]`, ...lines]);
  const give = ([kind, id]) => kind === 'weapon' ? E.weapon(id) : kind === 'armor' ? E.armor(id) : E.item(id);
  const nextReward = () => REWARD[Math.min(tier, REWARD.length - 1)][rew++ % REWARD[Math.min(tier, REWARD.length - 1)].length];
  const dungeonsByDist = byDist(P);
  const f = (H, spec) => {
    const [nm, img, own] = spec.npc;
    const type = ORDER[k++ % ORDER.length];
    const p = H.room.spots.npc || H.room.entry, dir = p.dir ?? 2;     // Bewohner-Spot aus dem Innenraum (Blick aus dem Spot)
    let pages;
    if (type === 'auftrag') {
      const R = !honeyUsed ? (honeyUsed = true, HONEY) : REQUESTS[req++ % REQUESTS.length];
      const [it, n, ask, thanks] = R, rw = nextReward(), label = nameOf(rw[0], rw[1]), itName = nameOf('item', it);
      const has = `$gameParty.numItems($dataItems[${it}]) >= ${n}`;
      pages = [E.page({ image: { ...img, dir }, list: [
        ...say(nm, own), ...say(nm, ask),
        ...E.ifScript(has, [
          ...E.choice([`${n > 1 ? n + ' × ' : ''}${itName} geben`, 'Noch nicht'], [
            [E.item(it, -n), ...say(nm, thanks), ...say(nm, ['Hier, nimm das als Dank.']), E.se('Item3', 80), give(rw), E.gold(40 + tier * 60), ...E.text([`\\C[3]${label}\\C[0] und \\C[3]${40 + tier * 60} Gold\\C[0] erhalten!`]), E.setSelf('A')],
            say(nm, ['Schade. Vielleicht später.'])
          ], 1)
        ], say(nm, [`(Gesucht: ${n > 1 ? n + ' × ' : ''}${itName})`]))
      ] }), E.page({ image: { ...img, dir }, conditions: { selfSwitchValid: true, selfSwitchCh: 'A' }, list: say(nm, [thanks[0], 'Du bist hier jederzeit willkommen.']) })];
    } else if (type === 'truhe') {
      const rw = nextReward(), label = nameOf(rw[0], rw[1]);
      const c = H.room.spots.chest || { x: H.room.width - 3, y: 4 };   // gibt es in Wohnhaeusern immer
      P.roomEvent(H, E.chest(c.x, c.y, rw[0] === 'weapon' ? { weapon: rw[1] } : { armor: rw[1] }, label));
      pages = [E.page({ image: { ...img, dir }, list: say(nm, [...own, 'Die Truhe dort gehörte meinem Großvater, einem Abenteurer.', 'Nimm ruhig, was drin ist. Bei dir ist es besser aufgehoben.']) })];
    } else if (type === 'hinweis') {
      const d = dungeonsByDist[hint++ % Math.max(1, dungeonsByDist.length)];
      let where = 'Abseits der Wege stehen alte Gedenksteine. Lies sie!';
      if (d) { const a = Math.atan2(d.my - P.t.my, d.mx - P.t.mx), dir = DIRS[((Math.round(a / (Math.PI / 4)) % 8) + 8) % 8];
        const far = d.dist < 120 ? 'gar nicht weit' : d.dist < 260 ? 'einen guten Tagesmarsch' : 'viele Tage';
        where = `${mitArtikel(d.name)} liegt im ${dir}, ${far} von hier.`; }
      const gift = [[IT.rauchkugel, 'Rauchkugel'], [IT.feuerbombe, 'Feuerbombe'], [IT.grHeiltrank, 'Großer Heiltrank']][(hint + tier) % 3];
      pages = [E.page({ image: { ...img, dir }, list: [...say(nm, own), ...say(nm, ['Ich war früher viel unterwegs.', where, 'Hier, das hat mir oft das Leben gerettet.']), E.se('Item3', 80), E.item(gift[0]), ...E.text([`\\C[3]${gift[1]}\\C[0] erhalten!`]), E.setSelf('A')] }),
        E.page({ image: { ...img, dir }, conditions: { selfSwitchValid: true, selfSwitchCh: 'A' }, list: say(nm, [where, 'Pass gut auf dich auf.']) })];
    } else if (type === 'heilen') {
      pages = [E.page({ image: { ...img, dir }, list: [...say(nm, [...own, 'Ich kenne mich mit Kräutern aus. Setzt euch, ich versorge eure Wunden.']), E.se('Recovery', 80), E.recoverAll(), ...E.text(['Die Gruppe ist wieder bei vollen Kräften.'])] })];
    } else if (type === 'tausch') {
      const has = `$gameParty.numItems($dataItems[${IT.heiltrank}]) >= 3`;
      pages = [E.page({ image: { ...img, dir }, list: [...say(nm, [...own, 'Ich braue aus drei Heiltränken einen Großen Heiltrank.']),
        ...E.ifScript(has, E.choice(['Tauschen', 'Nein danke'], [[E.item(IT.heiltrank, -3), E.se('Item3', 80), E.item(IT.grHeiltrank), ...E.text(['\\C[3]Großer Heiltrank\\C[0] erhalten!'])], []], 1),
          say(nm, ['Komm wieder, wenn du drei Heiltränke hast.']))] })];
    } else if (type === 'lehre') {
      const xp = 60 + tier * 120;
      pages = [E.page({ image: { ...img, dir }, list: [...say(nm, [...own, 'Setz dich, ich erzähle dir von meinen alten Kämpfen.', 'Wer zuhört, lernt fürs Leben.']), { code: 315, params: [0, 0, 0, 0, xp, true] }, ...E.text([`Die Gruppe erhält \\C[3]${xp} Erfahrung\\C[0].`]), E.setSelf('A')] }),
        E.page({ image: { ...img, dir }, conditions: { selfSwitchValid: true, selfSwitchCh: 'A' }, list: say(nm, ['Mehr Geschichten habe ich nicht. Erlebe jetzt deine eigenen!']) })];
    } else {
      pages = [E.page({ image: { ...img, dir }, list: [...say(nm, [...own, 'Du siehst hungrig aus. Ich habe zu viel gebacken.', 'Nimm das für unterwegs.']), E.se('Item3', 80), E.item(IT.wanderbrot, 3), ...E.text(['\\C[3]3 × Wanderbrot\\C[0] erhalten!']), E.setSelf('A')] }),
        E.page({ image: { ...img, dir }, conditions: { selfSwitchValid: true, selfSwitchCh: 'A' }, list: [...say(nm, ['Setz dich kurz und wärm dich auf.']), E.recoverAll()] })];
    }
    P.roomEvent(H, E.ev(p.x, p.y, nm, pages));
    return type;
  };
  // Thema des naechsten Hauses (fuer die Einrichtung), zaehlt nichts hoch
  f.peek = () => { const t = ORDER[k % ORDER.length]; return t === 'auftrag' ? 'auftrag:' + (!honeyUsed ? IT.honig : REQUESTS[req % REQUESTS.length][0]) : t; };
  return f;
}
