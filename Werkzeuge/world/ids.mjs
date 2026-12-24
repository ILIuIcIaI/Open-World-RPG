// Feste Nummern fuer Datenbank-Eintraege (werden in db.mjs angelegt und in den Plaenen benutzt).
export const ACT = { jorin: 1, selva: 2, brakka: 3, mira: 4, fenn: 5 };
export const SW = { auftrag: 1, bienenBoss: 2, wurzelBoss: 3, mineBoss: 4, grabBoss: 5, tempelBoss: 6, grotteBoss: 7, inselBoss: 8, turmOffen: 9, endBoss: 10,
  selva: 11, brakka: 12, mira: 13, fenn: 14, boot: 15, intro: 16,
  epilog: 17, epilogFertig: 18, ueberfall: 19, bertaHonig: 20, bertaWahrheit: 21, bertaKlinge: 22, traum: 23, dorfmorgen: 24, klinge: 25, buchLinde: 26,   // Story (v0.2 Punkt 5)
  klangPause: 30 };   // klangPause: WeltKlang ruht (Zwischensequenzen); zugleich der Szenenschalter (Plugin WeltSzene)
export const VAR = { siegel: 1, geheimnisse: 2, diebesgut: 3, ziel: 4, tipp: 5, wendepunkt: 6, nachtSelva: 7, nachtBrakka: 8, nachtMira: 9, nachtFenn: 10, spieltitel: 11 };   // ziel/tipp: Texte
// Allgemeine Ereignisse (CommonEvents)
export const CE = { weltkarte: 1, wendepunkt: 2, ziel: 3, turmtor: 4, nacht: 5, klinge: 6, stehlen: 30 };
export const IT = { heiltrank: 1, grHeiltrank: 2, manatrank: 3, gegengift: 4, phoenix: 5, elixier: 6, rauchkugel: 7, feuerbombe: 8, wanderbrot: 9,
  siegelWald: 21, siegelBerg: 22, siegelSand: 23, siegelMoor: 24, siegelFrost: 25, siegelMeer: 26, honig: 27, weltkarte: 28, bootSchein: 29, minenSchluessel: 30, sternenbuch: 31 };
export const WP = { holzschwert: 1, eisenschwert: 2, stahlschwert: 3, runenschwert: 4, eichenstab: 5, kristallstab: 6, sternenstab: 7,
  lederfaust: 8, eisenfaust: 9, drachenfaust: 10, dolch: 11, krummdolch: 12, schattendolch: 13, heilerstab: 14, muschelstab: 15, lichtstab: 16, morgenklinge: 17 };
export const AR = { holzschild: 1, eisenschild: 2, spiegelschild: 3, lederkappe: 4, eisenhelm: 5, zauberhut: 6, stoffkleid: 7, lederruestung: 8,
  kettenhemd: 9, magierrobe: 10, plattenpanzer: 11, gluecksring: 12, lebensamulett: 13, windstiefel: 14, frostmantel: 15, sonnenamulett: 16 };
// Gegnergruppen (Troops)
export const TR = { bienenBoss: 60, wurzelBoss: 61, mineBoss: 62, grabBoss: 63, tempelBoss: 64, grotteBoss: 65, inselBoss: 66, endBoss: 67, ueberfall: 68 };
// Gegner (Enemies) und Karten, die die Geschichte braucht
export const EN = { schattenfetzen: 48 };
export const MAP = { traum: 310 };
