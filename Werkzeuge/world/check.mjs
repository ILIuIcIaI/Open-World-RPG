// Pruefungen nach Map-Guide 14.2: leere Nummern, Uebergaenge (Ziel gueltig, begehbar, nicht auf Uebergangs-Event), Datenbank-Verweise.
import fs from 'fs';
import path from 'path';
import { PROJ } from './lib.mjs';
import { makePass } from './reach.mjs';

const D = f => JSON.parse(fs.readFileSync(path.join(PROJ, 'data', f), 'utf8'));
const infos = D('MapInfos.json'), ts = D('Tilesets.json');
const items = D('Items.json'), weapons = D('Weapons.json'), armors = D('Armors.json'), troops = D('Troops.json'), actors = D('Actors.json');
const maps = {};
for (const m of infos) if (m) maps[m.id] = D(`Map${String(m.id).padStart(3, '0')}.json`);
const problems = [];
const skip = new Set([0, 401, 405, 408, 505, 655]);
const isPassableAt = (m, x, y) => {
  const W = m.width, H = m.height, f = ts[m.tilesetId].flags;
  const get = (xx, yy, z) => m.data[(z * H + yy) * W + xx];
  const pass = makePass(get, f, W, H);
  return [2, 4, 6, 8].some(d => pass(x, y, d)) || [2, 4, 6, 8].some(d => { const nx = x + (d === 6 ? 1 : d === 4 ? -1 : 0), ny = y + (d === 2 ? 1 : d === 8 ? -1 : 0); return nx >= 0 && ny >= 0 && nx < W && ny < H && pass(nx, ny, 10 - d); });
};
let transfers = 0, cmds = 0;
for (const [id, m] of Object.entries(maps)) {
  for (const e of m.events) if (e) e.pages.forEach((p, pi) => p.list.forEach((c, i) => {
    cmds++;
    const where = `Karte ${id} "${infos[id].name}" Event ${e.id} "${e.name}" Seite ${pi + 1}`;
    if (!skip.has(c.code) && JSON.stringify(c.parameters).includes('null') && c.code !== 403) problems.push(`null im Befehl ${c.code}: ${where}`);
    if (c.code === 201 && c.parameters[0] === 0) {
      transfers++;
      const [, mid, x, y] = c.parameters, t = maps[mid];
      if (!t) { problems.push(`Ziel-Karte ${mid} fehlt: ${where}`); return; }
      if (x < 0 || y < 0 || x >= t.width || y >= t.height) { problems.push(`Ziel außerhalb ${mid} ${x},${y}: ${where}`); return; }
      if (!isPassableAt(t, x, y)) problems.push(`Ziel nicht begehbar ${mid} ${x},${y}: ${where}`);
      const hit = t.events.find(o => o && o.x === x && o.y === y && o.pages.some(pg => pg.list.some(cc => cc.code === 201)));
      if (hit) problems.push(`Ankunft auf Übergang (${hit.name}) ${mid} ${x},${y}: ${where}`);
    }
    if (c.code === 126 && !items[c.parameters[0]]?.name) problems.push(`Gegenstand ${c.parameters[0]} fehlt: ${where}`);
    if (c.code === 127 && !weapons[c.parameters[0]]?.name) problems.push(`Waffe ${c.parameters[0]} fehlt: ${where}`);
    if (c.code === 128 && !armors[c.parameters[0]]?.name) problems.push(`Rüstung ${c.parameters[0]} fehlt: ${where}`);
    if (c.code === 301 && c.parameters[0] === 0 && !troops[c.parameters[1]]?.members?.length) problems.push(`Gruppe ${c.parameters[1]} fehlt: ${where}`);
    if (c.code === 129 && !actors[c.parameters[0]]) problems.push(`Figur ${c.parameters[0]} fehlt: ${where}`);
    if ((c.code === 302 || c.code === 605)) { const [t2, gid] = c.parameters; const db = [items, weapons, armors][t2]; if (!db[gid]?.name) problems.push(`Ladenware ${t2}/${gid} fehlt: ${where}`); }
  }));
  for (const t of m.encounterList || []) if (!troops[t.troopId]?.members?.length) problems.push(`Begegnung mit fehlender Gruppe ${t.troopId} auf Karte ${id}`);
}
console.log(`Karten: ${Object.keys(maps).length}, Befehle: ${cmds}, Übergänge: ${transfers}`);
console.log(problems.length ? `PROBLEME (${problems.length}):\n  ` + problems.slice(0, 40).join('\n  ') : 'Keine Probleme gefunden.');
