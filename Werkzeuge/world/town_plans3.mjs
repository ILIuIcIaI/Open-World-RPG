// Neue Dorfplaene mit Gassen (blockTown). Jeder Ort hat einen eigenen Grundriss-Typ.
import { B } from './lib.mjs';
import { SW, IT, WP, AR, ACT } from './ids.mjs';
import { chunkPos } from './towns.mjs';
import { blockTown } from './town_gen.mjs';
import { cozyTown } from './town_cozy.mjs';
import { dressFrostwacht, dressMoewenkap } from './town_dress.mjs';
import { dressLindenfeld, dressKreuzweg } from './town_dress_orte_a.mjs';
import { dressSylvenheim, dressMoorwinkel } from './town_dress_orte_b.mjs';
import { dressFelsenhall, dressOaseSahir } from './town_dress_orte_c.mjs';
const palm = (P, x, y) => P.baumAus(x, y, 172, 180);
const snowPine = (P, x, y) => P.baumAus(x, y, 157, 165);
const deadTree = (P, x, y) => { P.obj(x, y, B(168), false); P.obj(x, y + 1, B(176)); };
import { STYLES2, recruit } from './town_plans2.mjs';

const P1 = i => ({ name: 'People1', index: i }), P2 = i => ({ name: 'People2', index: i }), P3 = i => ({ name: 'People3', index: i }), P4 = i => ({ name: 'People4', index: i });
const A1 = n => ({ name: 'Actor1', index: n }), A2_ = n => ({ name: 'Actor2', index: n }), A3_ = n => ({ name: 'Actor3', index: n }), EV = n => ({ name: 'Evil', index: n });
const GRUEN = { roof: 48, wall: 56, lane: 17, plaza: 18, fence: 22, door: 46, window: 33, inside: 'gruen' };

// Bewohner der vielen Wohnhaeuser: Namen und Saetze je Volk
const FOLK = {
  gruen: { sur: ['Weber', 'Müller', 'Brandt', 'Holler', 'Kamp', 'Lindner', 'Wiesner', 'Hagen', 'Roder', 'Feldmann', 'Busch', 'Stein'], first: ['Hanna', 'Kurt', 'Liese', 'Otto', 'Greta', 'Paul', 'Frieda', 'Emil', 'Rosa', 'Karl', 'Ida', 'Bernd'], img: [P1(0), P1(1), P1(2), P1(3), P1(4), P1(5), P1(6), P1(7)],
    lines: [['Morgens krähen hier die Hähne,', 'abends zirpen die Grillen.'], ['Die Linde auf dem Platz ist so alt wie das Dorf.'], ['Hast du schon mal Brakkas Lachen gehört?', 'Man hört es bis hierher, sagen die Händler.'], ['Mein Mann ist Fuhrmann. Er fährt bis nach Kreuzweg.'], ['Wenn das Gras grau wird, verdorrt auch der Weizen.', 'Hoffentlich findet jemand ein Mittel.'], ['Die Bienenhöhle liegt östlich, über den Fluss.'], ['Ich backe das beste Brot im ganzen Dorf!'], ['Unser Hund bellt jede Nacht in Richtung Nordosten.'], ['Sei vorsichtig auf den Wiesen.', 'Die Ungeheuer kommen näher ans Dorf als früher.'], ['Im Gasthaus erzählt man sich, im Wald liegen Truhen.'], ['Früher war Lindenfeld ganz klein. Heute ist es ein richtiges Dorf.'], ['Gib auf dich acht, Jorin.']] },
  meer: { sur: ['Tide', 'Kliff', 'Möwe', 'Strand', 'Anker', 'Riff', 'Flut', 'Sund', 'Kai', 'Brandung', 'Bucht', 'Dünen'], first: ['Gesa', 'Harm', 'Fiete', 'Ebba', 'Jasper', 'Tjark', 'Wiebke', 'Onno', 'Imke', 'Folke', 'Rieke', 'Hauke'], img: [P2(0), P2(1), P2(3), P2(4), P2(5), P1(2), P1(5)],
    lines: [['Jeder Knoten im Netz hält ein Leben, sagt man hier.'], ['Die Strömung im Osten ist tückisch.', 'Halte dich mit dem Schiff an die Küste.'], ['Riechst du das? Bester Räucheraal!'], ['Manche Muscheln flüstern, wenn man sie ans Ohr hält.'], ['Bei Sturm schließen wir alle Läden.'], ['Mein Vater ist bis zu den drei Inseln gesegelt.'], ['Die Möwen klauen alles, was nicht festgebunden ist.'], ['Mira hat meinem Sohn das Fieber weggesungen.'], ['Auf der Insel im Südosten leuchtet nachts eine Grotte.'], ['Unser Hafen ist der einzige an der ganzen Küste.']] },
  wald: { sur: ['Moos', 'Farn', 'Eiche', 'Birke', 'Ahorn', 'Lind', 'Ranke', 'Laub', 'Holunder', 'Mispel', 'Esche', 'Wurz'], first: ['Linde', 'Ahorn', 'Mispel', 'Birk', 'Erle', 'Farna', 'Hasel', 'Weide', 'Tann', 'Ilse', 'Lorin', 'Eibe'], img: [P4(0), P4(1), P4(2), P4(3), P4(5)],
    lines: [['Unsere Stoffe färben wir mit Beeren.'], ['Meine Bienen sind ganz verstört.'], ['Jeder Baum hat ein Lied.', 'Die Eiche brummt, die Birke pfeift.'], ['Im Wald liegen viele vergessene Truhen.', 'Man muss nur abseits der Wege suchen.'], ['Die Wurzelruine war früher ein Tempel des Waldes.'], ['Selva spricht mit den Bäumen. Ich nur mit meinen Pilzen.'], ['Folge den hellen Wegen, dann verirrst du dich nicht.'], ['Iss nie die roten Pilze. Nie.']] },
  berg: { sur: ['Fels', 'Grat', 'Erz', 'Hammer', 'Amboss', 'Stollen', 'Kiesel', 'Granit', 'Basalt', 'Schiefer', 'Quarz', 'Kluft'], first: ['Grida', 'Bolt', 'Rauna', 'Funk', 'Thrak', 'Kira', 'Durin', 'Hilde', 'Gorm', 'Varga', 'Ulf', 'Bror'], img: [P3(1), P3(4), P3(5), P3(6), P3(7)],
    lines: [['Unsere Häuser stehen seit tausend Jahren.'], ['Oben auf den Gipfeln liegt manchmal Gold.', 'Folge den Treppen in den Felsen.'], ['Ohne Licht geht keiner in die Mine.'], ['Hörst du das? Der Berg brummt.'], ['Brakka hat mal einen Ochsen getragen. Zum Spaß.'], ['Die Mauer hält die Wölfe draußen. Meistens.'], ['Der Steinriese hat uns früher beim Bauen geholfen.'], ['Unser Bier ist so stark, dass Steine weinen.']] },
  sand: { sur: ['Dünen', 'Sonne', 'Wind', 'Stern', 'Brunnen', 'Palme', 'Karawane', 'Sand', 'Glut', 'Mond', 'Quelle', 'Fata'], first: ['Amira', 'Kadir', 'Tarek', 'Safa', 'Nura', 'Omar', 'Leyla', 'Yusuf', 'Samira', 'Hamid', 'Zarah', 'Rasim'], img: [P4(3), P4(4), P4(6), P4(7), P2(7)],
    lines: [['Unsere Teppiche erzählen Geschichten.'], ['Die Sterne über dem Schattenland sind erloschen.'], ['Wasser ist hier mehr wert als Gold.'], ['Pfeffer, Zimt und Wüstensalz!'], ['Das Sonnengrab liegt im Südosten der Wüste.'], ['Fenn klaut nur bei denen, die es verdient haben. Sagt er.'], ['Nachts wird es in der Wüste bitterkalt.'], ['Die Oase sinkt jedes Jahr ein Stück.']] },
  nord: { sur: ['Frost', 'Eis', 'Bär', 'Wolf', 'Schnee', 'Fjord', 'Rabe', 'Elch', 'Sturm', 'Nord', 'Firn', 'Reif'], first: ['Ulrik', 'Hild', 'Freya', 'Halvar', 'Runa', 'Eske', 'Sigrun', 'Bjarne', 'Ragnar', 'Ylva', 'Torvald', 'Oda'], img: [P3(0), P3(1), P3(5), P3(6), P3(7)],
    lines: [['Im Schnee siehst du jede Spur.', 'Auch die, die nicht von Tieren sind.'], ['Ohne Räucherfleisch kein Winter.'], ['Ich schnitze Figuren aus Walknochen.'], ['Wir wachen. Immer.'], ['Die Palisade hält den Wind ab. Und Schlimmeres.'], ['Die Eisgrotte liegt östlich im ewigen Schnee.'], ['Zieh dich warm an!'], ['Mein Großvater hat den Frostdrachen noch schlafen sehen.']] },
  moor: { sur: ['Schilf', 'Torf', 'Unke', 'Moos', 'Binse', 'Kröte', 'Reet', 'Nebel', 'Sumpf', 'Lache', 'Riet', 'Moor'], first: ['Glibb', 'Mudda', 'Rohr', 'Unke', 'Brakwa', 'Schlick', 'Reet', 'Pips', 'Kröt', 'Molla', 'Linse', 'Quaki'], img: [P4(0), P4(2), P4(3), P4(5), P1(7)],
    lines: [['Die Aale sind dieses Jahr grau.'], ['Torf brennt lange und warm.'], ['Das Moor gibt, das Moor nimmt.'], ['Ich habe den Tempel noch gesehen, bevor er versank.'], ['Fall nicht ins Wasser. Die Blutegel sind hungrig.'], ['Unsere Stege verbinden alle Häuser. Fast alle.'], ['Nachts tanzen Irrlichter über dem Wasser.'], ['Der Versunkene Tempel liegt im Süden des Moors.']] },
  kreuz: { sur: ['Händler', 'Wagner', 'Kutscher', 'Krämer', 'Gast', 'Bote', 'Schreiber', 'Wechsler', 'Pilger', 'Sattler', 'Böttcher', 'Fuhrmann'], first: ['Wendelin', 'Matz', 'Ole', 'Agathe', 'Martha', 'Gregor', 'Ebert', 'Hanne', 'Lukas', 'Ansgar', 'Hinrich', 'Bo'], img: [P1(0), P1(2), P1(4), P1(5), P2(1), P2(2), P3(6)],
    lines: [['Ich bin auf der Durchreise. Wie alle hier.'], ['Die Kutsche fährt erst wieder, wenn der Nebel weg ist.'], ['Ich schreibe die Geschichten der Reisenden auf.'], ['Hier treffen sich die Wege aller sechs Völker.'], ['Der Markt ist jeden Tag offen. Außer bei Regen.'], ['Gold wechseln? Nur hier, nur heute!'], ['Im Norden liegt Felsenhall, im Osten die Wüste.'], ['Abseits der Wege gibt es viel zu entdecken.']] }
};
// Namen und Figuren: bewohner.mjs (Fundstücke: Figur passt zum Namen, keine doppelten Namen im Ort)
import { bewohnerHaeuser, gassenNamen } from './bewohner.mjs';
function homesFor(folk, n) { return bewohnerHaeuser(folk, FOLK[folk], n); }
function laneNpcs(P, folk, n) { gassenNamen(folk, FOLK[folk], n).forEach((g, k) => { const a = k / n * Math.PI * 2; P.npcAt(Math.round(Math.cos(a) * 14), Math.round(Math.sin(a) * 12), g.name, g.img, g.lines, { move: k % 2 }); }); }
const shopNpcs = (P, E, B_, sh) => {
  if (B_.inn) P.roomNpc(B_.inn, 'keeper', sh.innName, sh.innImg, [], { extra: E.inn(sh.innPrice, sh.innName) });
  if (B_.shop) P.roomNpc(B_.shop, 'keeper', sh.shopName, sh.shopImg, ['Willkommen! Was darf es sein?'], { extra: E.shop(sh.items) });
  if (B_.smith) P.roomNpc(B_.smith, 'keeper', sh.smithName, sh.smithImg, ['Waffen und Rüstungen, beste Ware!'], { extra: E.shop(sh.gear) });
  (sh.guests || []).forEach((g, k) => B_.inn && P.roomNpc(B_.inn, k ? 'guest2' : 'guest1', g[0], g[1], g[2]));
  for (const [key, name, img, lines, gift] of sh.homeNpcs || []) if (B_[key]) {
    if (!gift) { P.roomNpc(B_[key], 'npc', name, img, lines); continue; }
    // einmaliges Geschenk, danach nur noch der Text
    const p = B_[key].room.spots.npc || B_[key].room.entry, say = l => E.text([`\\C[6]${name}:\\C[0]`, ...l]);
    P.roomEvent(B_[key], E.ev(p.x, p.y, name, [E.page({ image: { ...img, dir: p.dir ?? 2 }, list: [...say(lines), ...say(gift.text), E.se('Item3', 80), ...gift.cmds, ...E.text([gift.got]), E.setSelf('A')] }),
      E.page({ image: { ...img, dir: p.dir ?? 2 }, conditions: { selfSwitchValid: true, selfSwitchCh: 'A' }, list: say(lines) })]));
  }
};
const sign = (P, E, lines, dx = -3, dy = 3) => { const [x, y] = P.spot(dx, dy); P.s(x, y, 2, B(85)); P.worldEvent(x, y, E.ev(0, 0, 'Schild', E.page({ list: E.text(lines), priority: 1 }))); };
const bigTree = (P, x, y) => P.tree(x, y, true);

export const NEW_TOWNS = {
  Lindenfeld: {
    style: GRUEN,
    dress: dressLindenfeld,   // Bauerndorf: Heu, Brennholz, Vogelscheuchen, Beerensträucher, Blumenbeete
    build(P, E) {
      const B_ = cozyTown(P, E, {
        widths: [3, 4, 4, 5, 5, 6], maxHomes: 15, paddocks: 1, coops: 1, finds: 7, findsMin: 7, animals: { hund: 2, katze: 3 }, ponds: 1, yards: 0.85, innerTrees: 12, flowerPatches: 14,
        rows: [-21, -12, -4, 4, 12, 20], wiggle: 1, cross: [0], gaps: [1, 1, 2, 3], gardens: 0.5, ragged: true,
        roofs: [48, 49, 67, 48], walls: [56, 60, 56],
        center(P) { P.plaza(1, 2, 7, 3); P.tree(0, 0, true); P.obj(4, 3, B(75)); P.obj(-4, 3, B(77)); P.flowers(-6, 1, 2, 2, 0.7); P.flowers(6, 1, 2, 2, 0.7); },
        key: [
          { key: 'inn', w: 9, roof: 4, roofKind: 49, wallKind: 60, type: 'inn', name: 'Gasthaus „Zur Linde“', sign: 6 },
          { key: 'elder', w: 7, roofKind: 48, wallKind: 56, type: 'elder', name: 'Haus der Ältesten' },
          { key: 'shop', w: 7, roofKind: 67, wallKind: 56, type: 'shop', name: 'Krämerladen', sign: 4 },
          { key: 'smith', w: 7, roofKind: 54, wallKind: 57, type: 'smith', name: 'Schmiede', sign: 14 },
          { key: 'home', w: 6, roofKind: 48, wallKind: 60, type: 'home', name: 'Jorins Elternhaus' },
          { key: 'farmE', w: 6, roofKind: 49, wallKind: 60, type: 'home', name: 'Hof Sonnenfeld' }
        ],
        homes: homesFor('gruen', 8), maxHomes: 8, tier: 0, honey: true,
        deco: { backTree: bigTree, crops: [108, 109, 110, 111], wall: [77, 116, 184, 81] }
      });
      shopNpcs(P, E, B_, { innName: 'Wirtin Hilde', innImg: P1(5), innPrice: 10, shopName: 'Krämer Anton', shopImg: P1(4), smithName: 'Schmied Bodo', smithImg: P3(4),
        items: [[0, IT.heiltrank], [0, IT.gegengift], [0, IT.manatrank], [0, IT.rauchkugel]],
        gear: [[1, WP.holzschwert], [1, WP.eisenschwert], [1, WP.dolch], [1, WP.eichenstab], [2, AR.holzschild], [2, AR.lederkappe], [2, AR.lederruestung]],
        guests: [['Reisender', P2(1), ['Ich komme aus Möwenkap im Süden.', 'Die Seeleute dort fahren sogar zu den Inseln.']], ['Händlerin Ilka', P4(5), ['Am Kreuzweg im Nordosten treffen sich alle Händler.']]],
        homeNpcs: [['farmE', 'Oma Sonnenfeld', P1(7), ['Im Wald hinter dem Fluss soll ein Schatz liegen.', 'Aber das ist sicher nur ein Märchen.'], { text: ['Du gehst auf Reisen? Dann nimm meine Tränke mit.', 'Ich brauche sie nicht, ich habe ja meine Hühner.'], cmds: [E.item(IT.heiltrank, 3)], got: '\\C[3]3 × Heiltrank\\C[0] erhalten!' }]] });
      laneNpcs(P, 'gruen', 7);
      sign(P, E, ['\\C[6]Lindenfeld\\C[0]', 'Nordosten: Kreuzweg, Spiegelsee', 'Osten: Bienenhöhle · Westen: Moorwinkel', 'Nach Möwenkap über Kreuzweg']);
      // Aelteste (Hauptgeschichte)
      const elder = B_.elder;
      if (elder) P.roomEvent(elder, E.ev(elder.room.spots.npc.x, elder.room.spots.npc.y, 'Älteste Berta', [
        E.page({ image: P1(7), list: [
          ...E.text(['\\C[6]Älteste Berta:\\C[0]', 'Jorin, gut, dass du kommst.', 'Die Graufäule frisst sich vom Schattenland', 'durch unsere Felder.']),
          ...E.text(['\\C[6]Älteste Berta:\\C[0]', 'Vor langer Zeit haben die sechs Völker', 'den Schattenturm mit sechs Siegeln verschlossen.', 'Jemand hat ihn wieder geöffnet.']),
          ...E.text(['\\C[6]Älteste Berta:\\C[0]', 'Hol die Siegel zurück: Wald, Berg, Sand,', 'Moor, Frost und Meer. Jedes Volk hütet eines.', 'In welcher Reihenfolge, entscheidest du.']),
          ...E.text(['\\C[6]Älteste Berta:\\C[0]', 'Fang klein an. In der Bienenhöhle östlich', 'stimmt etwas nicht. Sieh dort nach.', 'Und nimm das hier mit.']),
          E.item(IT.heiltrank, 3), E.gold(100), E.item(IT.weltkarte), ...E.text(['\\C[3]3 Heiltränke\\C[0], \\C[3]100 Gold\\C[0] und die \\C[3]Weltkarte\\C[0] erhalten!', 'Die Karte kannst du unter „Gegenstand“ benutzen.']),
          E.setSwitch(SW.auftrag), E.setSelf('A')] }),
        E.page({ image: P1(7), conditions: { selfSwitchValid: true, selfSwitchCh: 'A' }, list: [
          { code: 355, params: ['var n=[21,22,23,24,25,26].filter(function(i){return $gameParty.hasItem($dataItems[i]);}).length; $gameVariables.setValue(1, n);'] },
          ...E.ifVar(1, 0, 6, E.text(['\\C[6]Älteste Berta:\\C[0]', 'Alle sechs Siegel! Unglaublich.', 'Der Schattenturm liegt im Nordosten,', 'im Schattenland. Viel Glück!']),
            E.text(['\\C[6]Älteste Berta:\\C[0]', 'Siegel gesammelt: \\V[1] von 6.', 'Die Völker leben weit verstreut.', 'Frag in den Gasthäusern nach dem Weg.']))] })
      ]));
      const home = B_.home;
      if (home) {
        P.roomNpc(home, 'npc', 'Mutter Elsa', P1(5), ['Pass auf dich auf, Jorin.', 'Wenn du müde bist, leg dich hier hin.'], { extra: [...E.choice(['Ausruhen', 'Weiter'], [[E.fadeout(), E.recoverAll(), E.wait(30), E.fadein(), ...E.text(['Alle sind wieder bei Kräften.'])], []], 1)] });
        P.worldEvent(...P.spot(home.outX + 2, home.outY + 1), E.ev(0, 0, 'Einleitung', [E.page({ trigger: 3, priority: 0, list: [
          ...E.text(['Lindenfeld, ein Dorf im Herzen der Grünmark.', 'Seit einigen Wochen wird im Norden das Gras grau,', 'und niemand weiß, warum.']),
          ...E.text(['Heute Morgen hat die Älteste Berta', 'nach Jorin rufen lassen.', '\\C[6]Frag im Dorf nach ihrem Haus.\\C[0]']),
          E.setSwitch(SW.intro)] }), E.page({ conditions: { switch1Valid: true, switch1Id: SW.intro }, priority: 0 })]));
        P.ctx.start = { mx: P.ox + home.outX, my: P.oy + home.outY };
      }
      if (B_.farmE) { const c = B_.farmE.room.spots.chest2 || { x: 2, y: B_.farmE.room.height - 3 }; P.roomEvent(B_.farmE, E.chest(c.x, c.y, { item: IT.heiltrank, n: 2 }, '2 Heiltränke')); }
      P.npcAt(2, 6, 'Ole', P3(6), ['Das Haus der Ältesten?', elder ? 'Folge den Gassen, es hat ein rotes Dach.' : 'Gleich hier im Dorf.']);
    }
  },
  Kreuzweg: {
    style: STYLES2.kreuz,
    dress: dressKreuzweg,   // Handelsknoten: Laternen, Warenstapel, Anbindebalken, Wegweiser, Banner
    build(P, E) {
      const B_ = cozyTown(P, E, {
        widths: [4, 5, 5, 6, 7], maxHomes: 15, paddocks: 2, finds: 6, findsMin: 6, animals: { hund: 2, katze: 2, huhn: 2 }, ponds: 1, yards: 0.5, innerTrees: 8, flowerPatches: 8,
        rows: [-21, -12, -4, 4, 12, 20], wiggle: 0, cross: [0], mainWidth: 3, gaps: [1, 1, 1, 2], stalls: 4, lamps: 211, alleys: 0.6,
        roofs: [49, 48, 54, 50], walls: [58, 57, 56, 60],
        center(P) { P.plaza(1, 1, 8, 4); P.obj(1, 1, B(75)); },
        key: [
          { key: 'inn', w: 10, roof: 4, roofKind: 49, wallKind: 58, type: 'inn', name: 'Großes Rasthaus „Kreuzweg“', sign: 6 },
          { key: 'shop', w: 7, roofKind: 48, wallKind: 58, type: 'shop', name: 'Handelskontor', sign: 4 },
          { key: 'smith', w: 7, roofKind: 54, wallKind: 57, type: 'smith', name: 'Waffenhändler', sign: 1 },
          { key: 'stall', w: 6, roofKind: 49, wallKind: 56, type: 'home', name: 'Stallmeisterhaus' }
        ],
        homes: homesFor('kreuz', 7), maxHomes: 7, tier: 1, deco: { wall: [77, 116, 116, 85] }
      });
      shopNpcs(P, E, B_, { innName: 'Wirtin Martha', innImg: P1(5), innPrice: 20, shopName: 'Kaufmann Ebert', shopImg: P1(4), smithName: 'Waffenhändler Gregor', smithImg: P3(4),
        items: [[0, IT.heiltrank], [0, IT.grHeiltrank], [0, IT.manatrank], [0, IT.gegengift], [0, IT.phoenix], [0, IT.rauchkugel], [0, IT.feuerbombe]],
        gear: [[1, WP.eisenschwert], [1, WP.eisenfaust], [1, WP.krummdolch], [1, WP.kristallstab], [2, AR.eisenschild], [2, AR.eisenhelm], [2, AR.kettenhemd], [2, AR.gluecksring]],
        guests: [['Pilgerin Hanne', P2(2), ['Von hier führen Wege in alle Richtungen.', 'Norden: Felsenhall. Osten: die Wüste.', 'Süden: Möwenkap. Westen: Lindenfeld.']], ['Barde Lukas', P2(1), ['Ich singe von den sechs Siegeln!', 'Leider kenne ich nur die erste Strophe.']]],
        homeNpcs: [['stall', 'Stallmeister Hinrich', P1(2), ['Seit dem grauen Nebel sind meine Pferde unruhig.', 'Sie spüren, dass etwas nicht stimmt.'], { text: ['Du reist viel, oder? Nimm das mit.'], cmds: [E.item(IT.wanderbrot, 2), E.item(IT.rauchkugel)], got: '\\C[3]2 × Wanderbrot\\C[0] und \\C[3]Rauchkugel\\C[0] erhalten!' }]] });//rauen Nebel geflohen.']]] });
      laneNpcs(P, 'kreuz', 8);
      sign(P, E, ['\\C[6]Kreuzweg\\C[0]', 'Rasthof und Markt', 'N: Felsenhall · O: Oase Sahir', 'S: Möwenkap · W: Lindenfeld']);
    }
  },
  'Möwenkap': {
    style: STYLES2.meer,
    dress: dressMoewenkap,   // Hafen: Poller, Fässer und Kisten am Ufer, Fischstand, Laternen, Blumenkästen
    build(P, E) {
      const B_ = cozyTown(P, E, {
        widths: [3, 4, 4, 5, 6], maxHomes: 13, ponds: 0, yards: 0.5, finds: 6, findsMin: 5, animals: { katze: 4, hund: 1 }, innerTrees: 6, flowerPatches: 8,
        rows: [-21, -13, -5, 3, 11], wiggle: 1, cross: [0], gaps: [1, 1, 2], stalls: 2, alleys: 0.6,
        roofs: [50, 52, 50, 51], walls: [61, 56, 61],
        key: [
          { key: 'inn', w: 9, roof: 4, roofKind: 52, wallKind: 61, type: 'inn', name: 'Gasthaus „Zum Anker“', sign: 6 },
          { key: 'shop', w: 7, roofKind: 50, wallKind: 61, type: 'shop', name: 'Fischmarkt und Vorräte', sign: 4 },
          { key: 'smith', w: 7, roofKind: 52, wallKind: 56, type: 'smith', name: 'Werft und Waffen', sign: 1 },
          { key: 'mira', w: 6, roofKind: 52, wallKind: 56, type: 'home', name: 'Miras Haus' }
        ],
        homes: homesFor('meer', 7), maxHomes: 7, tier: 1, deco: { wall: [116, 77, 116, 82] }
      });
      shopNpcs(P, E, B_, { innName: 'Wirt Kalle', innImg: P2(3), innPrice: 20, shopName: 'Fischhändlerin Wenke', shopImg: P2(5), smithName: 'Bootsbauer Jaan', smithImg: P2(4),
        items: [[0, IT.heiltrank], [0, IT.gegengift], [0, IT.manatrank], [0, IT.phoenix], [0, IT.wanderbrot]],
        gear: [[1, WP.eisenschwert], [1, WP.krummdolch], [1, WP.heilerstab], [2, AR.eisenschild], [2, AR.lederruestung], [2, AR.kettenhemd]],
        guests: [['Matrose Piet', P2(4), ['Draußen im Meer liegen drei Inseln.', 'Auf der im Südosten steht eine Grotte,', 'aus der es nachts leuchtet.']], ['Händler Oskar', P4(4), ['Im Moor im Westen versinkt ein alter Tempel.']]],
        homeNpcs: [['mira', 'Miras Vater', P2(1), ['Mira ist am Hafen. Wie immer.', 'Sie hört dem Meer zu, sagt sie.'], { text: ['Wenn du mit ihr reist, gib ihr das hier.', 'Sie vergisst immer ihre Tränke.'], cmds: [E.item(IT.manatrank, 2), E.item(IT.gegengift, 2)], got: '\\C[3]2 × Manatrank\\C[0] und \\C[3]2 × Gegengift\\C[0] erhalten!' }]] });
      laneNpcs(P, 'meer', 6);
      sign(P, E, ['\\C[6]Möwenkap\\C[0]', 'Hafen des Gezeitenvolks', 'Norden: Lindenfeld, Kreuzweg']);
      const pier = P.pier(9);
      if (pier) {
        const [ex, ey] = pier.end, [dx, dy] = pier.dir;
        recruit(P, E, ex - dx * 3, ey - dy * 3, ACT.mira, SW.mira, A2_(3), 'Mira',
          ['Das Meer ist unruhig. Ich spüre es.', 'Du suchst die Siegel? Das Meersiegel liegt', 'in der Gezeitengrotte auf der Insel im Südosten.'],
          ['Dann komme ich mit. Ohne Heilerin', 'kommt ihr sowieso nicht weit.']);
        const sp = chunkPos(P.ox + pier.beyond[0], P.oy + pier.beyond[1]);
        const [hx, hy] = P.spot(ex - dx * 6 + dy * 2, ey - dy * 6 + dx * 2);
        P.npc(hx, hy, 'Hafenmeisterin Bente', P2(5), ['Du willst zu den Inseln?'], { extra: [
          ...E.ifSwitch(SW.boot, true, E.text(['\\C[6]Hafenmeisterin Bente:\\C[0]', 'Die „Seeschwalbe“ liegt am Ende des Stegs.']),
            [...E.text(['\\C[6]Hafenmeisterin Bente:\\C[0]', 'Gut, nimm die „Seeschwalbe“.', 'Sie liegt am Ende des Stegs.', 'Geh an Bord, um sie zu steuern.']),
              { code: 202, params: [1, 0, sp.mapId, sp.x, sp.y] }, E.setSwitch(SW.boot), ...E.text(['Das Schiff \\C[3]Seeschwalbe\\C[0] steht bereit!'])])] });
        // Boote als Deko neben dem Steg
        for (const k of [3, 6]) { const bx = ex - dx * k + dy * 2, by = ey - dy * k + dx * 2; if (P.wet(bx, by)) P.worldEvent(bx, by, E.ev(0, 0, 'Boot', E.page({ image: { name: 'Vehicle', index: 0, dir: dy ? 4 : 2 }, priority: 1, walkAnime: false, list: E.text(['Ein kleines Fischerboot. Es riecht nach Fisch.']) }))); }
        P.ctx.shipHome = { mx: P.ox + pier.beyond[0], my: P.oy + pier.beyond[1] };
      }
    }
  },
  Sylvenheim: {
    style: STYLES2.wald,
    build(P, E) {
      const B_ = cozyTown(P, E, {
        widths: [3, 4, 4, 5], maxHomes: 12, ponds: 1, yards: 0.5, spread: 0.6, finds: 6, findsMin: 4, animals: { katze: 2, huhn: 3 }, innerTrees: 45, flowerPatches: 14,
        rows: [-20, -11, -2, 7, 16], wiggle: 3, cross: [0], gaps: [2, 3, 3, 4], gardens: 0.15, alleys: 0.4, ragged: true,
        roofs: [66, 64, 65], walls: [74, 73, 72],
        center(P) { P.plaza(0, 4, 5, 3, 17); for (const [x, y] of [[-2, -1], [1, -2], [-4, 1]]) P.tree(x, y, true); P.flowers(-6, 5, 12, 3, 0.3); },
        key: [
          { key: 'inn', w: 8, roof: 4, roofKind: 66, wallKind: 74, type: 'inn', name: 'Rasthaus „Moosbett“' },
          { key: 'shop', w: 6, roofKind: 64, wallKind: 73, type: 'shop', name: 'Kräuterhütte', sign: 15 },
          { key: 'smith', w: 6, roofKind: 66, wallKind: 73, type: 'smith', name: 'Stabschnitzer', sign: 10 },
          { key: 'elder', w: 7, roofKind: 64, wallKind: 74, type: 'elder', name: 'Haus der Baumhüterin' }
        ],
        homes: homesFor('wald', 6), maxHomes: 6, tier: 2,
        deco: { backTree: bigTree, wall: [91, 170, 171, 87] }
      });
      shopNpcs(P, E, B_, { innName: 'Wirtin Farna', innImg: P4(1), innPrice: 15, shopName: 'Kräuterfrau Ilse', shopImg: P4(5), smithName: 'Schnitzer Lorin', smithImg: P4(0),
        items: [[0, IT.heiltrank], [0, IT.manatrank], [0, IT.gegengift], [0, IT.phoenix]],
        gear: [[1, WP.eichenstab], [1, WP.heilerstab], [1, WP.dolch], [1, WP.eisenschwert], [2, AR.zauberhut], [2, AR.stoffkleid], [2, AR.magierrobe]],
        guests: [['Jäger Birk', P1(2), ['Die Wurzelruine liegt nordöstlich im Wald.', 'Dort wurzelt etwas, das nicht dorthin gehört.']]],
        homeNpcs: [['elder', 'Baumhüterin Eiba', P4(7), ['Die alten Bäume flüstern von Schmerz.', 'In der Wurzelruine hat sich der Schatten festgesetzt.', 'Dort liegt unser Waldsiegel.']]] });
      // zwischen den Huetten Baeume (Waldsiedlung)
      for (let k = 0; k < 40; k++) { const x = Math.round((P.r() - 0.5) * 50), y = Math.round((P.r() - 0.5) * 46); if (P.landOk(x, y) && P.landOk(x + 1, y) && P.landOk(x, y + 1) && P.landOk(x + 1, y + 1) && !P.ctx.ROAD[P.i(x, y + 1)] && !P.ctx.ROAD[P.i(x + 1, y + 1)]) P.tree(x, y, k % 3 !== 0); }
      laneNpcs(P, 'wald', 6);
      sign(P, E, ['\\C[6]Sylvenheim\\C[0]', 'Heim des Waldvolks', 'Osten: Felsenhall · Süden: Moorwinkel']);
      recruit(P, E, 6, 6, ACT.selva, SW.selva, A3_(7), 'Selva', ['Du bist der Junge aus Lindenfeld?', 'Die Bäume haben dich angekündigt.', 'Ich will die Wurzelruine befreien.'], ['Dann gehen wir zusammen.', 'Meine Flammen gegen den Schatten!']);
    },
    dress: dressSylvenheim,   // Waldsiedlung: Stümpfe, Holz, Feenringe aus Pilzen, Kräuterbeet, grüne Banner
  },
  'Oase Sahir': {
    style: STYLES2.sand,
    dress: dressOaseSahir,   // Rastplätze, Teppiche, Kisten und Krüge am Basar, Kakteen, Laternen
    build(P, E) {
      const B_ = cozyTown(P, E, {
        widths: [3, 4, 5, 5, 6], maxHomes: 12, ponds: 0, yards: 0.3, finds: 6, findsMin: 1, animals: { katze: 3, huhn: 2 }, innerTrees: 14, flowerPatches: 6, ringTree: palm, fence: 22, deco: { flowers: [175, 187, 188], wall: [77, 116, 175], crops: [111, 109], back: [77, 116, 175, 100] },
        rows: [-22, -14, 12, 20], wiggle: 1, cross: [-13, 13], gaps: [1, 1, 1, 2], stalls: 3, alleys: 0.5, ragged: true,
        roofs: [69, 68, 69], walls: [77, 62, 77],
        center(P) { P.water(-6, -4, 13, 9, 8); P.quelle('quelle', 0, 0); for (const [x, y] of [[-8, -4], [8, -3], [-7, 4], [7, 4], [0, -6], [0, 5]]) { const [a, b] = P.spot(x, y); if (P.landOk(a, b + 1)) { P.obj(a, b, B(172), false); P.obj(a, b + 1, B(180)); } } P.plaza(0, 0, 10, 6, 35); for (const [x, y] of [[-22, -4], [17, -4], [-22, 4], [17, 5]]) { if ([0, 1, 2].every(a => [0, 1, 2].every(b => P.landOk(x + a, y + b) && !P.ctx.ROAD[P.i(x + a, y + b)]))) [[208, 209, 210], [216, 217, 218], [224, 225, 226]].forEach((row, j) => row.forEach((t, i) => P.obj(x + i, y + j, B(t), !(j === 2 && i === 1)))); } },
        key: [
          { key: 'inn', w: 8, roof: 3, roofKind: 68, wallKind: 62, type: 'inn', name: 'Karawanserei', sign: 6 },
          { key: 'shop', w: 6, roofKind: 69, wallKind: 77, type: 'shop', name: 'Basarzelt', sign: 4 },
          { key: 'smith', w: 6, roofKind: 69, wallKind: 77, type: 'smith', name: 'Klingenzelt', sign: 1 },
          { key: 'elder', w: 7, roofKind: 68, wallKind: 62, type: 'elder', name: 'Zelt der Sippenmutter' }
        ],
        homes: homesFor('sand', 6), maxHomes: 6, tier: 4, deco: { wall: [77, 116, 175, 187] }
      });
      shopNpcs(P, E, B_, { innName: 'Wirt Hamid', innImg: P4(6), innPrice: 30, shopName: 'Händlerin Zarah', shopImg: P4(7), smithName: 'Klingenmeister Rasim', smithImg: P4(4),
        items: [[0, IT.grHeiltrank], [0, IT.manatrank], [0, IT.phoenix], [0, IT.feuerbombe], [0, IT.gegengift]],
        gear: [[1, WP.stahlschwert], [1, WP.krummdolch], [1, WP.kristallstab], [2, AR.kettenhemd], [2, AR.windstiefel], [2, AR.gluecksring]],
        guests: [['Karawanenführer Omar', P4(4), ['Das Sonnengrab liegt im Südosten der Wüste.', 'Nimm Gegengift mit.']]],
        homeNpcs: [['elder', 'Sippenmutter Leyla', P4(7), ['Die Grabwächterin ist erwacht.', 'Sie hält unser Sandsiegel fest.', 'Fenn wollte allein hin. Halte ihn auf, oder hilf ihm.']]] });
      laneNpcs(P, 'sand', 6);
      sign(P, E, ['\\C[6]Oase Sahir\\C[0]', 'Lager des Sandvolks', 'Westen: Kreuzweg'], -11, 6);
      recruit(P, E, 9, -6, ACT.fenn, SW.fenn, A3_(6), 'Fenn', ['Pssst. Ich gehe heute Nacht ins Sonnengrab.', 'Da drin liegt mehr Gold als in ganz Lindenfeld.', 'Und angeblich ein Siegel.'], ['Na gut, zu zweit ist es sicherer.', 'Aber das Gold teilen wir gerecht. Also mir mehr.']);
    }
  },
  Frostwacht: {
    style: STYLES2.nord,
    dress: dressFrostwacht,  // Hühnerhof und Hunde am Hauptweg, Holz, Fässer, Banner, Laternen, Schneemänner
    build(P, E) {
      const B_ = cozyTown(P, E, {
        widths: [5, 6, 7], maxHomes: 10, roofH: [3, 3, 4], coops: 0, finds: 5, findsMin: 4, animals: { hund: 4 }, spread: 0.55, ponds: 0, yards: 0.3, innerTrees: 14, flowerPatches: 6, ringTree: snowPine, fence: 46, deco: { flowers: [152, 153, 163], wall: [144, 149, 185, 164], back: [100, 116, 77, 144, 185] },
        rows: [-14, -5, 4, 13], wiggle: 0, cross: [0], gaps: [1, 1, 2], alleys: 0.7, wall: 46,
        roofs: [70, 71], walls: [78, 79],
        center(P) { P.plaza(0, 5, 5, 2); P.obj(-2, 6, B(147)); P.obj(3, 6, B(149)); },
        key: [
          { key: 'inn', w: 9, roof: 4, roofKind: 70, wallKind: 79, type: 'inn', name: 'Langhaus „Zum Bären“', sign: 7 },
          { key: 'shop', w: 7, roofKind: 71, wallKind: 78, type: 'shop', name: 'Pelzhandel', sign: 4 },
          { key: 'smith', w: 7, roofKind: 70, wallKind: 78, type: 'smith', name: 'Eisschmiede', sign: 14 },
          { key: 'elder', w: 8, roofKind: 71, wallKind: 79, type: 'elder', name: 'Haus des Wachthauptmanns' }
        ],
        homes: homesFor('nord', 5), maxHomes: 5, tier: 5, deco: { wall: [144, 149, 185, 164] }
      });
      shopNpcs(P, E, B_, { innName: 'Wirtin Sigrun', innImg: P3(1), innPrice: 30, shopName: 'Pelzhändler Bjarne', shopImg: P3(6), smithName: 'Eisschmied Ragnar', smithImg: P3(4),
        items: [[0, IT.grHeiltrank], [0, IT.elixier], [0, IT.phoenix], [0, IT.manatrank]],
        gear: [[1, WP.runenschwert], [1, WP.sternenstab], [1, WP.schattendolch], [1, WP.drachenfaust], [2, AR.plattenpanzer], [2, AR.spiegelschild], [2, AR.lebensamulett]],
        guests: [['Jägerin Runa', P3(1), ['Die Eisgrotte liegt östlich im ewigen Schnee.', 'Dort schläft ein Drache. Er schläft nicht mehr.']]],
        homeNpcs: [['elder', 'Hauptmann Torvald', P3(7), ['Seit tausend Jahren halten wir Wache.', 'Das Frostsiegel liegt in der Eisgrotte,', 'bewacht von einem Drachen aus Eis.']]] });
      for (let k = 0; k < 18; k++) { const x = Math.round((P.r() - 0.5) * 50), y = Math.round((P.r() - 0.5) * 40); if (P.landOk(x, y) && P.landOk(x, y + 1) && !P.ctx.ROAD[P.i(x, y + 1)]) P.baumAus(x, y, 157, 165); }
      laneNpcs(P, 'nord', 6);
      sign(P, E, ['\\C[6]Frostwacht\\C[0]', 'Wachtburg des Nordvolks', 'Süden: Sylvenheim']);
    }
  },
  Felsenhall: {
    style: STYLES2.berg,
    dress: dressFelsenhall,  // Steinmetzplatz, Wandbehänge, Holz, Fässer, Laternen, Felsen
    build(P, E) {
      const B_ = cozyTown(P, E, {
        widths: [4, 5, 6, 7], maxHomes: 12, paddocks: 1, coops: 0, finds: 6, findsMin: 6, animals: { hund: 2, katze: 1 }, spread: 0.55, ponds: 0, yards: 0.5, innerTrees: 8, flowerPatches: 6,
        rows: [-14, -6, 2, 10, 18], wiggle: 0, cross: [0], gaps: [1, 1, 1, 2], alleys: 0.6, wall: 38, lamps: 211,
        roofs: [55, 54, 55], walls: [59, 76],
        center(P) { P.plaza(0, 3, 6, 3); P.obj(3, 3, B(75)); P.obj(-3, 4, B(77)); },
        key: [
          { key: 'inn', w: 9, roof: 4, roofKind: 55, wallKind: 59, type: 'inn', name: 'Bergschänke „Zum Amboss“', sign: 7 },
          { key: 'shop', w: 7, roofKind: 54, wallKind: 76, type: 'shop', name: 'Vorratslager', sign: 4 },
          { key: 'smith', w: 8, roofKind: 55, wallKind: 76, type: 'smith', name: 'Große Schmiede', sign: 14 },
          { key: 'elder', w: 7, roofKind: 54, wallKind: 59, type: 'elder', name: 'Halle des Steinrats' }
        ],
        homes: homesFor('berg', 6), maxHomes: 6, tier: 3, deco: { wall: [77, 116, 95, 107] }
      });
      shopNpcs(P, E, B_, { innName: 'Wirt Gorm', innImg: P3(4), innPrice: 25, shopName: 'Lagerverwalterin Hilde', shopImg: P2(7), smithName: 'Meisterschmied Durin', smithImg: P3(4),
        items: [[0, IT.grHeiltrank], [0, IT.heiltrank], [0, IT.phoenix], [0, IT.feuerbombe], [0, IT.manatrank]],
        gear: [[1, WP.stahlschwert], [1, WP.eisenfaust], [1, WP.drachenfaust], [2, AR.eisenhelm], [2, AR.kettenhemd], [2, AR.plattenpanzer], [2, AR.eisenschild]],
        guests: [['Bergmann Thrak', P3(6), ['Die Alte Zwergenmine liegt nördlich.', 'Seit der Steinriese aufgewacht ist,', 'traut sich keiner mehr hinein.']]],
        homeNpcs: [['elder', 'Steinrätin Varga', P3(1), ['Unser Bergsiegel liegt in der Alten Zwergenmine.', 'Ein Steinriese bewacht es jetzt.', 'Er war einst unser Freund.']]] });
      laneNpcs(P, 'berg', 6);
      sign(P, E, ['\\C[6]Felsenhall\\C[0]', 'Stadt des Bergvolks', 'Süden: Kreuzweg · Westen: Sylvenheim']);
      recruit(P, E, -5, 5, ACT.brakka, SW.brakka, A1(2), 'Brakka', ['Ha! Ein Bauer, der Siegel sammelt?', 'Der Steinriese in der Mine war mein Freund.', 'Jemand hat ihn verhext.'], ['Dann hauen wir den Zauber aus ihm raus.', 'Ich bin dabei!']);
    }
  },
  Moorwinkel: {
    style: STYLES2.moor,
    build(P, E) {
      const B_ = cozyTown(P, E, {
        widths: [3, 4, 5, 5], maxHomes: 11, ponds: 0, treeRing: false, finds: 5, findsMin: 4, animals: { katze: 3 }, spread: 0.65, innerTrees: 0, flowerPatches: 0,
        water: true, rows: [-15, -6, 3, 12], wiggle: 1, cross: [0], gaps: [2, 3, 3], alleys: 0.6,
        roofs: [67, 67, 66], walls: [74, 73],
        key: [
          { key: 'inn', w: 8, roof: 4, roofKind: 67, wallKind: 74, type: 'inn', name: 'Pfahlschänke' },
          { key: 'shop', w: 6, roofKind: 67, wallKind: 73, type: 'shop', name: 'Sumpfkräuter', sign: 15 },
          { key: 'smith', w: 6, roofKind: 66, wallKind: 74, type: 'smith', name: 'Reusenmacher', sign: 1 },
          { key: 'elder', w: 7, roofKind: 67, wallKind: 74, type: 'elder', name: 'Hütte der Moormutter' }
        ],
        homes: homesFor('moor', 6), maxHomes: 6, tier: 3, deco: { wall: [77, 82] }
      });
      shopNpcs(P, E, B_, { innName: 'Wirt Unke', innImg: P4(2), innPrice: 15, shopName: 'Kräuterhexe Molla', shopImg: EV(2), smithName: 'Reusenmacher Kröt', smithImg: P4(4),
        items: [[0, IT.gegengift], [0, IT.heiltrank], [0, IT.grHeiltrank], [0, IT.phoenix], [0, IT.manatrank]],
        gear: [[1, WP.krummdolch], [1, WP.kristallstab], [1, WP.eisenfaust], [2, AR.magierrobe], [2, AR.lebensamulett], [2, AR.kettenhemd]],
        guests: [['Moorgänger Schlick', P4(0), ['Der Versunkene Tempel liegt im Süden des Moors.', 'Die Hydra darin frisst unsere Boote.']]],
        homeNpcs: [['elder', 'Moormutter Brakwa', P4(3), ['Das Moorsiegel ist mit dem Tempel versunken.', 'Wer es holt, muss an der Hydra vorbei.']]] });
      // Seerosen und Schilf im Wasser
      for (let k = 0; k < 60; k++) { const x = Math.round((P.r() - 0.5) * 54), y = Math.round((P.r() - 0.5) * 50); if (P.wet(x, y) && !P.g(x, y, 1) && !P.g(x, y, 2)) P.obj(x, y, B([189, 190, 191, 187][k % 4])); }
      laneNpcs(P, 'moor', 5);
      sign(P, E, ['\\C[6]Moorwinkel\\C[0]', 'Dorf der Moorleute', 'Osten: Lindenfeld · Norden: Sylvenheim'], 2, 2);
    },
    dress: dressMoorwinkel,   // Pfahlbauten: Pfähle und Schilf am Steg, Seerosen, kahle Bäume, Kram am Ufer
  }
};
