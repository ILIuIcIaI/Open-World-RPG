// Bauplaene der weiteren Orte (Platzsuche automatisch, siehe TownPainter.autoHouse).
import { B } from './lib.mjs';
import { SW, IT, WP, AR, ACT } from './ids.mjs';
import { chunkPos } from './towns.mjs';

const P1 = i => ({ name: 'People1', index: i }), P2 = i => ({ name: 'People2', index: i }), P3 = i => ({ name: 'People3', index: i }), P4 = i => ({ name: 'People4', index: i });
const A1 = n => ({ name: 'Actor1', index: n }), A2_ = n => ({ name: 'Actor2', index: n }), A3_ = n => ({ name: 'Actor3', index: n }), EV = n => ({ name: 'Evil', index: n });

export const STYLES2 = {
  meer: { roof: 50, wall: 61, lane: 17, plaza: 18, fence: 22, door: 46, window: 32, inside: 'meer' },
  wald: { roof: 66, wall: 74, lane: 17, plaza: 18, fence: 22, door: 46, window: 33, inside: 'wald' },
  berg: { roof: 55, wall: 59, lane: 18, plaza: 18, fence: 38, door: 46, window: 41, inside: 'berg' },
  sand: { roof: 69, wall: 77, lane: 34, plaza: 35, fence: 22, door: 46, window: 36, inside: 'sand' },
  nord: { roof: 70, wall: 78, lane: 41, plaza: 42, fence: 46, door: 46, window: 35, inside: 'nord' },
  moor: { roof: 67, wall: 74, lane: 43, plaza: 43, fence: 22, door: 46, window: 35, inside: 'moor' },
  kreuz: { roof: 49, wall: 58, lane: 17, plaza: 18, fence: 22, door: 46, window: 33, inside: 'kreuz' }
};

// Gemeinsamer Ablauf: Platz, Gebaeude per Platzsuche, Laeden, Gasthaus, Bewohner
function stdTown(P, E, o) {
  P.plaza(0, 0, o.plazaRx || 6, o.plazaRy || 4);
  for (const [a, b] of [[0, -1], [0, 1], [-1, 0], [1, 0]]) P.path([[a * 5, b * 3], [a * 12 + b * 3, b * 10 + a * 2], [a * 24 + b * 2, b * 22 - a * 2]], 2);
  if (o.center) o.center(P);
  const B_ = {};
  for (const h of o.houses) { const H = P.autoHouse(h); if (H) B_[h.key] = H; }
  // zusaetzliche Wohnhaeuser mit Bewohnern und Gaerten
  const st = P.st, flav = FLAVOR[st.inside] || FLAVOR.gruen;
  const slots = [[-20, -12], [20, -12], [-20, 14], [20, 14], [-4, 20], [6, -22], [-22, 2], [22, 2]];
  let n = 0;
  for (const [x, y] of slots) {
    if (n >= (o.extraHomes ?? 4)) break;
    const roofs = o.homeRoofs || [st.roof], walls = o.homeWalls || [st.wall];
    const H = P.autoHouse({ at: [x, y], w: 5 + (n % 2), roofKind: roofs[n % roofs.length], wallKind: walls[n % walls.length], type: 'home', name: flav.houses[n % flav.houses.length] });
    if (!H) continue;
    const who = flav.people[n % flav.people.length];
    P.roomNpc(H, 'npc', who[0], who[1], who[2]);
    if (st.inside !== 'sand' && st.inside !== 'nord') P.garden(H, n % 2 ? 1 : -1);
    n++;
  }
  // Baeume am Ortsrand
  for (let k = 0; k < 14; k++) {
    const a = k / 14 * Math.PI * 2, rr = P.t.r - 5;
    const [x, y] = P.spot(Math.round(Math.cos(a) * rr), Math.round(Math.sin(a) * rr));
    if (!(P.landOk(x, y + 1) && P.landOk(x + 1, y + 1) && !P.ctx.ROAD[P.i(x, y + 1)] && !P.ctx.ROAD[P.i(x + 1, y + 1)])) continue;
    if (st.inside === 'sand') { P.obj(x, y, B(172), false); P.obj(x, y + 1, B(180)); }
    else if (st.inside === 'nord') { P.obj(x, y, B(157), false); P.obj(x, y + 1, B(165)); }
    else P.tree(x, y, k % 3 !== 0);
  }
  const sh = o.shops || {};
  if (B_.inn) P.roomNpc(B_.inn, 'keeper', sh.innName || 'Wirt', sh.innImg || P1(4), [], { extra: E.inn(sh.innPrice || 15, sh.innName || 'Wirt') });
  if (B_.shop) P.roomNpc(B_.shop, 'keeper', sh.shopName || 'Händler', sh.shopImg || P1(4), [sh.shopHello || 'Willkommen! Was darf es sein?'], { extra: E.shop(sh.items) });
  if (B_.smith) P.roomNpc(B_.smith, 'keeper', sh.smithName || 'Schmied', sh.smithImg || P3(4), [sh.smithHello || 'Waffen und Rüstungen, beste Ware!'], { extra: E.shop(sh.gear) });
  if (B_.inn && o.guests) o.guests.forEach((g, k) => P.roomNpc(B_.inn, k ? 'guest2' : 'guest1', g[0], g[1], g[2]));
  for (const [key, name, img, lines] of o.homeNpcs || []) if (B_[key]) P.roomNpc(B_[key], 'npc', name, img, lines);
  for (const [dx, dy, name, img, lines, move] of o.npcs || []) P.npcAt(dx, dy, name, img, lines, { move: move ? 1 : 0 });
  if (o.sign) { const [x, y] = P.spot(-2, 5); P.s(x, y, 2, B(85)); P.worldEvent(x, y, E.ev(0, 0, 'Schild', E.page({ list: E.text(o.sign), priority: 1 }))); }
  if (o.extra) o.extra(P, B_);
  return B_;
}

// Figur, die sich der Gruppe anschliesst
export function recruit(P, E, dx, dy, actorId, sw, img, name, lines, after) {
  const [x, y] = P.spot(dx, dy);
  P.worldEvent(x, y, E.ev(0, 0, name, [
    E.page({ image: img, list: [...E.text([`\\C[6]${name}:\\C[0]`, ...lines], img), ...E.choice(['Komm mit uns!', 'Später vielleicht.'], [
      [...E.text([`\\C[6]${name}:\\C[0]`, ...after], img), E.addActor(actorId), E.script(`var a = $gameActors.actor(${actorId}), L = $gameParty.leader().level; if (a.level < L) a.changeLevel(L, false);`), E.setSwitch(sw), E.me('Fanfare1'), ...E.text([`\\C[3]${name}\\C[0] gehört jetzt zur Gruppe!`])],
      E.text([`\\C[6]${name}:\\C[0]`, 'Gut. Du weißt, wo du mich findest.'], img)], 1)] }),
    E.page({ conditions: { switch1Valid: true, switch1Id: sw }, priority: 0 })
  ]));
}

// Ortstypische Bewohner fuer die zusaetzlichen Wohnhaeuser
const FLAVOR = {
  meer: { houses: ['Netzflickerhaus', 'Haus des Lotsen', 'Räucherhaus', 'Haus der Muschelsucher'], people: [['Netzflickerin Gesa', P2(5), ['Jeder Knoten hält ein Leben.', 'So sagt man hier.']], ['Lotse Harm', P2(3), ['Die Strömung im Osten ist tückisch.', 'Halte dich mit dem Schiff an die Küste.']], ['Räucherer Fiete', P2(1), ['Riechst du das? Bester Räucheraal!']], ['Muschelsucherin Ebba', P2(0), ['Manche Muscheln flüstern,', 'wenn man sie ans Ohr hält.']]] },
  wald: { houses: ['Hütte der Weber', 'Hütte des Imkers', 'Haus der Sänger', 'Hütte der Sammlerin'], people: [['Weberin Linde', P4(5), ['Unsere Stoffe färben wir mit Beeren.']], ['Imker Honigbart', P4(2), ['Meine Bienen sind ganz verstört.', 'In der Bienenhöhle bei Lindenfeld stimmt was nicht.']], ['Sänger Ahorn', P4(0), ['Jeder Baum hat ein Lied.', 'Die Eiche brummt, die Birke pfeift.']], ['Sammlerin Mispel', P4(3), ['Im Wald liegen viele vergessene Truhen.', 'Man muss nur abseits der Wege suchen.']]] },
  berg: { houses: ['Haus der Steinmetze', 'Haus der Erzsucher', 'Haus am Hang', 'Haus der Lampenmacher'], people: [['Steinmetzin Grida', P3(5), ['Unsere Häuser stehen seit tausend Jahren.', 'Eure da unten halten keine hundert.']], ['Erzsucher Bolt', P3(4), ['Oben auf den Gipfeln liegt manchmal Gold.', 'Aber erst mal hinaufkommen!']], ['Hirtin Rauna', P3(1), ['Die Bergziegen klettern überall hoch.', 'Folge den Treppen in den Felsen.']], ['Lampenmacher Funk', P3(6), ['Ohne Licht geht keiner in die Mine.']]] },
  sand: { houses: ['Zelt der Weberin', 'Zelt des Sterndeuters', 'Zelt der Wasserhüter', 'Zelt der Gewürzhändlerin'], people: [['Weberin Amira', P4(7), ['Unsere Teppiche erzählen Geschichten.']], ['Sterndeuter Kadir', P4(6), ['Die Sterne über dem Schattenland sind erloschen.', 'Das ist kein gutes Zeichen.']], ['Wasserhüter Tarek', P4(4), ['Wasser ist hier mehr wert als Gold.']], ['Gewürzhändlerin Safa', P4(3), ['Pfeffer, Zimt und Wüstensalz!']]] },
  nord: { houses: ['Haus der Fallensteller', 'Räucherkammer', 'Haus der Schnitzerin', 'Haus der Wachen'], people: [['Fallensteller Ulrik', P3(6), ['Im Schnee siehst du jede Spur.', 'Auch die, die nicht von Tieren sind.']], ['Räucherin Hild', P3(5), ['Ohne Räucherfleisch kein Winter.']], ['Schnitzerin Freya', P3(1), ['Ich schnitze Figuren aus Walknochen.']], ['Wache Halvar', P3(7), ['Wir wachen. Immer.']]] },
  moor: { houses: ['Pfahlhaus der Reusenleute', 'Pfahlhaus der Torfstecher', 'Pfahlhaus am Schilf', 'Pfahlhaus der Alten'], people: [['Reusenmann Glibb', P4(2), ['Die Aale sind dieses Jahr grau.', 'Graue Aale. Hast du so was je gesehen?']], ['Torfstecherin Mudda', P4(5), ['Torf brennt lange und warm.']], ['Schilfflechter Rohr', P4(0), ['Das Moor gibt, das Moor nimmt.']], ['Oma Wasserlinse', P1(7), ['Ich habe den Tempel noch gesehen,', 'bevor er versank. Er war wunderschön.']]] },
  kreuz: { houses: ['Gästehaus', 'Haus des Kutschers', 'Lagerhaus', 'Haus der Schreiberin'], people: [['Gast Wendelin', P1(4), ['Ich bin auf der Durchreise. Wie alle hier.']], ['Kutscher Matz', P1(2), ['Keine Pferde, keine Kutsche. Traurig.']], ['Lagerknecht Ole', P1(0), ['Kisten schleppen, den ganzen Tag.']], ['Schreiberin Agathe', P1(5), ['Ich schreibe die Geschichten der Reisenden auf.', 'Erzähl mir deine, wenn du fertig bist!']]] },
  gruen: { houses: ['Bauernhaus'], people: [['Bauer', P1(2), ['Schönes Wetter heute.']]] }
};

export const MORE_TOWNS = {
  'Möwenkap': {
    style: STYLES2.meer,
    build(P, E) {
      stdTown(P, E, {
        houses: [
          { key: 'inn', at: [-8, -6], w: 9, roof: 4, roofKind: 52, wallKind: 61, type: 'inn', name: 'Gasthaus „Zum Anker“', sign: 6 },
          { key: 'shop', at: [9, -5], w: 7, roofKind: 50, wallKind: 61, type: 'shop', name: 'Fischmarkt und Vorräte', sign: 4 },
          { key: 'smith', at: [-12, 8], w: 7, roofKind: 52, wallKind: 56, type: 'smith', name: 'Werft und Waffen', sign: 1 },
          { key: 'h1', at: [12, 8], w: 6, roofKind: 50, wallKind: 61, type: 'home', name: 'Haus der Fischer' },
          { key: 'h2', at: [0, -14], w: 6, roofKind: 52, wallKind: 56, type: 'home', name: 'Miras Haus' },
          { key: 'h3', at: [-18, -2], w: 6, roofKind: 50, wallKind: 56, type: 'home', name: 'Haus am Kai' }
        ],
        shops: { innName: 'Wirt Kalle', innImg: P2(3), innPrice: 20, shopName: 'Fischhändlerin Wenke', shopImg: P2(5), items: [[0, IT.heiltrank], [0, IT.gegengift], [0, IT.manatrank], [0, IT.phoenix], [0, IT.wanderbrot]],
          smithName: 'Bootsbauer Jaan', smithImg: P2(4), gear: [[1, WP.eisenschwert], [1, WP.krummdolch], [1, WP.heilerstab], [2, AR.eisenschild], [2, AR.lederruestung], [2, AR.kettenhemd]] },
        guests: [['Matrose Piet', P2(4), ['Draußen im Meer liegen drei Inseln.', 'Auf der im Südosten steht eine Grotte,', 'aus der es nachts leuchtet.']], ['Händler Oskar', P4(4), ['Ich habe gehört, im Moor im Westen', 'versinkt ein alter Tempel im Schlamm.']]],
        homeNpcs: [['h1', 'Fischer Hauke', P2(1), ['Die Netze sind leer. Die Fische fliehen nach Süden.', 'Als hätte das Meer Angst vor etwas.']], ['h2', 'Miras Vater', P2(1), ['Mira ist am Hafen. Wie immer.', 'Sie hört dem Meer zu, sagt sie.']], ['h3', 'Oma Telse', P1(7), ['Früher sind wir bis zu den Inseln gesegelt.', 'Frag die Hafenmeisterin nach einem Schiff.']]],
        npcs: [[3, 3, 'Möwenkind Jette', P2(0), ['Kannst du schwimmen? Ich schon!'], 1], [-4, -3, 'Seemann Ruven', P2(4), ['Die Gezeiten sind seltsam dieses Jahr.', 'Zweimal Flut am Tag, dann gar keine.']]],
        sign: ['\\C[6]Möwenkap\\C[0]', 'Hafen des Gezeitenvolks', 'Norden: Lindenfeld, Kreuzweg']
      });
      const pier = P.pier(9);
      if (pier) {
        const [ex, ey] = pier.end, [dx, dy] = pier.dir;
        recruit(P, E, ex - dx * 3, ey - dy * 3, ACT.mira, SW.mira, A2_(3), 'Mira',
          ['Das Meer ist unruhig. Ich spüre es.', 'Du suchst die Siegel? Das Meersiegel liegt', 'in der Gezeitengrotte auf der Insel im Südosten.'],
          ['Dann komme ich mit. Ohne Heilerin', 'kommt ihr sowieso nicht weit.']);
        const sp = chunkPos(P.ox + pier.beyond[0], P.oy + pier.beyond[1]);
        const [hx, hy] = P.spot(ex - dx * 6 + dy * 2, ey - dy * 6 + dx * 2);
        P.npc(hx, hy, 'Hafenmeisterin Bente', P2(5), ['Du willst zu den Inseln?'], { extra: [
          ...E.ifSwitch(SW.boot, true, E.text(['\\C[6]Hafenmeisterin Bente:\\C[0]', 'Die „Seeschwalbe“ liegt am Ende des Stegs.', 'Bring sie heil zurück!']),
            [...E.text(['\\C[6]Hafenmeisterin Bente:\\C[0]', 'Gut, nimm die „Seeschwalbe“.', 'Sie liegt am Ende des Stegs.', 'Geh an Bord, um sie zu steuern.']),
              { code: 202, params: [1, 0, sp.mapId, sp.x, sp.y] }, E.setSwitch(SW.boot), ...E.text(['Das Schiff \\C[3]Seeschwalbe\\C[0] steht bereit!'])])] });
        P.ctx.shipHome = { mx: P.ox + pier.beyond[0], my: P.oy + pier.beyond[1] };
      } else console.log('  WARNUNG Möwenkap: kein Wasser für den Steg gefunden');
      for (const [x, y] of [[-6, 5], [7, 4], [-15, 9]]) { const [a, b] = P.spot(x, y); P.obj(a, b, B(116)); }
    }
  },
  Sylvenheim: {
    style: STYLES2.wald,
    build(P, E) {
      stdTown(P, E, {
        plazaRx: 5, plazaRy: 4,
        center(P) { P.tree(-1, -2, true); P.flowers(-5, -3, 10, 7, 0.2); },
        houses: [
          { key: 'inn', at: [-9, -7], w: 8, roof: 4, roofKind: 66, wallKind: 74, type: 'inn', name: 'Rasthaus „Moosbett“' },
          { key: 'shop', at: [9, -7], w: 6, roofKind: 64, wallKind: 73, type: 'shop', name: 'Kräuterhütte', sign: 15 },
          { key: 'smith', at: [-11, 8], w: 6, roofKind: 66, wallKind: 73, type: 'smith', name: 'Stabschnitzer', sign: 10 },
          { key: 'elder', at: [0, -15], w: 7, roofKind: 64, wallKind: 74, type: 'elder', name: 'Haus der Baumhüterin' },
          { key: 'h1', at: [11, 8], w: 6, roofKind: 66, wallKind: 74, type: 'home', name: 'Haus der Pilzsammler' }
        ],
        shops: { innName: 'Wirtin Farna', innImg: P4(1), innPrice: 15, shopName: 'Kräuterfrau Ilse', shopImg: P4(5), items: [[0, IT.heiltrank], [0, IT.manatrank], [0, IT.gegengift], [0, IT.phoenix]],
          smithName: 'Schnitzer Lorin', smithImg: P4(0), gear: [[1, WP.eichenstab], [1, WP.heilerstab], [1, WP.dolch], [1, WP.eisenschwert], [2, AR.zauberhut], [2, AR.stoffkleid], [2, AR.magierrobe]] },
        guests: [['Jäger Birk', P1(2), ['Die Wurzelruine liegt nordöstlich im Wald.', 'Dort wurzelt etwas, das nicht dorthin gehört.']]],
        homeNpcs: [['elder', 'Baumhüterin Eiba', P4(6), ['Die alten Bäume flüstern von Schmerz.', 'In der Wurzelruine hat sich der Schatten festgesetzt.', 'Dort liegt unser Waldsiegel.']], ['h1', 'Pilzsammler Moos', P4(2), ['Iss nie die roten Pilze. Nie.']]],
        npcs: [[4, 3, 'Waldkind Lin', P4(1), ['Die Bäume reden mit mir. Echt!'], 1], [-6, 2, 'Waldläufer Tann', P4(0), ['Im Wald verirrt man sich leicht.', 'Folge den hellen Wegen.']]],
        sign: ['\\C[6]Sylvenheim\\C[0]', 'Heim des Waldvolks', 'Osten: Felsenhall · Süden: Moorwinkel'],
        extra(P) { for (const [x, y, big] of [[-20, -10, 1], [18, -14, 0], [-16, 14, 1], [20, 4, 0], [-22, 2, 1], [14, 16, 1], [-4, 18, 0], [6, -20, 1]]) { const [a, b] = P.spot(x, y); if (P.landOk(a, b + 1) && P.landOk(a + 1, b + 1)) P.tree(a, b, !!big); } }
      });
      recruit(P, E, 6, 2, ACT.selva, SW.selva, A3_(7), 'Selva',
        ['Du bist der Junge aus Lindenfeld?', 'Die Bäume haben dich angekündigt.', 'Ich will die Wurzelruine befreien.'],
        ['Dann gehen wir zusammen.', 'Meine Flammen gegen den Schatten!']);
    }
  },
  Felsenhall: {
    style: STYLES2.berg,
    build(P, E) {
      stdTown(P, E, {
        center(P) { P.obj(2, 0, B(75)); P.obj(-3, 1, B(77)); P.obj(-2, -1, B(116)); },
        houses: [
          { key: 'inn', at: [-9, -6], w: 9, roof: 4, roofKind: 55, wallKind: 59, type: 'inn', name: 'Bergschänke „Zum Amboss“', sign: 7 },
          { key: 'shop', at: [9, -6], w: 7, roofKind: 54, wallKind: 76, type: 'shop', name: 'Vorratslager', sign: 4 },
          { key: 'smith', at: [-10, 8], w: 8, roofKind: 55, wallKind: 76, type: 'smith', name: 'Große Schmiede', sign: 14 },
          { key: 'elder', at: [10, 8], w: 7, roofKind: 54, wallKind: 59, type: 'elder', name: 'Halle des Steinrats' },
          { key: 'h1', at: [0, -14], w: 6, roofKind: 55, wallKind: 76, type: 'home', name: 'Haus der Bergleute' }
        ],
        shops: { innName: 'Wirt Gorm', innImg: P3(4), innPrice: 25, shopName: 'Lagerverwalterin Hilde', shopImg: P3(5), items: [[0, IT.grHeiltrank], [0, IT.heiltrank], [0, IT.phoenix], [0, IT.feuerbombe], [0, IT.manatrank]],
          smithName: 'Meisterschmied Durin', smithImg: P3(4), gear: [[1, WP.stahlschwert], [1, WP.eisenfaust], [1, WP.drachenfaust], [2, AR.eisenhelm], [2, AR.kettenhemd], [2, AR.plattenpanzer], [2, AR.eisenschild]] },
        guests: [['Bergmann Thrak', P3(6), ['Die Alte Zwergenmine liegt nördlich.', 'Seit der Steinriese aufgewacht ist,', 'traut sich keiner mehr hinein.']]],
        homeNpcs: [['elder', 'Steinrätin Varga', P3(5), ['Unser Bergsiegel liegt in der Alten Zwergenmine.', 'Ein Steinriese bewacht es jetzt.', 'Er war einst unser Freund.']], ['h1', 'Bergfrau Kira', P3(1), ['Brakka? Die stemmt draußen Felsbrocken.', 'Frag sie, ob sie mitkommt. Sie langweilt sich.']]],
        npcs: [[-4, 3, 'Steinmetz Ulf', P3(4), ['Hörst du das? Der Berg brummt.', 'Das tut er nur, wenn ihn etwas plagt.'], 0], [5, -3, 'Wache Bror', P3(7), ['Felsenhall heißt dich willkommen,', 'solange du keine Steine klaust.'], 0]],
        sign: ['\\C[6]Felsenhall\\C[0]', 'Stadt des Bergvolks', 'Süden: Kreuzweg · Westen: Sylvenheim']
      });
      recruit(P, E, -5, -3, ACT.brakka, SW.brakka, A1(2), 'Brakka',
        ['Ha! Ein Bauer, der Siegel sammelt?', 'Der Steinriese in der Mine war mein Freund.', 'Jemand hat ihn verhext.'],
        ['Dann hauen wir den Zauber aus ihm raus.', 'Ich bin dabei!']);
    }
  },
  'Oase Sahir': {
    style: STYLES2.sand,
    build(P, E) {
      stdTown(P, E, {
        center(P) { P.water(-3, -2, 7, 5, 8); for (const [x, y] of [[-6, -3], [6, -2], [-5, 3], [5, 3]]) { const [a, b] = P.spot(x, y); if (P.landOk(a, b + 1)) { P.obj(a, b, B(172), false); P.obj(a, b + 1, B(180)); } } },
        houses: [
          { key: 'inn', at: [-10, -7], w: 8, roof: 4, roofKind: 68, wallKind: 62, type: 'inn', name: 'Karawanserei', sign: 6 },
          { key: 'shop', at: [10, -6], w: 6, roofKind: 69, wallKind: 77, type: 'shop', name: 'Basarzelt', sign: 4 },
          { key: 'smith', at: [-11, 9], w: 6, roofKind: 69, wallKind: 77, type: 'smith', name: 'Klingenzelt', sign: 1 },
          { key: 'elder', at: [11, 9], w: 7, roofKind: 68, wallKind: 62, type: 'elder', name: 'Zelt der Sippenmutter' },
          { key: 'h1', at: [0, -15], w: 6, roofKind: 69, wallKind: 77, type: 'home', name: 'Wohnzelt' }
        ],
        shops: { innName: 'Wirt Hamid', innImg: P4(6), innPrice: 30, shopName: 'Händlerin Zarah', shopImg: P4(7), items: [[0, IT.grHeiltrank], [0, IT.manatrank], [0, IT.phoenix], [0, IT.feuerbombe], [0, IT.gegengift]],
          smithName: 'Klingenmeister Rasim', smithImg: P4(4), gear: [[1, WP.stahlschwert], [1, WP.krummdolch], [1, WP.kristallstab], [2, AR.kettenhemd], [2, AR.windstiefel], [2, AR.gluecksring]] },
        guests: [['Karawanenführer Omar', P4(4), ['Das Sonnengrab liegt im Südosten der Wüste.', 'Nimm Gegengift mit. Die Skorpione dort sind fies.']]],
        homeNpcs: [['elder', 'Sippenmutter Leyla', P4(7), ['Die Grabwächterin ist erwacht.', 'Sie hält unser Sandsiegel fest.', 'Fenn wollte allein hin. Halte ihn auf, oder hilf ihm.']], ['h1', 'Wasserträgerin Nura', P4(3), ['Ohne die Oase gäbe es uns nicht.', 'Jeder Tropfen ist kostbar.']]],
        npcs: [[5, 4, 'Kamelhirt Yusuf', P4(6), ['Das Wasser der Oase sinkt.', 'Bald müssen wir weiterziehen.'], 0], [-6, 4, 'Tänzerin Samira', P2(7), ['Bleib doch zum Fest!', 'Ach, es gibt gar kein Fest. Schade.'], 1]],
        sign: ['\\C[6]Oase Sahir\\C[0]', 'Lager des Sandvolks', 'Westen: Kreuzweg']
      });
      recruit(P, E, 7, -3, ACT.fenn, SW.fenn, A3_(2), 'Fenn',
        ['Pssst. Ich gehe heute Nacht ins Sonnengrab.', 'Da drin liegt mehr Gold als in ganz Lindenfeld.', 'Und angeblich ein Siegel.'],
        ['Na gut, zu zweit ist es sicherer.', 'Aber das Gold teilen wir gerecht. Also mir mehr.']);
    }
  },
  Frostwacht: {
    style: STYLES2.nord,
    build(P, E) {
      stdTown(P, E, {
        center(P) { P.obj(0, 0, B(147)); P.obj(-3, 1, B(149)); },
        houses: [
          { key: 'inn', at: [-9, -6], w: 9, roof: 4, roofKind: 70, wallKind: 79, type: 'inn', name: 'Langhaus „Zum Bären“', sign: 7 },
          { key: 'shop', at: [9, -6], w: 7, roofKind: 71, wallKind: 78, type: 'shop', name: 'Pelzhandel', sign: 4 },
          { key: 'smith', at: [-10, 8], w: 7, roofKind: 70, wallKind: 78, type: 'smith', name: 'Eisschmiede', sign: 14 },
          { key: 'elder', at: [10, 8], w: 7, roofKind: 71, wallKind: 79, type: 'elder', name: 'Haus des Wachthauptmanns' },
          { key: 'h1', at: [0, -14], w: 6, roofKind: 70, wallKind: 78, type: 'home', name: 'Jägerhaus' }
        ],
        shops: { innName: 'Wirtin Sigrun', innImg: P3(1), innPrice: 30, shopName: 'Pelzhändler Bjarne', shopImg: P3(6), items: [[0, IT.grHeiltrank], [0, IT.elixier], [0, IT.phoenix], [0, IT.manatrank]],
          smithName: 'Eisschmied Ragnar', smithImg: P3(4), gear: [[1, WP.runenschwert], [1, WP.sternenstab], [1, WP.schattendolch], [1, WP.drachenfaust], [2, AR.plattenpanzer], [2, AR.spiegelschild], [2, AR.lebensamulett]] },
        guests: [['Jägerin Runa', P3(1), ['Die Eisgrotte liegt östlich im ewigen Schnee.', 'Dort schläft ein Drache. Er schläft nicht mehr.']]],
        homeNpcs: [['elder', 'Hauptmann Torvald', P3(7), ['Seit tausend Jahren halten wir Wache.', 'Das Frostsiegel liegt in der Eisgrotte,', 'bewacht von einem Drachen aus Eis.']], ['h1', 'Jäger Eske', P3(6), ['Zieh dich warm an.', 'Und lauf nicht übers dünne Eis.']]],
        npcs: [[4, 3, 'Wächterin Ylva', P3(7), ['Im Osten wird der Himmel grau.', 'Der Schattenturm erwacht.'], 0], [-5, -3, 'Schneekind Oda', P3(0), ['Ich habe einen Schneemann gebaut!', 'Er hat keine Nase. Hast du eine Karotte?'], 1]],
        sign: ['\\C[6]Frostwacht\\C[0]', 'Wachtburg des Nordvolks', 'Süden: Sylvenheim']
      });
    }
  },
  Moorwinkel: {
    style: STYLES2.moor,
    build(P, E) {
      stdTown(P, E, {
        houses: [
          { key: 'inn', at: [-8, -6], w: 8, roof: 4, roofKind: 67, wallKind: 74, type: 'inn', name: 'Pfahlschänke' },
          { key: 'shop', at: [9, -6], w: 6, roofKind: 67, wallKind: 73, type: 'shop', name: 'Sumpfkräuter', sign: 15 },
          { key: 'smith', at: [-10, 8], w: 6, roofKind: 66, wallKind: 74, type: 'smith', name: 'Reusenmacher', sign: 1 },
          { key: 'elder', at: [10, 8], w: 7, roofKind: 67, wallKind: 74, type: 'elder', name: 'Hütte der Moormutter' }
        ],
        shops: { innName: 'Wirt Unke', innImg: P4(2), innPrice: 15, shopName: 'Kräuterhexe Molla', shopImg: EV(2), items: [[0, IT.gegengift], [0, IT.heiltrank], [0, IT.grHeiltrank], [0, IT.phoenix], [0, IT.manatrank]],
          smithName: 'Reusenmacher Kröt', smithImg: P4(4), gear: [[1, WP.krummdolch], [1, WP.kristallstab], [1, WP.eisenfaust], [2, AR.magierrobe], [2, AR.lebensamulett], [2, AR.kettenhemd]] },
        guests: [['Moorgänger Schlick', P4(0), ['Der Versunkene Tempel liegt im Süden des Moors.', 'Die Hydra darin frisst unsere Boote.']]],
        homeNpcs: [['elder', 'Moormutter Brakwa', P4(3), ['Das Moorsiegel ist mit dem Tempel versunken.', 'Wer es holt, muss an der Hydra vorbei.']]],
        npcs: [[4, 3, 'Fischerin Reet', P4(3), ['Hier steigt das Wasser jedes Jahr.', 'Deshalb stehen unsere Häuser auf Pfählen.'], 0], [-4, -3, 'Moorkind Pips', P4(1), ['Ich habe einen Frosch gefangen!', 'Er heißt Herr Quak.'], 1]],
        sign: ['\\C[6]Moorwinkel\\C[0]', 'Dorf der Moorleute', 'Osten: Lindenfeld · Norden: Sylvenheim']
      });
    }
  },
  Kreuzweg: {
    style: STYLES2.kreuz,
    build(P, E) {
      stdTown(P, E, {
        plazaRx: 7, plazaRy: 5,
        center(P) { P.obj(0, 0, B(75)); P.obj(-5, -1, B(212)); P.obj(-4, -1, B(213)); P.obj(4, 1, B(214)); P.obj(5, 1, B(215)); P.obj(-6, 2, B(77)); P.obj(6, -2, B(116)); },
        houses: [
          { key: 'inn', at: [-9, -7], w: 10, roof: 4, roofKind: 49, wallKind: 58, type: 'inn', name: 'Großes Rasthaus „Kreuzweg“', sign: 6 },
          { key: 'shop', at: [10, -7], w: 7, roofKind: 48, wallKind: 58, type: 'shop', name: 'Handelskontor', sign: 4 },
          { key: 'smith', at: [-11, 9], w: 7, roofKind: 54, wallKind: 57, type: 'smith', name: 'Waffenhändler', sign: 1 },
          { key: 'h1', at: [11, 9], w: 6, roofKind: 49, wallKind: 56, type: 'home', name: 'Stallmeisterhaus' }
        ],
        shops: { innName: 'Wirtin Martha', innImg: P1(5), innPrice: 20, shopName: 'Kaufmann Ebert', shopImg: P1(4), items: [[0, IT.heiltrank], [0, IT.grHeiltrank], [0, IT.manatrank], [0, IT.gegengift], [0, IT.phoenix], [0, IT.rauchkugel], [0, IT.feuerbombe]],
          smithName: 'Waffenhändler Gregor', smithImg: P3(4), gear: [[1, WP.eisenschwert], [1, WP.eisenfaust], [1, WP.krummdolch], [1, WP.kristallstab], [2, AR.eisenschild], [2, AR.eisenhelm], [2, AR.kettenhemd], [2, AR.gluecksring]] },
        guests: [['Pilgerin Hanne', P2(2), ['Von hier führen Wege in alle Richtungen.', 'Norden: Felsenhall. Osten: die Wüste.', 'Süden: Möwenkap. Westen: Lindenfeld.']], ['Barde Lukas', P2(1), ['Ich singe von den sechs Siegeln!', 'Leider kenne ich nur die erste Strophe.']]],
        homeNpcs: [['h1', 'Stallmeister Hinrich', P1(2), ['Pferde habe ich keine mehr.', 'Die sind alle vor dem grauen Nebel geflohen.']]],
        npcs: [[5, 4, 'Händlerin Ilka', P4(5), ['Kauf, kauf, kauf! Alles muss raus!'], 0], [-5, 4, 'Reisender Bo', P1(0), ['Jeder Weg führt irgendwohin.', 'Manche führen zu Schätzen.'], 1], [3, -4, 'Wache Ansgar', P3(6), ['Halte die Augen offen.', 'Abseits der Wege gibt es viel zu entdecken.'], 0]],
        sign: ['\\C[6]Kreuzweg\\C[0]', 'Rasthof und Markt', 'N: Felsenhall · O: Oase Sahir', 'S: Möwenkap · W: Lindenfeld']
      });
    }
  }
};
