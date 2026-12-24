// Start fuer Werkzeuge und Tests (Update v0.2, Geschichte): Ein neues Spiel beginnt im Traum (Startkarte mit <Prolog>, Karte 310).
// Der Weltstart vor Jorins Elternhaus steht in der Notiz dieser Karte als <Weltstart:karte,x,y>.
//   weltStart(D?)   -> { mapId, x, y, prolog }   D: (datei) => JSON, sonst Projekt/data neben diesem Ordner.
//                      Liegt der Systemstart auf einer Weltkarte (1-25), ist er selbst der Weltstart (Stand vor v0.2).
//                      Sonst kommt er aus der Notiz der Startkarte; fehlt sie, ist das ein Fehler.
//   ohneProlog(ws?) -> JavaScript fuer das Spiel nach DataManager.setupNewGame(): Einleitung, Traum und Dorfmorgen als gesehen
//                      (SW 16, 23, 24) und Ortswechsel direkt zum Weltstart. Der Schattenueberfall nach Berta kommt weiterhin.
const fs = require('fs'), path = require('path');
const DATA = path.resolve(__dirname, '../../Projekt/data');
const GESEHEN = [16, 23, 24];   // SW.intro, SW.traum, SW.dorfmorgen (ids.mjs)

function weltStart(D) {
  D = D || (f => JSON.parse(fs.readFileSync(path.join(DATA, f), 'utf8')));
  const sys = D('System.json');
  if (sys.startMapId <= 25) return { mapId: sys.startMapId, x: sys.startX, y: sys.startY, prolog: false };
  const m = D(`Map${String(sys.startMapId).padStart(3, '0')}.json`);
  const w = (m.note || '').match(/<Weltstart:(\d+),(\d+),(\d+)>/);
  if (!w) throw new Error(`teststart: Startkarte ${sys.startMapId} hat keine Notiz <Weltstart:karte,x,y>`);
  return { mapId: +w[1], x: +w[2], y: +w[3], prolog: true };
}
const ohneProlog = (ws = weltStart()) => GESEHEN.map(n => `$gameSwitches.setValue(${n}, true);`).join(' ') + ` $gamePlayer.reserveTransfer(${ws.mapId}, ${ws.x}, ${ws.y}, 2, 0);`;

module.exports = { weltStart, ohneProlog };
