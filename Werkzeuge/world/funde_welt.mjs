// Fundstuecke (Update v0.2): Gedenksteine fuer die Texte, die bisher keinen Platz fanden.
// content.mjs stellt je Strasse einen Stein neben die Strassenmitte. Liegt die Mitte zu nah an einer Teilkartengrenze,
// faellt der Stein weg; so kamen zwei der zehn Texte (Moorleute, Frostwacht) nie vor.
// Hier: weitere Stellen auf denselben Strassen (bei einem Drittel, zwei Dritteln, einem Viertel, drei Vierteln),
// mindestens 60 Felder von jedem anderen Gedenkstein entfernt. Nennt ein Text einen Ort oder ein Volk, kommt der Stein
// an die freie Stelle, die diesem Ort am naechsten liegt (Moorleute bei Moorwinkel, Frostwacht bei Frostwacht).
// Diese Steine kommen als letzte Ereignisse auf ihre Teilkarte (_spaet, siehe gen_world.mjs), damit alte Spielstaende passen.
import { C } from './lib.mjs';
import * as E from './events.mjs';
import { MW } from './worldgen.mjs';

const ORT_ZU_TEXT = [[/Moorleute|Moorwinkel/, 'Moorwinkel'], [/Frostwacht/, 'Frostwacht'], [/Waldvolk|Sylvenheim/, 'Sylvenheim'],
  [/Bergvolk|Felsenhall/, 'Felsenhall'], [/Wüste|Oase/, 'Oase Sahir'], [/Möwenkap|Seeleute/, 'Möwenkap'], [/Kreuzweg/, 'Kreuzweg'], [/Lindenfeld/, 'Lindenfeld']];

export function weitereGedenksteine({ ctx, w, reach, okBorder, LORE, lore }) {
  const steine = w.events.filter(e => e.name === 'Gedenkstein').map(e => [e.x, e.y]);
  const belegt = new Set(w.events.map(e => e.y * MW + e.x));
  // alle moeglichen Stellen in der bisherigen Reihenfolge
  const stellen = [];
  for (const f of [1 / 3, 2 / 3, 1 / 4, 3 / 4]) for (const p of ctx.paths.filter(p => !p.spur)) {
    const c = p.cells[Math.floor(p.cells.length * f)]; if (c === undefined) continue;
    const cx = c % MW, cy = Math.floor(c / MW);
    for (const [a, b] of [[3, 0], [-3, 0], [0, 3], [0, -3], [4, 1], [-4, 1]]) {
      const x = cx + a, y = cy + b, i = y * MW + x;
      if (reach[i] && !ctx.ROAD[i] && !ctx.TOWN[i] && !w.L[2][i] && !w.L[3][i] && !belegt.has(i) && okBorder(x, y)) { stellen.push([x, y]); break; }
    }
  }
  for (; lore < LORE.length; lore++) {
    const frei = stellen.filter(([x, y]) => !steine.some(([sx, sy]) => Math.hypot(sx - x, sy - y) < 60));
    if (!frei.length) break;
    const text = LORE[lore].join(' ');
    const ortName = (ORT_ZU_TEXT.find(([re]) => re.test(text)) || [])[1];
    const ort = ortName && ctx.towns.find(t => t.name === ortName);
    const pos = ort ? frei.reduce((b, s) => Math.hypot(s[0] - ort.mx, s[1] - ort.my) < Math.hypot(b[0] - ort.mx, b[1] - ort.my) ? s : b) : frei[0];
    const [x, y] = pos;
    w.L[2][y * MW + x] = C(48 + 8);   // Gedenkstein (Sockel mit Tafel), wie in content.mjs
    const ev = E.sign(0, 0, ['\\C[6]Ein alter Gedenkstein:\\C[0]', ...LORE[lore]], 'Gedenkstein');
    ev.pages[0].priorityType = 1; ev.x = x; ev.y = y; ev._spaet = true;
    w.events.push(ev); steine.push(pos); belegt.add(y * MW + x);
    console.log(`  Gedenkstein ergänzt bei ${x},${y}${ort ? ` (nahe ${ort.name}, ${Math.round(Math.hypot(x - ort.mx, y - ort.my))} Felder)` : ''}: ${LORE[lore][0]}`);
  }
  return lore;
}
