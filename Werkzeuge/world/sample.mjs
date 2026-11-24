import { World, A, B, renderPng } from './lib.mjs';
const S = process.env.SCR;
const w = new World(64, 30);
const blob = (cx, cy, r, z, id) => { for (let y = -r; y <= r; y++) for (let x = -r; x <= r; x++) if (x*x*0.8 + y*y < r*r) w.set(cx+x, cy+y, z, id); };
// Grund: Gras links, Erde, Wüste, Schnee in Streifen von 16
for (let y = 0; y < 30; y++) for (let x = 0; x < 64; x++) w.set(x, y, 0, A([16, 24, 32, 40][Math.floor(x / 16)]));
// je Streifen: oben Wasser kind 0/4/8/10, Mitte Pfad-Arten, unten Overlay
const water = [0, 4, 8, 10], path = [17, 25, 33, 41], cob = [18, 26, 34, 42];
for (let s = 0; s < 4; s++) {
  const ox = s * 16;
  blob(ox + 5, 4, 3, 0, A(water[s])); blob(ox + 11, 4, 3, 0, A(water[s])); blob(ox + 11, 4, 2, 1, A(1));
  blob(ox + 5, 12, 3, 0, A(path[s])); blob(ox + 11, 12, 3, 0, A(cob[s]));
}
// Overlays auf Ebene 1
const ov = [20, 23, 28, 29, 36, 39, 44, 47];
ov.forEach((k, i) => blob(4 + i * 8, 20, 2, 1, A(k)));
// Klippe Gras: Plateau 112, Wand 120, Wald 117/125
for (let x = 2; x < 12; x++) { for (let y = 24; y < 26; y++) w.set(x, y, 0, A(112)); w.set(x, 26, 0, A(120)); w.set(x, 27, 0, A(120)); }
for (let x = 18; x < 28; x++) { for (let y = 24; y < 26; y++) w.set(x, y, 0, A(117)); w.set(x, 26, 0, A(125)); w.set(x, 27, 0, A(125)); }
for (let x = 34; x < 44; x++) { for (let y = 24; y < 26; y++) w.set(x, y, 0, A(114)); w.set(x, 26, 0, A(122)); w.set(x, 27, 0, A(122)); }
for (let x = 50; x < 60; x++) { for (let y = 24; y < 26; y++) w.set(x, y, 0, A(118)); w.set(x, 26, 0, A(126)); w.set(x, 27, 0, A(126)); }
w.shapeAll();
renderPng(S + '/sample.png', w, { tileSize: 24 });
