// Kleine Entdeckungsorte in der Wildnis (vor dem Formen der Autotiles aufrufen).
import { A, B, C, rng } from './lib.mjs';
import * as E from './events.mjs';
import { BI } from './drafts.mjs';
import { MW, MH, R, K } from './worldgen.mjs';

const TIPS = [
  ['Ich reise seit Wochen umher.', 'Abseits der Straßen findet man die besten Truhen.'],
  ['Hast du die Gedenksteine an den Straßen gelesen?', 'Sie erzählen von den sechs Völkern.'],
  ['Wenn du eine Treppe in einer Felswand siehst:', 'Hinauf! Oben gibt es oft etwas zu holen.'],
  ['Die Weltkarte zeigt dir, wo du bist.', 'Sie liegt bei den Gegenständen.'],
  ['Mit einem Schiff aus Möwenkap', 'erreichst du die Inseln draußen im Meer.'],
  ['Im Schattenland im Nordosten', 'sind die Ungeheuer am stärksten.', 'Geh erst hin, wenn du stark genug bist.'],
  ['Gasthäuser heilen dich für ein paar Münzen.', 'Und die Heilkristalle in Höhlen kosten gar nichts.'],
  ['Jedes Volk hütet ein Siegel.', 'Die Reihenfolge ist egal. Geh, wohin du willst.']
];
// Fundstücke: Die Frau unter den Reisenden (People2 7) heißt im Text „Reisende“; der Ereignisname bleibt „Reisender“ (walkthrough.cjs sucht ihn)
const reisend = (img, t) => { const ev = E.npc(0, 0, 'Reisender', img, t, { dir: 2 }); if (img.name === 'People2' && img.index === 7) for (const c of ev.pages[0].list) if (c.code === 401 && c.parameters[0] === '\\C[6]Reisender:\\C[0]') c.parameters[0] = '\\C[6]Reisende:\\C[0]'; return ev; };
const TRAVELERS = [{ name: 'People1', index: 4 }, { name: 'People2', index: 1 }, { name: 'People4', index: 0 }, { name: 'People3', index: 6 }, { name: 'People2', index: 7 }];

export function placePOIs(ctx) {
  const { w, BIO, L, ROAD, TOWN, OCC, WALLK } = ctx;
  const r = rng(8080);
  const idx = (x, y) => y * MW + x;
  const okBorder = (x, y) => { const a = (x - R) % K, b = (y - R) % K; return a >= 15 && a <= K - 16 && b >= 15 && b <= K - 16; };
  const water = i => [BI.SEA, BI.SHALLOW, BI.LAKE, BI.RIVER].includes(BIO[i]);
  const free = (x0, y0, wd, ht, m = 1) => {
    const lv = L[idx(x0, y0)];
    for (let y = y0 - m; y < y0 + ht + m; y++) for (let x = x0 - m; x < x0 + wd + m; x++) {
      const i = idx(x, y); if (x < R || y < R || x >= MW - R || y >= MH - R) return false;
      if (water(i) || ROAD[i] || TOWN[i] || WALLK[i] || L[i] !== lv || (w.L[0][i] >= 4352 && w.L[0][i] < 5888)) return false;
    }
    return true;
  };
  const clear = (x0, y0, wd, ht) => { for (let y = y0 - 1; y < y0 + ht + 1; y++) for (let x = x0 - 1; x < x0 + wd + 1; x++) { const i = idx(x, y); w.L[2][i] = 0; w.L[3][i] = 0; OCC[i] = 0; } };
  const put = (x, y, id, block = true) => { const i = idx(x, y); w.L[2][i] = id; if (block) OCC[i] = 1; else OCC[i] = 3; };
  const g1 = (x, y, kind) => { w.L[1][idx(x, y)] = A(kind); };
  const pick = a => a[Math.floor(r() * a.length)];
  const count = {};
  const STAMPS = {
    ruine: { w: 8, h: 6, biomes: [BI.MEADOW, BI.STEPPE, BI.FOREST, BI.HILLS], make(x, y) {
      put(x + 1, y, C(0), false); put(x + 1, y + 1, C(8)); put(x + 6, y, C(2), false); put(x + 6, y + 1, C(10));
      put(x + 1, y + 4, C(pick([16, 17]))); put(x + 4, y + 1, C(pick([18, 19]))); put(x + 6, y + 4, C(16)); put(x + 3, y + 5, C(17));
      for (let k = 0; k < 10; k++) g1(x + Math.floor(r() * 8), y + Math.floor(r() * 6), 23);
    } },
    lager: { w: 6, h: 5, biomes: [BI.MEADOW, BI.STEPPE, BI.FOREST, BI.BEACH], make(x, y) {
      [[208, 209, 210], [216, 217, 218], [224, 225, 226]].forEach((row, j) => row.forEach((t, i) => put(x + i, y + j, B(t), !(j === 2 && i === 1))));
      put(x + 4, y + 3, B(83)); put(x + 5, y + 2, B(100)); put(x + 4, y + 1, B(77));
      if (r() < 0.7) { const t = TIPS[Math.floor(r() * TIPS.length)]; const ev = reisend(pick(TRAVELERS), t); ev.x = x + 3; ev.y = y + 4; w.events.push(ev); OCC[idx(x + 3, y + 4)] = 1;
        (ctx.klangQuellen ||= []).push({ art: 'lagerfeuer', x: x + 4, y: y + 3 }); }   // nur Lager mit Reisendem knistern (klang.mjs)
    } },
    teich: { w: 7, h: 5, biomes: [BI.MEADOW, BI.FOREST, BI.SWAMP], make(x, y) {
      for (let yy = 0; yy < 5; yy++) for (let xx = 0; xx < 7; xx++) { const ex = (xx - 3) / 3.4, ey = (yy - 2) / 2.4; if (ex * ex + ey * ey <= 1) { const i = idx(x + xx, y + yy); w.L[0][i] = A(0); w.L[1][i] = 0; OCC[i] = 1; BIO[i] = BI.LAKE; } }
      put(x + 3, y + 2, B(pick([189, 190, 191]))); put(x, y + 2, B(187)); put(x + 6, y + 1, B(187));
    } },
    steinkreis: { w: 7, h: 7, biomes: [BI.MEADOW, BI.STEPPE, BI.HILLS, BI.SNOW, BI.TAIGA], make(x, y) {
      const snow = [BI.SNOW, BI.TAIGA].includes(BIO[idx(x + 3, y + 3)]);
      for (let k = 0; k < 8; k++) { if (k === 2) continue; const a = k / 8 * Math.PI * 2; put(x + 3 + Math.round(Math.cos(a) * 3), y + 3 + Math.round(Math.sin(a) * 3), B(snow ? 159 : pick([95, 103]))); }
      for (let k = 0; k < 6; k++) g1(x + 2 + Math.floor(r() * 3), y + 2 + Math.floor(r() * 3), 23);
    } },
    graeber: { w: 6, h: 4, biomes: [BI.MEADOW, BI.STEPPE, BI.SWAMP, BI.CURSED], make(x, y) {
      for (const [a, b] of [[0, 0], [2, 0], [4, 1], [1, 2], [3, 3], [5, 3]]) if (r() < 0.85) put(x + a, y + b, B(79));
      put(x + 5, y, B(168), false); if (!w.L[2][idx(x + 5, y + 1)]) put(x + 5, y + 1, B(176));
      const ev = E.sign(0, 0, ['Verwitterte Grabsteine.', pick(['Die Namen kann man nicht mehr lesen.', 'Auf einem steht: „Hier ruht ein ehrlicher Händler.“', 'Frische Blumen liegen davor. Wer bringt sie?'])], 'Gräber'); ev.x = x; ev.y = y; ev.pages[0].priorityType = 1; w.events.push(ev);
    } },
    blumen: { w: 9, h: 6, biomes: [BI.MEADOW, BI.FOREST], make(x, y) {
      for (let yy = 0; yy < 6; yy++) for (let xx = 0; xx < 9; xx++) { const ex = (xx - 4) / 4.5, ey = (yy - 2.5) / 3; if (ex * ex + ey * ey <= 1 && r() < 0.55) put(x + xx, y + yy, B(pick([96, 97, 98, 99, 186])), false); }
      put(x + 4, y + 2, B(pick([181, 99])));
    } },
    wuestenruine: { w: 8, h: 6, biomes: [BI.DESERT], make(x, y) {
      put(x, y, C(6), false); put(x, y + 1, C(14)); put(x + 4, y, C(6), false); put(x + 4, y + 1, C(14)); put(x + 7, y + 2, C(6), false); put(x + 7, y + 3, C(14));
      put(x + 2, y + 4, C(22)); put(x + 5, y + 5, C(21)); put(x + 1, y + 3, C(24)); put(x + 6, y + 1, B(174));
      for (let k = 0; k < 8; k++) g1(x + Math.floor(r() * 8), y + Math.floor(r() * 6), 23);
    } },
    schnee: { w: 6, h: 5, biomes: [BI.SNOW, BI.TAIGA], make(x, y) {
      put(x + 2, y + 2, B(160)); put(x, y, B(156)); put(x + 5, y + 4, B(156)); put(x + 4, y + 1, B(163), false); put(x + 1, y + 4, B(164));
    } },
    feld: { w: 11, h: 7, biomes: [BI.MEADOW], make(x, y) {
      for (let yy = 0; yy < 7; yy++) for (let xx = 0; xx < 11; xx++) {
        const edge = xx === 0 || yy === 0 || xx === 10 || yy === 6;
        if (edge) { if (!(yy === 3 && xx === 0)) { g1(x + xx, y + yy, 22); OCC[idx(x + xx, y + yy)] = 1; } }
        else { g1(x + xx, y + yy, 17); if (yy % 2 === 1) put(x + xx, y + yy, B([108, 109, 110, 111][Math.floor(xx / 3 + yy) % 4]), false); }
      }
      put(x + 5, y + 4, B(104));
    } },
    moorsteg: { w: 8, h: 4, biomes: [BI.SWAMP], make(x, y) {
      for (let xx = 0; xx < 8; xx++) { const i = idx(x + xx, y + 1); w.L[0][i] = A(0); BIO[i] = BI.LAKE; const j = idx(x + xx, y + 2); w.L[0][j] = A(0); BIO[j] = BI.LAKE; }
      for (let xx = 0; xx < 8; xx++) { g1(x + xx, y + 1, 43); g1(x + xx, y + 2, 43); }
      put(x, y, B(168), false); put(x, y + 1, 0); put(x + 7, y + 3, B(170), false);
    } }
  };
  const types = Object.keys(STAMPS);
  // Raster: alle ~46 Felder ein Versuch
  for (let gy = R + 30; gy < MH - R - 30; gy += 34) for (let gx = R + 30; gx < MW - R - 30; gx += 34) {
    const x = gx + Math.floor(r() * 30) - 15, y = gy + Math.floor(r() * 30) - 15;
    const b = BIO[idx(x, y)];
    const opts = types.filter(t => STAMPS[t].biomes.includes(b));
    if (!opts.length || r() < 0.15) continue;
    const nearTown = ctx.towns.some(tw => ['Lindenfeld', 'Kreuzweg', 'Möwenkap'].includes(tw.name) && Math.hypot(tw.mx - x, tw.my - y) < 90);
    const t = nearTown && b === BI.MEADOW && r() < 0.6 ? 'feld' : pick(opts), S = STAMPS[t];
    if (!okBorder(x, y) || !okBorder(x + S.w, y + S.h) || !free(x, y, S.w, S.h)) continue;
    clear(x, y, S.w, S.h); S.make(x, y); count[t] = (count[t] || 0) + 1;
  }
  console.log('  Entdeckungsorte:', Object.entries(count).map(([k, v]) => `${k} ${v}`).join(', '));
}
