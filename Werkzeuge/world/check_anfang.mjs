// Pruefungen fuer die Geschichte, Teil Anfang (Update v0.2, Punkt 5: Szenen S1 bis S6, Szenenregeln aus Abschnitt 5), aufgerufen von check.mjs.
// - Texte (401/405) in Karten, Allgemeinen Ereignissen und Truppen: Breite mit zellen() hoechstens 55 Zellen, mit Gesicht 43
//   (Gesicht aus der letzten 101); 405-Zeilen, die nur \V[11] enthalten, zaehlen nicht. Steuerzeichen ohne Backslash.
// - SW 30 (Szenenschalter): jedes AN wird im selben Block wieder AUS, ohne "Ereignis abbrechen" (115) dazwischen. Ausnahme Uebergabe:
//   die Liste endet mit einem Ortswechsel, und auf der Zielkarte schaltet ein Autostart, der an einem hier gesetzten Schalter haengt, SW 30 aus.
// - Keine '@'-Namensverweise mehr in 205/212/213, keine Routenzeile mit indent null.
// - Start im Traum: Startkarte mit <Prolog> und gueltigem <Weltstart:karte,x,y>, Autostart "Prolog"; WeltSzene steht nach WeltKlang,
//   Szenenschalter = SW 30, Spielname und Untertitel aus Werkzeuge/spielname.json, Titelbild Tower1 aus dem RTP.
// - Die Szenen S1 bis S6 stehen genau einmal da (keine Randkopien), Gegner 48 und Truppe 68 stimmen, CE 1 ruft CE 3.
// - Bilder der Szenen sind byte-gleich mit dem RTP (wenn Laufwerk E: da ist).
import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import { PROJ } from './lib.mjs';
import { SW, IT, CE, TR, EN, MAP } from './ids.mjs';
import { zellen } from './events.mjs';
import { makePass } from './reach.mjs';

const RTP = 'E:/SteamLibrary/steamapps/common/RPG Maker MV/NewData';
const sha = f => crypto.createHash('sha256').update(fs.readFileSync(f)).digest('hex');
const umfasst = (c, sw) => c.code === 121 && c.parameters[0] <= sw && sw <= c.parameters[1];
const istAn = c => umfasst(c, SW.klangPause) && c.parameters[2] === 0;
const istAus = c => umfasst(c, SW.klangPause) && c.parameters[2] === 1;

export function pruefeAnfang({ maps, infos, D, ts, problems }) {
  const hinweise = [], sys = D('System.json'), ces = D('CommonEvents.json'), troops = D('Troops.json'), enemies = D('Enemies.json');
  const listen = [];
  for (const [id, m] of Object.entries(maps)) for (const e of m.events) if (e) e.pages.forEach((p, pi) =>
    listen.push({ list: p.list, wo: `Karte ${id} "${infos[id]?.name}" Ereignis ${e.id} "${e.name}" Seite ${pi + 1}` }));
  for (const c of ces) if (c) listen.push({ list: c.list, wo: `Allgemeines Ereignis ${c.id} "${c.name}"` });
  for (const t of troops) if (t) t.pages.forEach((p, pi) => listen.push({ list: p.list, wo: `Truppe ${t.id} "${t.name}" Seite ${pi + 1}` }));

  // 1. Texte: Breite und Steuerzeichen
  let zeilen = 0;
  const ohneGueltige = s => s.replace(/\\[A-Za-z]+\[\d*\]/g, '').replace(/\\[.|!><^{}$G\\]/g, '');
  for (const L of listen) {
    let gesicht = false;
    for (const c of L.list) {
      if (c.code === 101) gesicht = !!c.parameters[0];
      if (c.code === 105) gesicht = false;
      if (c.code !== 401 && c.code !== 405 && c.code !== 102) continue;
      for (const s of c.code === 102 ? c.parameters[0] : [c.parameters[0]]) {
        zeilen++;
        if (/(^|[^\\])[CVNI]\[\d+\]/.test(ohneGueltige(String(s)))) problems.push(`Text: Steuerzeichen ohne Backslash in "${s}": ${L.wo}`);
        if (c.code === 102) continue;
        if (c.code === 405 && /^\s*\\V\[11\]\s*$/.test(s)) continue;
        const grenze = c.code === 401 && gesicht ? 43 : 55, n = zellen(s);
        if (n > grenze) problems.push(`Text: ${n} Zellen statt höchstens ${grenze} in "${s}": ${L.wo}`);
      }
    }
  }

  // 2. SW 30 paarweise (mit Uebergabe an einen Autostart der Zielkarte)
  let paare = 0, uebergaben = 0;
  const autostartAus = (mapId, gesetzt) => {
    const m = maps[mapId]; if (!m) return false;
    return m.events.some(e => e && e.pages.some(p => p.trigger === 3 && p.conditions.switch1Valid && gesetzt.has(p.conditions.switch1Id) && p.list.some(istAus)));
  };
  for (const L of listen) {
    const list = L.list;
    for (let i = 0; i < list.length; i++) {
      if (!istAn(list[i])) continue;
      const d = list[i].indent;
      let j = i + 1, ok = false;
      for (; j < list.length; j++) {
        const c = list[j];
        if (c.indent < d) break;
        if (c.code === 115) { problems.push(`Szenenschalter: "Ereignis abbrechen" vor dem Ausschalten: ${L.wo}`); ok = true; break; }
        if (istAus(c)) { ok = true; paare++; break; }
      }
      if (ok) continue;
      const letzter = [...list].reverse().find(c => c.code !== 0);
      const gesetzt = new Set(); for (const c of list) if (c.code === 121 && c.parameters[2] === 0) for (let s = c.parameters[0]; s <= c.parameters[1]; s++) gesetzt.add(s);
      if (letzter && letzter.code === 201 && letzter.parameters[0] === 0 && autostartAus(letzter.parameters[1], gesetzt)) { uebergaben++; continue; }
      problems.push(`Szenenschalter: SW ${SW.klangPause} bleibt an: ${L.wo}`);
    }
  }

  // 3. Namensverweise und Routen
  for (const L of listen) for (const c of L.list) {
    if ([205, 212, 213].includes(c.code) && typeof c.parameters[0] === 'string') problems.push(`Namensverweis ${c.parameters[0]} nicht aufgelöst: ${L.wo}`);
    if (c.code === 205) for (const r of c.parameters[1].list) if ('indent' in r && r.indent === null) problems.push(`Routenzeile mit indent null: ${L.wo}`);
    if (c.code === 505 && c.parameters[0] && 'indent' in c.parameters[0] && c.parameters[0].indent === null) problems.push(`Routenzeile (505) mit indent null: ${L.wo}`);
  }

  // 4. Start im Traum, Plugin WeltSzene, Spielname, Titelbild
  const name = JSON.parse(fs.readFileSync(new URL('../spielname.json', import.meta.url), 'utf8'));
  if (sys.gameTitle !== name.titel) problems.push(`Spielname: gameTitle "${sys.gameTitle}" statt "${name.titel}"`);
  if (sys.title1Name !== 'Tower1') problems.push(`Titelbild: ${sys.title1Name} statt Tower1`);
  const pjs = fs.readFileSync(path.join(PROJ, 'js/plugins.js'), 'utf8');
  const plugins = JSON.parse(pjs.slice(pjs.indexOf('['), pjs.lastIndexOf(']') + 1));
  const iK = plugins.findIndex(p => p.name === 'WeltKlang'), iS = plugins.findIndex(p => p.name === 'WeltSzene');
  if (iS < 0 || !plugins[iS].status) problems.push('Plugin WeltSzene fehlt oder ist aus');
  else {
    if (iS < iK) problems.push('Plugin WeltSzene steht vor WeltKlang');
    const p = plugins[iS].parameters;
    if (p.Szenenschalter !== String(SW.klangPause)) problems.push(`WeltSzene: Szenenschalter ${p.Szenenschalter} statt ${SW.klangPause}`);
    if (p.Untertitel !== name.untertitel) problems.push(`WeltSzene: Untertitel "${p.Untertitel}" statt "${name.untertitel}"`);
    for (const t of name.alteTitel.filter(t => t !== name.titel)) if (!String(p.AlteTitel).split(',').includes(t)) problems.push(`WeltSzene: alter Titel "${t}" fehlt (alte Spielstände)`);
    if (!fs.existsSync(path.join(PROJ, 'js/plugins/WeltSzene.js'))) problems.push('WeltSzene.js fehlt');
  }
  const start = maps[sys.startMapId];
  if (sys.startMapId === MAP.traum) {
    const note = start?.note || '', ws = note.match(/<Weltstart:(\d+),(\d+),(\d+)>/);
    if (!note.includes('<Prolog>')) problems.push(`Startkarte ${sys.startMapId} ohne <Prolog>`);
    if (!ws) problems.push(`Startkarte ${sys.startMapId} ohne <Weltstart:karte,x,y>`);
    else {
      const [, wm, wx, wy] = ws.map(Number), m = maps[wm];
      if (!(wm >= 1 && wm <= 25) || !m) problems.push(`Weltstart zeigt auf Karte ${wm} (keine Teilkarte)`);
      else if (!begehbar(m, ts, wx, wy)) problems.push(`Weltstart ${wm} (${wx},${wy}) ist nicht begehbar`);
    }
    if (!start.events.some(e => e && e.name === 'Prolog' && e.pages[0].trigger === 3)) problems.push('Startkarte ohne Autostart "Prolog"');
    if (!begehbar(start, ts, sys.startX, sys.startY)) problems.push(`Startfeld ${sys.startX},${sys.startY} auf Karte ${sys.startMapId} nicht begehbar`);
  } else problems.push(`Start: Karte ${sys.startMapId} statt ${MAP.traum} (Traum vom Turm)`);

  // 5. Szenen genau einmal, Datenbank
  const welt = Object.entries(maps).filter(([id]) => +id <= 25);
  const zaehle = n => welt.reduce((s, [, m]) => s + m.events.filter(e => e && e.name === n).length, 0);
  for (const n of ['Einleitung', 'Schattenfetzen', 'Szene: Berta']) if (zaehle(n) !== 1) problems.push(`Geschichte: Weltereignis "${n}" ${zaehle(n)}-mal statt einmal (Randkopie?)`);
  const innen = n => Object.values(maps).flatMap(m => m.events.filter(e => e && e.name === n));
  const aufw = innen('Aufwachen');
  if (aufw.length !== 1) problems.push(`Geschichte: "Aufwachen" ${aufw.length}-mal statt einmal`);
  else if (!(aufw[0].pages[1]?.trigger === 3 && aufw[0].pages[1].conditions.switch1Id === SW.traum && aufw[0].pages[2]?.conditions.switch1Id === SW.intro)) problems.push('Geschichte: Seiten von "Aufwachen" stimmen nicht');
  const elsa = innen('Mutter Elsa'), berta = innen('Älteste Berta');
  if (elsa.length !== 1 || !elsa[0].pages[0].list.some((c, i, l) => c.code === 314 && l[i + 1]?.code === 117 && l[i + 1].parameters[0] === CE.nacht)) problems.push('Geschichte: Elsas "Ausruhen" ruft CE 5 nicht');
  if (berta.length !== 1) problems.push(`Geschichte: ${berta.length} Ereignisse "Älteste Berta"`);
  else {
    const l = berta[0].pages[0].list;
    if (!l.some(c => c.code === 126 && c.parameters[0] === IT.weltkarte)) problems.push('Geschichte: Berta gibt die Weltkarte nicht');
    if (!l.some(c => c.code === 121 && umfasst(c, SW.auftrag) && c.parameters[2] === 0)) problems.push('Geschichte: Berta setzt den Auftrag nicht');
    if (!berta[0].pages[1]?.conditions.selfSwitchValid) problems.push('Geschichte: Bertas Hinweisseite (Selbstschalter A) fehlt');
  }
  const g = enemies[EN.schattenfetzen], tr = troops[TR.ueberfall];
  if (!g || g.name !== 'Schattenfetzen' || !g.traits.some(t => t.code === 11 && t.dataId === 8 && t.value === 2)) problems.push('Gegner 48 Schattenfetzen fehlt oder ist nicht lichtschwach');
  if (!tr || tr.members.length !== 2 || tr.members.some(m => m.enemyId !== EN.schattenfetzen)) problems.push('Truppe 68 Schattenüberfall stimmt nicht');
  const ce1 = ces[CE.weltkarte], ce3 = ces[CE.ziel];
  if (!ce1 || !ce1.list.some(c => c.code === 117 && c.parameters[0] === CE.ziel) || ce1.list.some(c => c.code === 112)) problems.push('CE 1 Weltkarte: ruft CE 3 nicht oder hat noch die Tastenschleife');
  if (!ce3 || !ce3.list.some(c => c.code === 355 && c.parameters[0].includes('$gameVariables.setValue(4'))) problems.push('CE 3 Ziel fehlt');
  for (const [k, v] of Object.entries(SW)) if (sys.switches[v] !== k) problems.push(`Schaltername ${v}: "${sys.switches[v]}" statt "${k}"`);

  // 6. Bilder der Szenen byte-gleich mit dem RTP
  const bilder = new Set(['titles1/Tower1', 'parallaxes/' + (start?.parallaxName || 'StarlitSky'), 'enemies/' + (g?.battlerName || 'Ghost')]);
  const szenenFiguren = [...(start ? start.events.filter(Boolean) : []), ...welt.flatMap(([, m]) => m.events.filter(e => e && ['Schattenfetzen', 'Szene: Berta'].includes(e.name)))];
  for (const e of szenenFiguren) for (const p of e.pages) if (p.image.characterName) bilder.add('characters/' + p.image.characterName);
  for (const L of listen) for (const c of L.list) if (c.code === 205) for (const r of c.parameters[1].list) if (r.code === 41 && r.parameters[0]) bilder.add('characters/' + r.parameters[0]);
  const rtpDa = fs.existsSync(RTP);
  if (!rtpDa) hinweise.push('Laufwerk E: fehlt: Bilder nicht gegen das RTP geprüft');
  for (const b of bilder) {
    const f = path.join(PROJ, 'img', b + '.png');
    if (!fs.existsSync(f)) { problems.push(`Bild fehlt: img/${b}.png`); continue; }
    if (!rtpDa) continue;
    const o = [path.join(RTP, 'img', b + '.png'), path.join(RTP, '../dlc/BaseResource/img', b + '.png')].find(x => fs.existsSync(x));
    if (!o) problems.push(`Bild img/${b}.png hat kein Original im RTP`);
    else if (sha(o) !== sha(f)) problems.push(`Bild img/${b}.png weicht vom Original ab`);
  }
  console.log(`Geschichte (Anfang): ${zeilen} Textzeilen geprüft, Szenenschalter ${paare} Paare und ${uebergaben} Übergabe(n), ${bilder.size} Bilder` + (rtpDa ? ' gegen das RTP geprüft' : ''));
  for (const h of hinweise) console.log('Hinweis: ' + h);
}

function begehbar(m, ts, x, y) {
  if (!(x >= 0 && y >= 0 && x < m.width && y < m.height)) return false;
  const W = m.width, H = m.height, get = (xx, yy, z) => m.data[(z * H + yy) * W + xx], pass = makePass(get, ts[m.tilesetId].flags, W, H);
  return [2, 4, 6, 8].some(d => pass(x, y, d));
}
