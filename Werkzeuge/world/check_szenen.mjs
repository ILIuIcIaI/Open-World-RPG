// Prüfungen der Szenenregeln (Update v0.2, Punkt 5, Abschnitt 5 und 8 „check.mjs“), aufgerufen von check.mjs.
// - SW 30 (Szenenschalter): AN wird im selben Ablauf wieder AUS; kein „Ereignis abbrechen“ (115) dazwischen; AN bis zum
//   Listenende nur, wenn die Liste mit einem Ortswechsel endet, dessen Zielkarte ein Autostart-Ereignis hat, das an einem in
//   dieser Liste gesetzten Schalter hängt und SW 30 selbst ausschaltet (Finale -> Fest).
// - Keine '@'-Verweise mehr in 205/212/213, keine Route (205) mit indent null.
// - Schalter, die abgefragt, aber nirgends gesetzt werden.
// - Steuerzeichen ohne Backslash in Texten (401/405); Zeilen über 55/43 Zellen nur als Hinweis (alte Texte, kein Umbruch hier).
// - Autostarts mit Szene auf den Teilkarten nur einmal (keine Randkopie); WeltSzene steht nach WeltKlang, Schalter = SW.klangPause.
import fs from 'fs';
import path from 'path';
import { PROJ } from './lib.mjs';
import { SW } from './ids.mjs';
import { zellen } from './story_teil2_texte.mjs';

export function pruefeSzenen({ maps, infos, D, problems }) {
  const S = SW.klangPause, hinweise = [];
  const ces = D('CommonEvents.json'), troops = D('Troops.json'), sys = D('System.json');
  // alle Befehlslisten mit Ort
  const listen = [];
  for (const [id, m] of Object.entries(maps)) for (const e of m.events) if (e) e.pages.forEach((p, pi) =>
    listen.push({ list: p.list, wo: `Karte ${id} "${infos[id]?.name}" Ereignis ${e.id} "${e.name}" Seite ${pi + 1}`, mapId: +id, ev: e, page: p }));
  for (const c of ces) if (c) listen.push({ list: c.list, wo: `Allgemeines Ereignis ${c.id} "${c.name}"` });
  for (const t of troops) if (t) t.pages.forEach((p, pi) => listen.push({ list: p.list, wo: `Gruppe ${t.id} "${t.name}" Seite ${pi + 1}` }));
  const istAn = c => c.code === 121 && c.parameters[0] <= S && S <= c.parameters[1] && c.parameters[2] === 0;
  const istAus = c => c.code === 121 && c.parameters[0] <= S && S <= c.parameters[1] && c.parameters[2] === 1;
  const setztAn = (list, sw) => list.some(c => c.code === 121 && c.parameters[0] <= sw && sw <= c.parameters[1] && c.parameters[2] === 0);

  // 1. SW 30 paarweise
  let paare = 0, weiter = 0;
  for (const L of listen) {
    const list = L.list;
    for (let i = 0; i < list.length; i++) {
      if (!istAn(list[i])) continue;
      const d = list[i].indent;
      let j = i + 1, aus = -1, abbruch = -1;
      for (; j < list.length; j++) {
        const c = list[j];
        if (c.code === 0 && c.indent < d) break;                          // Blockende
        if (c.indent < d && c.code !== 0) break;                          // Block verlassen (else/Ende Verzweigung)
        if (c.code === 115 && abbruch < 0) abbruch = j;
        if (istAus(c) && c.indent === d) { aus = j; break; }
      }
      if (aus >= 0) { paare++; if (abbruch >= 0 && abbruch < aus) problems.push(`Szene: Ereignis abbrechen (115) zwischen SW ${S} AN und AUS: ${L.wo}`); continue; }
      // AN bis zum Blockende: nur mit Ortswechsel zu einem Autostart, der weitermacht
      const block = list.slice(i + 1, j).filter(c => c.indent === d && c.code !== 0);
      const letzter = block[block.length - 1];
      let ok = false;
      if (letzter && letzter.code === 201 && letzter.parameters[0] === 0 && abbruch < 0) {
        const ziel = maps[letzter.parameters[1]];
        for (const e of ziel ? ziel.events : []) if (e) for (const p of e.pages) {
          const c = p.conditions;
          if (p.trigger !== 3 || !(c.switch1Valid || c.switch2Valid)) continue;
          const sws = [c.switch1Valid && c.switch1Id, c.switch2Valid && c.switch2Id].filter(Boolean);
          if (sws.every(sw => setztAn(list.slice(i, j), sw)) && p.list.some(x => istAus(x) && x.indent === 0)) ok = true;
        }
      }
      if (ok) weiter++;
      else problems.push(`Szene: SW ${S} AN ohne AUS im selben Ablauf: ${L.wo}`);
    }
  }

  // 2. Namensverweise und Routen
  for (const L of listen) for (const c of L.list) {
    if ([205, 212, 213].includes(c.code) && typeof c.parameters[0] === 'string') problems.push(`Szene: Namensverweis ${c.parameters[0]} nicht aufgelöst: ${L.wo}`);
    if (c.code === 205 && (c.parameters[1]?.list || []).some(r => r.indent === null)) problems.push(`Szene: Route mit indent null: ${L.wo}`);
    if (c.code === 205 && c.parameters[1] && c.parameters[1].skippable !== true && L.list.some(x => istAn(x))) problems.push(`Szene: Route nicht überspringbar: ${L.wo}`);
  }

  // 3. Schalter: abgefragt, aber nie gesetzt
  const gesetzt = new Set(), abgefragt = new Map();
  const frage = (sw, wo) => { if (!abgefragt.has(sw)) abgefragt.set(sw, wo); };
  for (const L of listen) {
    for (const c of L.list) {
      if (c.code === 121) for (let s = c.parameters[0]; s <= c.parameters[1]; s++) gesetzt.add(s);
      if (c.code === 111 && c.parameters[0] === 0) frage(c.parameters[1], L.wo);
      if (c.code === 355 || c.code === 655 || (c.code === 111 && c.parameters[0] === 12)) {
        const js = String(c.code === 111 ? c.parameters[1] : c.parameters[0]);
        for (const m of js.matchAll(/\$gameSwitches\.setValue\((\d+)/g)) gesetzt.add(+m[1]);
      }
    }
    if (L.page && L.page.conditions) {
      const c = L.page.conditions;
      if (c.switch1Valid) frage(c.switch1Id, L.wo);
      if (c.switch2Valid) frage(c.switch2Id, L.wo);
    }
  }
  for (const t of troops) if (t) t.pages.forEach((p, pi) => { if (p.conditions.switchValid) frage(p.conditions.switchId, `Gruppe ${t.id} Seite ${pi + 1}`); });
  for (const c of ces) if (c && c.trigger > 0) frage(c.switchId, `Allgemeines Ereignis ${c.id}`);
  for (const [sw, wo] of abgefragt) if (!gesetzt.has(sw)) problems.push(`Szene: Schalter ${sw} (${sys.switches[sw] || '?'}) wird abgefragt, aber nie gesetzt: ${wo}`);

  // 4. Texte: Steuerzeichen ohne Backslash (Fehler), Überlänge (Hinweis)
  let lang = 0;
  for (const L of listen) {
    let face = '';
    for (const c of L.list) {
      if (c.code === 101) face = c.parameters[0];
      if (c.code !== 401 && c.code !== 405) continue;
      const t = String(c.parameters[0]);
      if (/(^|[^\\])[CVNI]\[\d+\]/.test(t.replace(/\\[CVNI]\[\d+\]/g, ''))) problems.push(`Text: Steuerzeichen ohne Backslash „${t}“: ${L.wo}`);
      if (c.code === 405 && /^\s*\\C\[\d+\]\\V\[11\]\\C\[0\]\s*$|^\s*\\V\[11\]\s*$/.test(t)) continue;
      if (zellen(t) > (c.code === 401 && face ? 43 : 55)) lang++;
    }
  }
  if (lang) hinweise.push(`${lang} Textzeilen über 55 Zellen (43 mit Gesicht), alte Texte ohne Umbruch`);

  // 5. Autostart-Szenen auf den Teilkarten nur einmal (Randkopien würden doppelt starten)
  const auto = new Map();
  for (let id = 1; id <= 25; id++) for (const e of maps[id]?.events || []) if (e && e.pages.some(p => (p.trigger === 3 || p.trigger === 4) && p.list.some(istAn))) auto.set(e.name, [...(auto.get(e.name) || []), `${id}:${e.x},${e.y}`]);
  for (const [n, orte] of auto) if (orte.length > 1) problems.push(`Szene: Autostart „${n}“ mehrfach auf den Teilkarten (Randkopie): ${orte.join(' ')}`);

  // 6. Plugin WeltSzene nach WeltKlang, Szenenschalter = SW.klangPause
  const pjs = fs.readFileSync(path.join(PROJ, 'js/plugins.js'), 'utf8');
  const namen = [...pjs.matchAll(/\{"name":"([^"]+)"/g)].map(m => m[1]);
  const ws = pjs.match(/\{"name":"WeltSzene"[^\n]*?\}\}/);
  if (!ws) problems.push('Plugins: WeltSzene fehlt in plugins.js');
  else {
    if (namen.indexOf('WeltSzene') < namen.indexOf('WeltKlang')) problems.push('Plugins: WeltSzene steht vor WeltKlang');
    if (JSON.parse(ws[0]).parameters.Szenenschalter !== String(S)) problems.push(`Plugins: WeltSzene-Szenenschalter ist nicht ${S}`);
    if (!fs.existsSync(path.join(PROJ, 'js/plugins/WeltSzene.js'))) problems.push('Plugins: WeltSzene.js fehlt');
  }
  console.log(`Szenen: ${paare} Szenen mit SW ${S} AN/AUS, ${weiter} laufen nach einem Ortswechsel weiter, ${abgefragt.size} abgefragte Schalter, ${auto.size} Autostart-Szenen auf der Welt`);
  for (const h of hinweise) console.log('Hinweis: ' + h);
}
