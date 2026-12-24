// Daten fuer die gemuetlichen Innenraeume (Update v0.2 Punkt 4, Planung/v0.2/plan-schiedsrichter-innen.md Abschnitt 6):
// Voelker (Huellen, Teppiche, Moebel), Licht und Tiere, Mehrteiler, Meiden-Liste, Ensembles, Themen und Texte.
// Kachel-Nummern: B(n) = n, C(n) = 256 + n, A5(n) = 1536 + n; A2/A4-Arten als Zahl (Autotile-Art).
// Alle Kacheln stammen aus dem Kachelsatz "Inside" (Inside_A1/A2/A4/A5/B/C), alle Bilder aus !Flame, !Other2 und Nature.
export const B = i => i, C = i => 256 + i, A5 = i => 1536 + i;

// ---------- 6.1 Voelker ----------
// huellen: [Oberseite A4, Front A4, Boden A2] (beim Zelt Boden als A5-Kachel: { a5: 53 })
// betten/kamin/fenster/regale: [oben, unten]; Paare: { w: 2, oben: [..], unten: [..] }
const PAAR = (o, u) => ({ w: 2, oben: o, unten: u });
export const VOLK = {
  gruen: {
    huellen: [[99, 107, 24], [99, 107, 16]], teppiche: [27, 26, 18], rund: B(96), lang: 23, theke: 23,
    stuhl: [B(176), B(184)], hocker: B(104), betten: [[84, 92], [80, 88]], kamin: [131, 139], fenster: [[32, 40], [17, 25]],
    bilder: [B(174), B(175), PAAR([B(166), B(167)], null)], wand: [C(137), C(136)], pflanzen: [C(86), C(85), C(84), B(108)],
    seite: [B(48), B(116), B(49), B(56), B(120), B(121), B(122), B(123), B(124)],
    regale: [[64, 72], [52, 60], [51, 59], [69, 77], PAAR([B(54), B(55)], [B(62), B(63)])],
    ensembles: ['vorrat', 'ernte', 'holz'], geschirr: [C(35), C(24), C(44), C(37)], klein: [C(104), C(105), C(106), C(96)],
    licht: { tisch: 'leuchter', wand: 'wandlampe' }
  },
  meer: {
    huellen: [[98, 106, 24], [98, 106, 16]], teppiche: [34, 43], rund: B(97), lang: 39, theke: 39,
    stuhl: [B(176), B(184)], hocker: B(104), betten: [[80, 88], [84, 92]], kamin: [132, 140], fenster: [[16, 24], [32, 40]],
    bilder: [B(175), PAAR([B(166), B(167)], null)], karte: true, wand: [B(162), C(136), C(140)], pflanzen: [C(87), C(84)],
    seite: [B(209), B(56), B(49), B(217), B(218)],
    regale: [[52, 60], PAAR([B(54), B(55)], [B(62), B(63)]), [64, 72]],
    ensembles: ['fischer', 'netz', 'vorrat'], geschirr: [C(32), C(39), C(24)], klein: [C(122), C(123), C(104), C(96)],
    licht: { tisch: 'kerzenstaender', wand: 'wandlampe', boden: 'standlaterne' }
  },
  wald: {
    huellen: [[96, 104, 24], [96, 104, 16]], teppiche: [19, 18], rund: B(96), lang: 23, theke: 23,
    stuhl: [B(176), B(184)], hocker: B(104), betten: [[83, 91], [84, 92]], kamin: [131, 139], fenster: [[17, 25], [16, 24]],
    bilder: [B(174), PAAR([B(166), B(167)], null)], wand: [C(137), C(136)], pflanzen: [C(85), C(86), C(87), C(84), B(108)],
    seite: [B(121), B(48), B(209), B(116)],
    regale: [[68, 76], [64, 72], [69, 77], PAAR([B(70), B(71)], [B(78), B(79)])],
    ensembles: ['kraeuter', 'holz', 'ernte'], geschirr: [C(35), C(46), C(24), C(44)], klein: [C(104), C(105), C(99), C(100)],
    licht: { tisch: 'kerzenstaender', boden: 'standlaterne', wand: 'wandlampe' }
  },
  berg: {
    huellen: [[80, 88, 25], [80, 88, 33]], teppiche: [42, 35], rund: B(97), lang: 31, theke: 31,
    stuhl: [B(177), B(185)], hocker: B(104), betten: [[83, 91], [80, 88]], kamin: [131, 139], fenster: [[16, 24]],
    bilder: [B(192), B(193), B(194), C(138)], wandteppich: true, wand: [C(131), C(138), B(192)], pflanzen: [C(87)],
    seite: [B(209), B(224), B(225), B(57)],
    regale: [[67, 75], [51, 59], [50, 58]],
    ensembles: ['bier', 'bergbau', 'vorrat'], geschirr: [C(20), C(36), C(16), C(33)], klein: [C(121), C(120), C(96), C(92)],
    licht: { tisch: 'leuchter', wand: 'wandfackel', halle: 'feuerschale' }
  },
  sand: {
    huellen: [[115, 123, 17], [115, 123, 32]], teppiche: [42, 26, 35], rund: B(98), lang: 39, theke: 39,
    stuhl: null, hocker: B(105), betten: [[84, 92], 'doppel'], kamin: [132, 140], fenster: [[33, 41], [34, 42]],
    bilder: [], wandteppich: true, vorhang: [145, 153], wand: [B(162), C(137)], pflanzen: [C(87), C(84)],
    seite: [B(200), B(201), B(49), B(100)],
    regale: [[52, 60], PAAR([B(65), B(66)], [B(73), B(74)])],
    ensembles: ['krug', 'basar', 'gewuerz'], geschirr: [C(46), C(35), C(24), C(0)], klein: [C(96), C(97), C(84), C(125)],
    licht: { tisch: 'kerzenstaender', wand: 'wandlampe', boden: 'feuerschale' }
  },
  zelt: {
    huellen: [[118, 126, { a5: 53 }]], teppiche: [42, 43, 35], rund: B(98), lang: 39, theke: 39,
    stuhl: null, hocker: B(105), betten: [[84, 92]], kamin: null, fenster: [], vorhang: [144, 152],
    bilder: [], wandteppich: true, wand: [B(162), C(137)], pflanzen: [C(87), C(84)],
    seite: [B(200), B(201), B(49), B(100)],
    regale: [[52, 60], PAAR([B(65), B(66)], [B(73), B(74)])],
    ensembles: ['krug', 'basar', 'gewuerz'], geschirr: [C(46), C(35), C(24), C(0)], klein: [C(96), C(97), C(84), C(125)],
    licht: { tisch: 'kerzenstaender', boden: 'feuerschale' }
  },
  nord: {
    huellen: [[97, 105, 24], [97, 105, 16]], teppiche: [43, 26], rund: B(96), lang: 31, theke: 31,
    stuhl: [B(177), B(185)], hocker: B(104), betten: [[80, 88], [83, 91]], kamin: [133, 141], kamin2: [131, 139], fenster: [[16, 24]],
    bilder: [C(139), C(138), C(131), C(132)], wandteppich: true, wand: [C(140), C(141), C(139)], pflanzen: [C(87)],
    seite: [B(56), B(57), B(209), B(224)],
    regale: [[67, 75], [51, 59], [50, 58]],
    ensembles: ['jagd', 'vorrat', 'bier'], geschirr: [C(20), C(36), C(16), C(33)], klein: [C(96), C(97), C(122), C(92)],
    licht: { tisch: 'leuchter', wand: 'wandfackel', halle: 'feuerschale' }
  },
  moor: {
    huellen: [[119, 127, 24], [119, 127, 33]], teppiche: [18, 19], rund: B(96), lang: 23, theke: 31,
    stuhl: null, hocker: B(104), betten: [[83, 91]], kamin: [131, 139], fenster: [[16, 24]],
    bilder: [B(162)], wand: [C(137), C(136), C(135)], pflanzen: [C(86), C(87)],
    seite: [B(217), B(218), B(121), B(209)],
    regale: [[68, 76], [64, 72]],
    ensembles: ['bottich', 'netz', 'kraeuter'], geschirr: [C(32), C(53), C(24), C(47)], klein: [C(104), C(105), C(99), C(122)],
    licht: { tisch: 'kerzenstaender', wand: 'wandlampe' }
  },
  kreuz: {
    huellen: [[113, 121, 16], [82, 90, 16]], teppiche: [42, 34, 43], rund: B(98), lang: 39, theke: 23,
    stuhl: [B(176), B(184)], hocker: B(105), betten: [[84, 92], 'doppel'], kamin: [132, 140], grossKamin: true, fenster: [[32, 40], [18, 26]],
    bilder: [B(172), B(173), PAAR([B(166), B(167)], null)], karte: true, wandteppich: true, wand: [B(162), C(136)], pflanzen: [C(84), C(87), C(85)],
    seite: [B(49), B(116), B(48)],
    regale: [[51, 59], [52, 60], PAAR([B(70), B(71)], [B(78), B(79)])],
    ensembles: ['ware', 'kontor', 'vorrat'], geschirr: [C(40), C(41), C(42), C(43), C(37), C(8)], klein: [C(92), C(93), C(94), C(118)],
    licht: { tisch: 'leuchter', wand: 'wandlampe' }
  }
};
export const DOPPELBETT = PAAR([B(81), B(82)], [B(89), B(90)]);
export const GROSSKAMIN = { w: 3, oben: [B(128), B(129), B(130)], unten: [B(136), B(137), B(138)] };
export const KLAVIER = { w: 3, oben: [B(101), B(102), B(103)], unten: [B(109), B(110), B(111)] };
export const UHR = [160, 168], SPIEGEL = [161, 169], WANDTEPPICH = [134, 142], SCHRANK = [[50, 58], [51, 59], [52, 60]];
export const WELTKARTE = [B(164), B(165)], GEMAELDE = [B(166), B(167)];
export const NACHTTISCH = [B(100), B(108)];
export const ESSE = [133, 141];

// ---------- 6.2 Licht und Tiere ----------
// Deko-Ereignisse: Prioritaet 1, Ausloeser 0, ohne Befehle, dirFix; boden: Feld wird beim Bau als Hindernis eingeplant
export const LIGHTS = {
  kaminfeuer: { name: '!Flame', index: 2, dir: 2, anim: true },
  glut: { name: '!Flame', index: 2, dir: 8, anim: true },
  eisfeuer: { name: '!Flame', index: 5, dir: 2, anim: true },
  grossfeuer: { name: '!Flame', index: 3, dir: 2, anim: true },
  leuchter: { name: '!Flame', index: 0, dir: 8, anim: true },
  wandlampe: { name: '!Flame', index: 0, dir: 6, anim: true },
  wandfackel: { name: '!Flame', index: 0, dir: 2, anim: true },
  standlaterne: { name: '!Flame', index: 1, dir: 4, anim: true, boden: true },
  kerzenstaender: { name: '!Flame', index: 1, dir: 8, pattern: 2, anim: false },
  feuerschale: { name: '!Other2', index: 7, dir: 2, anim: true, boden: true },
  katze: { name: 'Nature', index: 1, dir: 2, boden: true }
};
export const FEUER_LICHT = new Set(['kaminfeuer', 'glut', 'eisfeuer', 'grossfeuer']);

// ---------- 6.3 Mehrteiler (immer vollstaendig) ----------
// senkrecht: oben -> unten; waagrecht: Gruppen nebeneinander
export const PAIRS_V = new Map();
const pv = (a, b) => PAIRS_V.set(a, b);
for (let i = 16; i <= 18; i++) pv(i, i + 8);
for (let i = 32; i <= 35; i++) pv(i, i + 8);
for (let i = 50; i <= 55; i++) pv(i, i + 8);
for (let i = 64; i <= 71; i++) pv(i, i + 8);
for (let i = 80; i <= 84; i++) pv(i, i + 8);
for (let i = 101; i <= 103; i++) pv(i, i + 8);
for (let i = 128; i <= 133; i++) pv(i, i + 8);
pv(134, 142); for (let i = 144; i <= 147; i++) pv(i, i + 8); pv(160, 168); pv(161, 169); pv(176, 184); pv(177, 185); pv(208, 216);
pv(226, 234); pv(227, 235); pv(242, 250); pv(243, 251); pv(C(174), C(182)); pv(C(175), C(183));
export const PAIRS_H = [[81, 82], [89, 90], [54, 55], [62, 63], [65, 66], [73, 74], [70, 71], [78, 79], [101, 102, 103], [109, 110, 111],
  [128, 129, 130], [136, 137, 138], [164, 165], [166, 167]];
// Stern-Oberteile: nur an Wandlinien
export const STERN_OBEN = new Set([226, 227, C(174), C(175)]);

// ---------- 6.4 Meiden ----------
export const AVOID = new Set();
const av = (a, b = a) => { for (let i = a; i <= b; i++) AVOID.add(i); };
av(85); av(93); av(86); av(94); av(87); av(95); av(19); av(27); av(20); av(28); av(36); av(44); av(37, 39); av(45, 47);
av(117, 119); av(125, 127); av(135); av(143); av(148, 151); av(156, 159); av(163); av(170, 171); av(178, 183); av(186, 191);
// B228-239 und B244-255: laut Blatt sind nur 228-231/236-239 Risse und 244-247/252-255 Gitter; 232-235 und 248-251 sind Kisten
// und Saecke (die Ensembles vorrat/ernte in 6.5 benutzen B232, B240, B248). Gemieden wird, was die Tabelle meint.
av(195, 199); av(202); av(203); av(207); av(210); av(211); av(215); av(219, 222); av(228, 231); av(236, 239); av(244, 247); av(252, 255);
av(C(28)); av(C(38)); av(C(45)); av(C(168), C(173)); av(C(176), C(181)); av(C(184), C(187)); av(C(192), C(195));
av(C(188), C(191)); av(C(196), C(199)); av(C(204), C(207)); av(C(208), C(223));
export const RUESTUNG = new Set([C(160), C(161), C(162), C(163)]);
export const BARREN = new Set([C(200), C(201), C(202), C(203)]);
export const WAFFENGESTELL = new Set([C(174), C(175), C(182), C(183)]);

// ---------- 6.5 Ensembles (Ecken), [dx, dy, Kachel] relativ zur Ecke links unten (1, H-2) ----------
export const ENSEMBLES = {
  vorrat: [[0, 0, B(209)], [1, 0, B(248)], [0, -1, C(105)]],
  ernte: [[0, 0, B(232)], [1, 0, B(240)], [0, -1, C(106)]],
  holz: [[0, 0, B(223)], [1, 0, C(104)]],
  fischer: [[0, 0, B(217)], [1, 0, C(122)], [0, -1, B(209)]],
  netz: [[0, 0, C(123)], [1, 0, C(104)], [0, -1, B(224)]],
  kraeuter: [[0, 0, C(87)], [1, 0, C(104)], [0, -1, C(86)]],
  bier: [[0, 0, B(209)], [1, 0, B(209)], [0, -1, B(224)]],
  bergbau: [[0, 0, B(224)], [1, 0, C(121)], [0, -1, C(120)]],
  krug: [[0, 0, B(200)], [1, 0, B(201)], [0, -1, C(84)]],
  basar: [[0, 0, C(108)], [1, 0, C(109)], [0, -1, C(110)]],
  gewuerz: [[0, 0, C(96)], [1, 0, C(97)], [0, -1, C(104)]],
  jagd: [[0, 0, C(147)], [1, 0, B(224)], [0, -1, C(122)]],
  bottich: [[0, 0, B(217)], [1, 0, B(218)], [0, -1, C(104)]],
  ware: [[0, 0, B(224)], [1, 0, B(225)], [0, -1, C(92)]],
  kontor: [[0, 0, C(200)], [1, 0, C(202)], [0, -1, C(93)]],
  spielzeug: [[0, 0, C(112)], [1, 0, C(116)], [0, -1, C(113)]]
};

// ---------- 6.6 Themen ----------
export const NAME_THEME = {
  'Jorins Elternhaus': 'familie', 'Hof Sonnenfeld': 'hof', 'Miras Haus': 'heilerin', 'Stallmeisterhaus': 'stall',
  'Krämerladen': 'kraemer', 'Fischmarkt und Vorräte': 'fisch', 'Kräuterhütte': 'kraeuter', 'Basarzelt': 'basar', 'Pelzhandel': 'pelz',
  'Vorratslager': 'lager', 'Sumpfkräuter': 'hexe', 'Handelskontor': 'kontor',
  'Schmiede': 'schmiede', 'Werft und Waffen': 'werft', 'Stabschnitzer': 'schnitzer', 'Große Schmiede': 'grossschmiede', 'Klingenzelt': 'klingen',
  'Eisschmiede': 'eisschmiede', 'Reusenmacher': 'reusen', 'Waffenhändler': 'waffen',
  'Haus der Ältesten': 'aelteste', 'Haus der Baumhüterin': 'baumhueterin', 'Zelt der Sippenmutter': 'sippenmutter',
  'Haus des Wachthauptmanns': 'wache', 'Halle des Steinrats': 'steinrat', 'Hütte der Moormutter': 'moormutter'
};
// Wohnhaus-Themen: A-Modul (Wand), Mitte (Gruppenart, Tischdeko), Extras, Bewohner-Spot, Untersuchen
// a: { wand: [oben, unten] | { w, oben, unten } } oder { truhe: true } oder { karte: true } oder { waffen: C(129) }
export const THEMES = {
  'auftrag:27': { a: { wand: [64, 72] }, mitte: 'lang', tisch: [C(44), C(37)], ens: ['vorrat'], herd: true, look: 'regal_brot' },
  'auftrag:4': { a: { wand: [68, 76] }, look: 'arznei' },
  'auftrag:9': { a: { boden: B(57) }, ens: ['gewuerz'], klein: [C(122)], look: 'reise' },
  'auftrag:3': { a: { wand: [69, 77] }, insel: 'zauber', look: 'zauber' },
  'auftrag:8': { a: { wand: [243, 251] }, ens: ['bergbau'] },
  'auftrag:1': { a: { wand: [50, 58] }, ens: ['spielzeug'], spielecke: true, look: 'spielzeug' },
  truhe: { a: { truhe: true }, look: 'schild' },
  hinweis: { a: { karte: true }, ens: ['gewuerz'], look: 'karte' },
  heilen: { a: { wand: [68, 76] }, tisch: [C(99), C(100)], vorRegal: true, look: 'kraeuter' },
  lehre: { a: { waffen: C(129) }, insel: 'lesecke', vorLesecke: true, look: 'waffen' },
  tausch: { a: { wand: [68, 76] }, tisch: [C(111), C(102), C(103)], look: 'labor' },
  koch: { a: { wand: [52, 60] }, mitte: 'lang', tisch: [C(33), C(36), C(44)], ens: ['vorrat', 'holz'], herd: true, look: 'herd' },
  familie: { doppel: true, schwert: C(128), mitte: 'lang', herd: true, look: 'jorinbett' },
  hof: { a: { wand: [64, 72] }, mitte: 'lang', ens: ['ernte', 'ernte'], teppich: 19, chest2: true, look: 'fass' },
  heilerin: { a: { wand: [68, 76] }, tisch: [C(99)], vielePflanzen: true, look: 'arznei' },
  stall: { ens: ['bottich', 'holz'], klein: [C(122), C(123)], teppich: 19, look: 'fass' }
};

// ---------- 6.7 Texte ----------
const V = (d, o = {}) => ({ default: d, ...o });
export const LOOKS = {
  kamin: V(['Das Feuer knistert. Du wärmst dir kurz die Hände.'], { nord: ['Im Rauch hängt Räucherfleisch. Ohne Räucherfleisch kein Winter.'], moor: ['Torf brennt lange und warm.'], berg: ['Die Glut ist so heiß, dass man darin Eisen biegen könnte.'] }),
  feuerstelle: V(['Ein Feuer mitten in der Halle. Rauch zieht durch das Dachloch hinaus in die Kälte.']),
  herd: V(['Im Topf blubbert ein Eintopf. Es riecht nach Kräutern.'], { moor: ['Im Topf blubbert etwas Grünes. Lieber nicht probieren.'] }),
  fass: V(['Ein Fass Apfelmost. Es riecht süß.'], { berg: ['Bergbier. So stark, dass Steine weinen.'], nord: ['Met. Er wärmt bis in die Zehen.'], meer: ['Salzheringe, fest eingelegt.'],
    sand: ['Wasser. Hier kostbarer als Gold.'], zelt: ['Wasser. Hier kostbarer als Gold.'], moor: ['Torfschnaps. Riecht nach Rauch und Moor.'], wald: ['Holunderwein, leicht und süß.'], kreuz: ['Wein aus allen Ecken des Kontinents.'] }),
  regal: V(['Ordentlich gestapeltes Geschirr und ein Glas Honig.'], { wald: ['Gläser mit Beeren, Pilzen und Harz, sauber beschriftet.'], sand: ['Gewürze: Pfeffer, Zimt und Wüstensalz.'],
    zelt: ['Gewürze: Pfeffer, Zimt und Wüstensalz.'], meer: ['Muscheln, Glasperlen und ein Buddelschiff.'], berg: ['Erzbrocken, jeder mit Fundort beschriftet.'],
    nord: ['Räucherfleisch, Talglichter und Wollsocken.'], moor: ['Eingelegte Kröten? Nein, zum Glück nur Gurken.'], kreuz: ['Waren aus allen Ländern, jede mit Preisschild.'] }),
  regal_brot: V(['Frisches Brot, Honigkuchen und ein Glas Königshonig.', 'Leider ist das Glas leer.']),
  buecher: V(['Ein Bauernkalender und ein Buch über Bienen.'], { meer: ['Seekarten und ein Buch über Knoten.'], wald: ['Ein Herbarium mit gepressten Blüten.'],
    berg: ['„Die Stollen der Alten“, voller Zeichnungen von Gängen.'], sand: ['Sternkarten, mit Goldtinte gezeichnet.'], zelt: ['Sternkarten, mit Goldtinte gezeichnet.'],
    nord: ['Ein Buch über Frostdrachen. Einige Seiten sind angesengt.'], moor: ['Ein klammes Buch über Moorkräuter.'], kreuz: ['Reiseberichte aus allen sechs Völkern.'] }),
  chronik: V(['Die Chronik der sechs Völker.', 'Eine Seite ist mit einem Band markiert: Die Siegel.']),
  weinregal: V(['Staubige Flaschen. Die Wirtsleute hüten sie wie einen Schatz.']),
  klavier: V(['Ein paar Tasten klemmen. Trotzdem klingt es schön.']),
  bett: V(['Frisch bezogen. Es duftet nach Lavendel.']),
  schrank: V(['Sonntagskleider, ein Wintermantel und ganz unten Kinderschuhe.']),
  uhr: V(['Tick, tack. Die Uhr geht ein paar Minuten nach.']),
  arznei: V(['Fläschchen mit Kräutersud, sauber beschriftet.']),
  kraeuter: V(['Getrocknete Kräuter: Kamille, Salbei und etwas, das du nicht kennst.']),
  amboss: V(['Der Amboss ist noch warm.', 'Daneben liegt ein halb geschmiedetes Hufeisen.']),
  esse_eis: V(['Eine blaue Flamme. Der Schmied schwört, sie brenne kälter als Eis.']),
  waffen: V(['Gut geölte Klingen. Besser nicht anfassen.']),
  ruestung: V(['Verbeult, aber blank geputzt. Sie hat schon viele Kämpfe gesehen.']),
  kristall: V(['In der Kugel wirbelt Nebel. Für einen Moment siehst du einen dunklen Turm.']),
  becken: V(['Klares Wasser. Ein paar Blätter treiben darauf.']),
  spielzeug: V(['Ein abgeliebter Stoffbär mit nur einem Knopfauge.']),
  katze: V(['Die Katze döst am Feuer und schnurrt.']),
  reise: V(['Gepackt für eine lange Reise.']),
  zauber: V(['Zaubersprüche für Anfänger. Seite 1: Nicht im Haus üben.']),
  schild: V(['Viele Kerben. Der Schild hat einiges abgehalten.']),
  labor: V(['Ein Labor im Wohnzimmer. Es riecht nach Schwefel.']),
  jorinbett: V(['Dein Bett. Unter dem Kissen liegt noch das Holzschwert,', 'das du als Kind geschnitzt hast.'])
};
export const AUSHANG = {
  gruen: ['Gesucht: Wer bringt Königshonig aus der Bienenhöhle?', 'Belohnung bei der Bäckerin.'],
  meer: ['Mannschaft für die Seeschwalbe gesucht.', 'Wer seefest ist, meldet sich am Hafen.'],
  wald: ['Bitte keine Feuer im Wald.', 'Die Bäume danken es euch.'],
  berg: ['Die Alte Zwergenmine ist gesperrt.', 'Wer den Steinriesen gesehen hat, bitte beim Rat melden.'],
  sand: ['Karawane nach Kreuzweg sucht Begleitschutz.', 'Abreise, wenn der Sand ruht.'],
  nord: ['Wachdienst an der Palisade: Freiwillige gesucht.', 'Warme Suppe inklusive.'],
  moor: ['Boote nur bei Tag benutzen.', 'Nachts tanzen Irrlichter.'],
  kreuz: ['Gesucht: Begleitschutz bis Felsenhall.', 'Zu verkaufen: ein gutmütiges Pferd. Fragt den Stallmeister.']
};
AUSHANG.zelt = AUSHANG.sand;
// Blick von der Galerie nach unten: Genannte Figuren muessen unten stehen, nicht oben neben dem Spieler (check_innen.mjs G8).
// Lindenfeld: Haendlerin Ilka steht oben, darum der Reisende am Tisch; Felsenhall: Bergmann Thrak steht oben, unten nur Wirt Gorm.
export const BRUESTUNG = {
  gruen: ['Unten klappern Krüge, im Kamin knackt das Holz.', 'Hilde lacht über einen Witz des Reisenden.'],
  wald: ['Zwischen Blumen und Laternen summt jemand ein Lied.', 'Am Kamin döst eine Katze.'],
  berg: ['Unten füllt Gorm schwere Krüge mit Bier.', 'Die Feuerschalen tauchen alles in rotes Licht.'],
  nord: ['Von oben siehst du das Feuer in der Mitte der Halle.', 'Rauch zieht durch das Dachloch hinaus in die Kälte.'],
  kreuz: ['Unten spielt der Barde, an den Tischen wird gefeilscht.', 'Hier oben ist es ruhiger.']
};
// Titel der Untersuchen-Ereignisse (Name im Editor: "Untersuchen: <Titel>")
export const LOOK_TITEL = {
  kamin: 'Kamin', feuerstelle: 'Feuerstelle', herd: 'Herd', fass: 'Fass', regal: 'Regal', regal_brot: 'Brotregal', buecher: 'Bücher', chronik: 'Chronik',
  weinregal: 'Weinregal', klavier: 'Klavier', bett: 'Bett', schrank: 'Schrank', uhr: 'Uhr', arznei: 'Arzneiregal', kraeuter: 'Kräuter', amboss: 'Amboss',
  esse_eis: 'Esse', waffen: 'Waffen', ruestung: 'Rüstung', kristall: 'Kristallkugel', becken: 'Wasserbecken', spielzeug: 'Spielzeug', katze: 'Katze',
  reise: 'Gepäck', zauber: 'Zauberbuch', schild: 'Schild', labor: 'Labor', jorinbett: 'Jorins Bett', karte: 'Weltkarte', aushang: 'Aushang', bruestung: 'Brüstung'
};
// Inhalt der Galerie-Truhen (chestUp) je Ort; Moewenkap (Buehne) und Moorwinkel bekommen keine
export const GALERIE_TRUHE = {
  Lindenfeld: { item: 1, n: 2, label: '2 Heiltränke' }, Kreuzweg: { item: 3, n: 2, label: '2 Manatränke' },
  Sylvenheim: { item: 2, n: 1, label: 'Großer Heiltrank' }, Felsenhall: { item: 8, n: 2, label: '2 Feuerbomben' },
  'Oase Sahir': { item: 2, n: 2, label: '2 Große Heiltränke' }, Frostwacht: { item: 5, n: 1, label: 'Phönixfeder' }
};

// ---------- Geschirr: Gedecke ueber A2-Tafeln (Top Ebene 2, Bottom Ebene 3) ----------
export const GEDECK_TOP = [C(41), C(49), C(1)], GEDECK_BOTTOM = [C(40), C(48), C(0)];
export const MITTELSTUECK = [C(35), C(33), C(44)];
// Gelaender und Treppen (Abschnitt 5)
export const RAIL = {
  holz: { L: C(224), M: C(225), R: C(226), postL: [C(232), C(240), C(248)], postR: [C(233), C(241), C(249)] },
  stein: { L: C(228), M: C(229), R: C(230), postL: [C(234), C(242), C(250)], postR: [C(235), C(243), C(251)] }
};
export const TREPPE = { holz: [64, 65, 66], stein: [68, 69, 70], grau: [72, 73, 74], rot: [80, 81, 82], blau: [84, 85, 86] };
// Sitzkacheln (Figur darf darauf stehen), begehbar
export const SITZ = new Set([B(104), B(105), B(184), B(185)]);
