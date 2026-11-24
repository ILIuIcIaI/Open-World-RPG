// Bauplaene der Doerfer (lokale Koordinaten, (0,0) = Ortsmitte). Jeder Plan malt mit dem TownPainter.
import { B, C } from './lib.mjs';
import { SW, IT, WP, AR, ACT } from './ids.mjs';

const P1 = i => ({ name: 'People1', index: i }), P2 = i => ({ name: 'People2', index: i }), P3 = i => ({ name: 'People3', index: i }), P4 = i => ({ name: 'People4', index: i });

export const STYLES = {
  gruen: { roof: 48, wall: 56, lane: 17, plaza: 18, fence: 22, door: 46, window: 33, inside: 'gruen' }
};

export const TOWN_SCRIPTS = {
  Lindenfeld: {
    style: STYLES.gruen,
    build(P, E) {
      // ---- Wege: Dorfplatz, Rundweg, Ausfallstrassen ----
      P.plaza(0, 0, 8, 5);
      P.path([[-26, -1], [-14, -1], [-9, 0]], 2);           // nach Westen
      P.path([[8, 0], [14, -1], [27, -1]], 2);              // nach Osten
      P.path([[-1, 5], [-1, 13], [1, 19], [1, 27]], 2);     // nach Sueden
      P.path([[1, -5], [2, -12], [3, -27]], 2);             // nach Norden
      // Rundweg um den Ortskern (keine Sackgassen)
      P.path([[-15, -1], [-15, -10], [-4, -12], [2, -12]], 2);
      P.path([[14, -1], [15, 9], [6, 12], [-1, 12]], 2);
      P.path([[-15, -1], [-15, 9], [-1, 12]], 2);
      // ---- Platz: Linde und Brunnen ----
      P.tree(-1, -2, true);
      P.obj(3, 1, B(75));                                    // Brunnen
      P.obj(-4, 2, B(77)); P.obj(5, -2, B(85));
      P.flowers(-7, -4, 3, 2, 0.6); P.flowers(5, 2, 3, 2, 0.6);
      // ---- Haeuser ----
      const inn = P.house({ x: -6, y: -20, w: 9, roof: 4, roofKind: 49, wallKind: 60, type: 'inn', name: 'Gasthaus „Zur Linde“', sign: 6 });
      P.lane(inn.outX, inn.outY, inn.outX, -5, 2);
      const elder = P.house({ x: 6, y: -18, w: 7, roof: 3, roofKind: 48, wallKind: 56, type: 'elder', name: 'Haus der Ältesten' });
      P.lane(elder.outX, elder.outY, elder.outX - 3, -12, 2);
      const shop = P.house({ x: -24, y: -14, w: 7, roof: 3, roofKind: 67, wallKind: 56, type: 'shop', name: 'Krämerladen', sign: 4 });
      P.lane(shop.outX, shop.outY, shop.outX, -1, 2);
      const smith = P.house({ x: -24, y: 3, w: 7, roof: 3, roofKind: 54, wallKind: 57, type: 'smith', name: 'Schmiede', sign: 14 });
      P.lane(smith.outX, smith.outY, smith.outX + 4, smith.outY, 2); P.lane(smith.outX + 4, smith.outY, -15, smith.outY, 2);
      const home = P.house({ x: 17, y: -9, w: 6, roof: 3, roofKind: 48, wallKind: 60, type: 'home', name: 'Jorins Elternhaus' });
      P.lane(home.outX, home.outY, 15, home.outY, 2);
      const home2 = P.house({ x: 17, y: 4, w: 6, roof: 3, roofKind: 67, wallKind: 56, type: 'home', name: 'Haus der Müllers' });
      P.lane(home2.outX, home2.outY, 15, home2.outY, 2);
      const farmW = P.house({ x: -13, y: 14, w: 6, roof: 3, roofKind: 67, wallKind: 56, type: 'home', name: 'Hof Weidenbach' });
      P.lane(farmW.outX, farmW.outY, -1, farmW.outY, 2);
      const farmE = P.house({ x: 7, y: 15, w: 6, roof: 3, roofKind: 49, wallKind: 60, type: 'home', name: 'Hof Sonnenfeld' });
      P.lane(farmE.outX, farmE.outY, 2, farmE.outY, 2);
      // ---- Felder, Zaeune, Gaerten ----
      P.field(-24, 14, 9, 6); P.fence(-25, 13, 11, 8, [[-15, 16]]);
      P.field(15, 15, 9, 6, [109, 110]); P.fence(14, 14, 11, 8, [[14, 17]]);
      P.flowers(17, -4, 6, 1, 0.8); P.flowers(17, 9, 6, 1, 0.8);
      P.obj(24, -6, B(184)); P.obj(24, 7, B(184));            // Heuhaufen
      P.obj(-17, -13, B(77)); P.obj(-17, -12, B(77)); P.obj(-25, 0, B(116)); P.obj(-18, 7, B(77)); // Faesser, Kisten
      P.obj(-10, -21, B(77)); P.obj(4, -21, B(116));
      P.obj(-12, 21, B(104)); P.obj(19, 20, B(104));          // Vogelscheuchen
      // ---- Teich mit Steg (Nordosten) ----
      P.water(14, -24, 9, 6, 0);
      P.obj(13, -21, B(190), true); P.obj(18, -23, B(189), true);
      // ---- Baeume am Dorfrand ----
      for (const [x, y, big] of [[-27, -14, 1], [-28, 6, 1], [-20, -22, 0], [-14, -22, 1], [22, -18, 0], [25, 0, 1], [-6, 22, 0], [10, 23, 1], [-27, 10, 0], [26, 12, 1], [-9, -16, 0], [11, -8, 0]])
        P.tree(x, y, !!big);
      // ---- Schilder ----
      P.worldEvent(-3, 5, E.sign(0, 0, ['\\C[6]Lindenfeld\\C[0]', 'Norden: Kreuzweg, Spiegelsee', 'Süden: Möwenkap, Bienenhöhle', 'Westen: Moorwinkel']));

      // ---- Bewohner ----
      P.npc(-5, -3, 'Bauer Hennes', P1(2), ['Die Ernte war schlecht dieses Jahr.', 'Im Norden soll das Gras grau werden,', 'einfach so, über Nacht.'], { move: 1 });
      P.npc(6, 3, 'Lotte', P1(1), ['Hast du schon den Brunnen gesehen?', 'Mein Opa sagt, er ist älter als das Dorf.'], { move: 1 });
      P.npc(-12, -8, 'Wachmann Ole', P3(6), ['Halte dich an die Straßen.', 'Abseits der Wege laufen Wölfe herum.', 'Und in der Bienenhöhle summt es seit Wochen ganz böse.']);
      P.npc(10, 13, 'Bäuerin Grete', P1(5), ['Die Vogelscheuchen helfen nicht mehr.', 'Die Krähen haben keine Angst mehr vor gar nichts.'], { move: 1 });
      P.npc(-20, 17, 'Knecht Pit', P1(0), ['Wenn du nach Westen gehst, kommst du ins Moor.', 'Dort wohnen die Moorleute auf Pfählen über dem Wasser.']);
      P.npc(20, -16, 'Angler Fritz', P1(4), ['Pssst! Du verscheuchst die Fische.', 'Man sagt, auf einer Insel im Südosten', 'liegt ein Schatz. Aber ohne Boot …']);
      P.npc(-1, 8, 'Kind Mia', P1(3), ['Fang mich doch!'], { move: 1 });

      // ---- Innen: Gasthaus ----
      P.roomNpc(inn, 'keeper', 'Wirtin Hilde', P1(5), [], { extra: E.inn(10, 'Wirtin Hilde') });
      P.roomNpc(inn, 'guest1', 'Reisender', P2(1), ['Ich komme aus Möwenkap im Süden.', 'Die Seeleute dort fahren sogar zu den Inseln.']);
      P.roomNpc(inn, 'guest2', 'Händlerin Ilka', P4(5), ['Am Kreuzweg im Nordosten treffen sich alle Händler.', 'Von dort geht es in die Wüste zur Oase Sahir.']);
      // ---- Laden ----
      P.roomNpc(shop, 'keeper', 'Krämer Anton', P1(4), ['Willkommen! Was darf es sein?'], { extra: E.shop([[0, IT.heiltrank], [0, IT.gegengift], [0, IT.manatrank], [0, IT.rauchkugel]]) });
      P.roomNpc(smith, 'keeper', 'Schmied Bodo', P3(4), ['Gutes Eisen, ehrlicher Preis.'], { extra: E.shop([[1, WP.holzschwert], [1, WP.eisenschwert], [1, WP.dolch], [1, WP.eichenstab], [2, AR.holzschild], [2, AR.lederkappe], [2, AR.lederruestung]]) });
      // ---- Haus der Aeltesten: Hauptgeschichte ----
      P.roomEvent(elder, E.ev(elder.room.spots.npc.x, elder.room.spots.npc.y, 'Älteste Berta', [
        E.page({ image: P1(7), list: [
          ...E.text(['\\C[6]Älteste Berta:\\C[0]', 'Jorin, gut, dass du kommst.', 'Die Graufäule frisst sich vom Schattenland', 'durch unsere Felder.']),
          ...E.text(['\\C[6]Älteste Berta:\\C[0]', 'Vor langer Zeit haben die sechs Völker', 'den Schattenturm mit sechs Siegeln verschlossen.', 'Jemand hat ihn wieder geöffnet.']),
          ...E.text(['\\C[6]Älteste Berta:\\C[0]', 'Hol die Siegel zurück: Wald, Berg, Sand,', 'Moor, Frost und Meer. Jedes Volk hütet eines.', 'In welcher Reihenfolge, entscheidest du.']),
          ...E.text(['\\C[6]Älteste Berta:\\C[0]', 'Fang klein an. In der Bienenhöhle südöstlich', 'stimmt etwas nicht. Sieh dort nach.', 'Und nimm das hier mit.']),
          E.item(IT.heiltrank, 3), E.gold(100), E.item(IT.weltkarte), ...E.text(['\\C[3]3 Heiltränke\\C[0], \\C[3]100 Gold\\C[0] und die \\C[3]Weltkarte\\C[0] erhalten!', 'Die Karte kannst du unter „Gegenstand“ benutzen.']),
          E.setSwitch(SW.auftrag), E.setSelf('A')] }),
        E.page({ image: P1(7), conditions: { selfSwitchValid: true, selfSwitchCh: 'A' }, list: [
          { code: 355, params: ['var n=[21,22,23,24,25,26].filter(function(i){return $gameParty.hasItem($dataItems[i]);}).length; $gameVariables.setValue(' + 1 + ', n);'] },
          ...E.ifVar(1, 0, 6, E.text(['\\C[6]Älteste Berta:\\C[0]', 'Alle sechs Siegel! Unglaublich.', 'Der Schattenturm liegt im Nordosten,', 'hinter den Bergen. Viel Glück!']),
            E.text(['\\C[6]Älteste Berta:\\C[0]', 'Siegel gesammelt: \\V[1] von 6.', 'Die Völker leben weit verstreut.', 'Frag in den Gasthäusern nach dem Weg.']))] })
      ]));
      P.roomNpc(home, 'npc', 'Mutter Elsa', P1(5), ['Pass auf dich auf, Jorin.', 'Wenn du müde bist, leg dich hier hin.'], { extra: [...E.choice(['Ausruhen', 'Weiter'], [[E.fadeout(), E.recoverAll(), E.wait(30), E.fadein(), ...E.text(['Alle sind wieder bei Kräften.'])], []], 1)] });
      P.roomNpc(home2, 'npc', 'Herr Müller', P1(6), ['Früher konnte man nachts noch die Sterne sehen.', 'Jetzt hängt im Nordosten immer so ein grauer Schleier.']);
      P.roomNpc(farmW, 'npc', 'Bauer Weidenbach', P1(2), ['Meine Kühe geben kaum noch Milch.', 'Irgendwas liegt in der Luft.']);
      P.roomNpc(farmE, 'npc', 'Oma Sonnenfeld', P1(7), ['Im Keller unter dem Brunnen soll früher', 'ein Schatz versteckt gewesen sein.', 'Aber das ist sicher nur ein Märchen.']);
      P.roomEvent(farmE, E.chest(2, farmE.room.height - 3, { item: IT.heiltrank, n: 2 }, '2 Heiltränke'));
      // Einleitung (einmal beim Spielstart)
      P.worldEvent(home.outX + 3, home.outY + 1, E.ev(0, 0, 'Einleitung', [E.page({ trigger: 3, priority: 0, list: [
        ...E.text(['Lindenfeld, ein Dorf im Herzen der Grünmark.', 'Seit einigen Wochen wird im Norden das Gras grau,', 'und niemand weiß, warum.']),
        ...E.text(['Heute Morgen hat die Älteste Berta', 'nach Jorin rufen lassen.', '\C[6]Ihr Haus steht nördlich vom Dorfplatz.\C[0]']),
        E.setSwitch(SW.intro)] }), E.page({ conditions: { switch1Valid: true, switch1Id: SW.intro }, priority: 0 })]));
      // Startpunkt: vor Jorins Elternhaus
      P.ctx.start = { mx: P.ox + home.outX, my: P.oy + home.outY };
    }
  }
};

// weitere Orte
import { MORE_TOWNS } from './town_plans2.mjs';
Object.assign(TOWN_SCRIPTS, MORE_TOWNS);

// Neue Doerfer mit Gassen (ersetzen die alten Plaene)
import { NEW_TOWNS } from './town_plans3.mjs';
Object.assign(TOWN_SCRIPTS, NEW_TOWNS);
