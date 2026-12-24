// Pruefblock "Seitenansicht" fuer check.mjs (Update v0.2 Punkt 6; Spezifikation Seitenansicht 3.6).
// Aufruf aus check.mjs: pruefeSeitenansicht({ problems, maps, actors, troops })
import fs from 'fs';
import path from 'path';
import { createRequire } from 'module';
import { PROJ } from './lib.mjs';
import { pngGroesse, SV_FIG } from './seite.mjs';

export function pruefeSeitenansicht({ problems, maps, actors, troops }) {
  const D = f => JSON.parse(fs.readFileSync(path.join(PROJ, 'data', f), 'utf8'));
  const req = createRequire(import.meta.url);
  const { collect } = req('../build/assets.js');
  const sys = D('System.json'), enemies = D('Enemies.json'), states = D('States.json'), ce = D('CommonEvents.json');
  const S = t => problems.push('Seite: ' + t);
  // 1. Seitenansicht an
  if (sys.optSideView !== true) S('optSideView ist aus');
  // 2. Figuren: Kampfbild da (576×384), passt zu Laufbild und Gesicht
  for (const a of actors) if (a) {
    const f = path.join(PROJ, 'img/sv_actors', a.battlerName + '.png');
    if (!a.battlerName || !fs.existsSync(f)) { S(`Kampfbild von ${a.name} fehlt (${a.battlerName || 'leer'})`); continue; }
    const [w, h] = pngGroesse(f);
    if (w !== 576 || h !== 384) S(`${a.battlerName}.png ist ${w}×${h} statt 576×384`);
    if (a.battlerName !== `${a.characterName}_${a.characterIndex + 1}`) S(`${a.name}: Kampfbild ${a.battlerName} passt nicht zum Laufbild ${a.characterName}/${a.characterIndex}`);
    if (a.faceName !== a.characterName || a.faceIndex !== a.characterIndex) S(`${a.name}: Gesicht ${a.faceName}/${a.faceIndex} passt nicht zum Laufbild`);
  }
  // 3. Ereignisse zeigen die Gefaehrten wie die Datenbank; kein Befehl 322 (Bild aendern) oder 336 (Gegner verwandeln),
  //    keine Skripte, die Figurenbilder setzen (WeltSeitenansicht holt die Bilder beim Laden aus der Datenbank)
  const aussehen = new Set(actors.filter(Boolean).map(a => a.characterName + '/' + a.characterIndex));
  const listen = [];
  let bilder = 0, gesichter = 0;
  for (const [id, m] of Object.entries(maps)) for (const e of m.events) if (e) e.pages.forEach(p => listen.push([`Map${id} ${e.name}`, p.list, p.image]));
  for (const c of ce) if (c) listen.push([`Allg. Ereignis ${c.id}`, c.list, null]);
  for (const t of troops) if (t) t.pages.forEach(p => listen.push([`Gruppe ${t.id}`, p.list, null]));
  for (const [wo, list, img] of listen) {
    if (img && /^Actor[123]$/.test(img.characterName)) { bilder++; if (!aussehen.has(img.characterName + '/' + img.characterIndex)) S(`${wo}: Bild ${img.characterName}/${img.characterIndex} gehört zu keiner Figur`); }
    for (const c of list) {
      if (c.code === 101 && /^Actor[123]$/.test(c.parameters[0])) { gesichter++; if (!aussehen.has(c.parameters[0] + '/' + c.parameters[1])) S(`${wo}: Gesicht ${c.parameters[0]}/${c.parameters[1]} gehört zu keiner Figur`); }
      if (c.code === 322) S(`${wo}: Befehl 322 (Figurenbild ändern) – WeltSeitenansicht setzt Bilder beim Laden zurück`);
      if (c.code === 336) S(`${wo}: Befehl 336 (Gegner verwandeln) – Bild fehlt in der Build-Liste`);
      if ((c.code === 355 || c.code === 655) && /set(Character|Face|Battler)Image/.test(c.parameters[0])) S(`${wo}: Skript setzt ein Figurenbild – WeltSeitenansicht setzt Bilder beim Laden zurück`);
    }
  }
  // 4. Angriffsbewegung je Waffentyp
  const SOLL = [[0, 0], [1, 1], [1, 2], [1, 6], [0, 11]];
  if (!Array.isArray(sys.attackMotions) || sys.attackMotions.length !== sys.weaponTypes.length) S(`${sys.attackMotions?.length} Angriffsbewegungen für ${sys.weaponTypes.length} Waffentypen`);
  SOLL.forEach(([t, w], i) => { const m = sys.attackMotions?.[i]; if (!m || m.type !== t || m.weaponImageId !== w) S(`Waffentyp ${i} (${sys.weaponTypes[i]}): Bewegung ${m?.type}/${m?.weaponImageId} statt ${t}/${w}`); });
  // 5. Posen: Kampfunfaehig liegt, Schlaf schlaeft
  if (states[1]?.motion !== 3) S('Zustand 1 (Kampfunfähig) hat nicht Pose 3 (liegt)');
  if (states[10]?.motion !== 2) S('Zustand 10 (Schlaf) hat nicht Pose 2 (schläft)');
  // 6. Aufstellung: Bild da, im Bild, nicht ueber den Figuren (Ruhe + Vortreten), mindestens zur Haelfte sichtbar
  //    (Rechtecke; vorne steht, wer weiter unten steht, bei gleicher Hoehe der kleinere Index)
  for (const t of troops) if (t) {
    const r = [];
    t.members.forEach((m, k) => {
      const e = enemies[m.enemyId], f = path.join(PROJ, 'img/sv_enemies', e.battlerName + '.png');
      if (!fs.existsSync(f)) { S(`Gruppe ${t.id}: img/sv_enemies/${e.battlerName}.png fehlt`); return; }
      const [w, h] = pngGroesse(f); r.push({ k, n: e.name, y: m.y, x0: m.x - w / 2, x1: m.x + w / 2, y0: m.y - h, y1: m.y });
    });
    for (const q of r) {
      if (q.x0 < 0 || q.y0 < 0 || q.x1 > 816 || q.y1 > 444) S(`Gruppe ${t.id}: ${q.n} ragt aus dem Bild oder ins Statusfenster`);
      if (SV_FIG.some(a => q.x0 < a.x1 && q.x1 > a.x0 && q.y0 < a.y1 && q.y1 > a.y0)) S(`Gruppe ${t.id}: ${q.n} überdeckt eine Figur`);
      const vorn = r.filter(o => o !== q && (o.y > q.y || (o.y === q.y && o.k < q.k)));
      let n = 0, frei = 0;
      for (let x = q.x0 + 2; x < q.x1; x += 4) for (let y = q.y0 + 2; y < q.y1; y += 4) { n++; if (!vorn.some(o => x >= o.x0 && x < o.x1 && y >= o.y0 && y < o.y1)) frei++; }
      if (frei < 0.5 * n) S(`Gruppe ${t.id}: ${q.n} nur zu ${Math.round(100 * frei / n)} % sichtbar`);
    }
  }
  // 7. Plugin aktiv und vorhanden
  const A = collect();
  if (!A.plugins.some(p => p.name === 'WeltSeitenansicht')) S('WeltSeitenansicht ist in plugins.js nicht aktiv');
  if (!fs.existsSync(path.join(PROJ, 'js/plugins/WeltSeitenansicht.js'))) S('js/plugins/WeltSeitenansicht.js fehlt');
  // 8. Build-Liste: alle Kampfbilder dabei, keine Frontbilder mehr
  const img = new Set(A.img);
  for (const a of actors) if (a && a.battlerName && !img.has(`img/sv_actors/${a.battlerName}.png`)) S(`img/sv_actors/${a.battlerName}.png fehlt in assets.collect()`);
  for (const t of troops) if (t) for (const m of t.members) { const n = enemies[m.enemyId].battlerName; if (!img.has(`img/sv_enemies/${n}.png`)) S(`img/sv_enemies/${n}.png fehlt in assets.collect()`); }
  if (A.img.some(f => f.startsWith('img/enemies/'))) S('Build-Liste enthält noch Frontbilder (img/enemies)');
  console.log(`Seitenansicht: ${troops.filter(Boolean).length} Gruppen, ${actors.filter(Boolean).length} Figuren, ${A.img.filter(f => /^img\/sv_/.test(f)).length} Kampfbilder in der Build-Liste (${listen.length} Befehlslisten, ${bilder} Ereignisbilder und ${gesichter} Gesichter der Gefährten geprüft)`);
}
