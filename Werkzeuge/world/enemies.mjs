// Sichtbare Gegner (statt Zufallsbegegnungen). Heute: Beruehrung startet den Rundenkampf.
// Fuer das spaetere Action-Kampfsystem traegt jedes Gegner-Event die Notiz <AK Nest: gegnerId, anzahl, radius>.
import fs from 'fs';
import * as E from './events.mjs';
import { rng, PROJ } from './lib.mjs';

const TRP = JSON.parse(fs.readFileSync(new URL('./troops.json', import.meta.url), 'utf8'));
const TROOPS = JSON.parse(fs.readFileSync(new URL('../../Projekt/data/Troops.json', import.meta.url), 'utf8'));
const ENEMIES = JSON.parse(fs.readFileSync(new URL('../../Projekt/data/Enemies.json', import.meta.url), 'utf8'));
// Lebenspunkte einer Gegnergruppe (Summe der Mitglieder), fuer die gleichmaessige Verteilung in Dungeons (content.mjs)
export const troopHp = id => TROOPS[id].members.reduce((s, m) => s + ENEMIES[m.enemyId].params[0], 0);
// Gegner-Nr. -> Figur auf der Karte
const M = i => ({ name: 'Monster', index: i });
const SPRITE = { 1: M(1), 2: M(1), 3: M(0), 4: M(0), 5: M(1), 6: M(1), 7: M(0), 8: M(2), 9: M(3), 10: M(6), 11: M(5), 12: M(3), 13: M(6),
  14: M(3), 15: M(3), 16: M(6), 17: M(2), 18: M(2), 19: M(2), 20: M(4), 21: M(4), 22: M(3), 23: M(6), 24: M(4), 25: M(6),
  26: M(7), 27: M(6), 28: M(7), 29: M(7), 30: M(6), 31: M(1), 32: M(5), 33: M(5), 34: M(2) };

// Bewegung: in der Naehe (6 Felder) auf die Figur zu, sonst umherwandern. Geschwindigkeit 3 < Spieler 4: Weglaufen klappt.
const CHASE = 'var dx = Math.abs(this.deltaXFrom($gamePlayer.x)), dy = Math.abs(this.deltaYFrom($gamePlayer.y)); if (dx + dy < 6 && !$gamePlayer.isInVehicle()) this.moveTowardPlayer(); else this.moveRandom();';

export function enemyEvent(troopId, { speed = 3 } = {}) {
  const t = TROOPS[troopId];
  const lead = t.members[0].enemyId;
  const img = SPRITE[lead] || M(1);
  const radius = 6;
  const e = E.ev(0, 0, 'Gegner', [E.page({
    image: { ...img, dir: 2 }, trigger: 2, priority: 1, speed, freq: 4, stepAnime: false,
    moveList: [{ code: 45, parameters: [CHASE] }],
    list: [E.battle(troopId, true, false), E.erase()]
  })], `<AK Nest: ${lead}, ${t.members.length}, ${radius}>`);
  return e;
}

export function troopsFor(key) { return TRP[key] || []; }

// Auf freie Felder streuen: cells = [{x,y,key}], Mindestabstand
export function scatter(cells, { minDist = 16, max = 9999, seed = 1 } = {}) {
  const r = rng(seed); const out = [];
  const arr = cells.slice(); for (let i = arr.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [arr[i], arr[j]] = [arr[j], arr[i]]; }
  const grid = new Map(), cs = minDist;
  for (const c of arr) {
    if (out.length >= max) break;
    const gx = Math.floor(c.x / cs), gy = Math.floor(c.y / cs); let ok = true;
    for (let a = -1; a <= 1 && ok; a++) for (let b = -1; b <= 1 && ok; b++) for (const o of grid.get((gx + a) + ',' + (gy + b)) || []) if (Math.hypot(o.x - c.x, o.y - c.y) < minDist) { ok = false; break; }
    if (!ok) continue;
    out.push(c); const k = gx + ',' + gy; if (!grid.has(k)) grid.set(k, []); grid.get(k).push(c);
  }
  return out;
}
