// Ereignisse der gemuetlichen Innenraeume (Update v0.2 Punkt 4, plan-schiedsrichter-innen.md Abschnitt 8).
// finishRooms laeuft in towns.mjs apply() direkt nach script.build: Die Ereignisse der Ortsskripte behalten ihre IDs,
// neue Ereignisse kommen hinten dazu, in fester Reihenfolge: Galerie-Truhe, Bruestung, Untersuchen, Deko, Tier.
import * as E from './events.mjs';
import { dungeonHint, mitArtikel } from './house_content.mjs';

const DEKO_TITEL = { kaminfeuer: 'Kaminfeuer', glut: 'Glut', eisfeuer: 'Blaue Flamme', grossfeuer: 'Feuer', leuchter: 'Leuchter', wandlampe: 'Wandlampe',
  wandfackel: 'Fackel', standlaterne: 'Laterne', kerzenstaender: 'Kerzen', feuerschale: 'Feuerschale' };
const K = (x, y) => x + ',' + y;

export function finishRooms(P) {
  let fehler = 0;
  const err = (H, msg) => { console.log(`  FEHLER Innenraum ${P.t.name}: ${H.name}: ${msg}`); fehler++; };
  for (const H of P.rooms || []) {
    const { room, map } = H;
    const add = e => P.addMapEvent(map, e);
    const before = map.events.filter(Boolean).length;
    // Figuren der Ortsskripte stehen auf ihren Spots (Truhen auf chest/chest2)
    const spotCells = new Set(Object.values(room.spots).map(s => K(s.x, s.y)));
    for (const e of map.events) if (e && e.name !== 'Ausgang' && e.pages.some(p => p.image.characterName) && !spotCells.has(K(e.x, e.y))) err(H, `${e.name} steht nicht auf einem Spot (${e.x},${e.y})`);
    // 1. Galerie-Truhe
    if (room.chestUp) add(E.chest(room.chestUp.x, room.chestUp.y, { item: room.chestUp.item, n: room.chestUp.n }, room.chestUp.label));
    // 2. Bruestung: Kamera 4 Felder hinunter, Text oben, zurueck, warten (204 wartet in MV nicht), Kamera zentrieren
    if (room.bruestung) {
      const b = room.bruestung;
      add(E.ev(b.x, b.y, 'Untersuchen: Brüstung', E.page({ priority: 1, trigger: 0, dirFix: true, walkAnime: false, list: [
        { code: 204, params: [2, 4, 4] }, ...E.text(b.lines, null, 0), { code: 204, params: [8, 4, 4] }, E.wait(64),
        E.script('$gameMap._scrollRest = 0; $gamePlayer.center($gamePlayer.x, $gamePlayer.y);')] })));
    }
    // 3. Untersuchen (nur Text, sortiert nach y, x)
    for (const l of room.looks.slice().sort((a, b) => a.y - b.y || a.x - b.x)) {
      let lines = l.lines;
      if (lines && lines[0] === '@karte') {
        const d = dungeonHint(P, l.y + l.x);
        lines = d ? ['Eine Karte der Gegend. Jemand hat mit Rötel einen Ort markiert:', `${mitArtikel(d.name)} liegt im ${d.dir}, ${d.far} von hier.`]
          : ['Eine Karte der Gegend.', 'Abseits der Wege stehen alte Gedenksteine. Lies sie!'];
      }
      add(E.ev(l.x, l.y, 'Untersuchen: ' + l.titel, E.page({ priority: 1, trigger: 0, image: l.image || null, stepAnime: !!l.anim, walkAnime: false, dirFix: true, list: E.text(lines) })));
    }
    // 4. Deko (Licht, Feuer): ohne Befehle
    for (const d of room.deko) add(E.ev(d.x, d.y, 'Deko: ' + (DEKO_TITEL[d.name] || d.name), E.page({ image: d.image, priority: 1, trigger: 0, stepAnime: !!d.anim, dirFix: true, walkAnime: false, list: [] })));
    // 5. Tier (Katze am Feuer)
    if (room.tier) add(E.ev(room.tier.x, room.tier.y, 'Tier', E.page({ image: { name: 'Nature', index: 1, dir: room.tier.dir || 2 }, priority: 1, trigger: 0, dirFix: true,
      list: [E.se('Cat', 70), ...E.text(['Die Katze döst am Feuer und schnurrt.'])] })));
    // Pruefungen: keine zwei Ereignisse auf einem Feld, nichts auf dem Tuergang, alte Ereignisse vorne
    const seen = new Map();
    for (const e of map.events) if (e) { const k = K(e.x, e.y); if (seen.has(k)) err(H, `zwei Ereignisse auf ${k}: ${seen.get(k)} und ${e.name}`); seen.set(k, e.name); }
    const dx = room.entry.x;
    for (const e of map.events) if (e && e.name !== 'Ausgang' && e.x === dx && (e.y === room.entry.y || e.y === room.entry.y - 1)) err(H, `Ereignis ${e.name} im Türgang`);
    if (map.events.filter(Boolean).slice(0, before).some((e, i) => e.id !== i + 1)) err(H, 'Ereignis-IDs verschoben');
  }
  if (fehler) process.exitCode = 1;
  return fehler;
}
