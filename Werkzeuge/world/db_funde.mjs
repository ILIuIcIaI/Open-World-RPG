// Fundstuecke (Update v0.2): kleine Korrekturen an der Datenbank. db.mjs laedt diese Datei nach den Zustaenden.
// Aendert nur, was noch fehlt oder falsch ist; mehrfach ausfuehren schadet nicht.
import fs from 'fs';
import path from 'path';
import { PROJ } from './lib.mjs';

const D = f => path.join(PROJ, 'data', f);
const read = f => JSON.parse(fs.readFileSync(D(f), 'utf8'));
const write = (f, v) => fs.writeFileSync(D(f), JSON.stringify(v));
const done = [];

// 1) Zustaende 11 "Gelaehmt" und 12 "Betaeubt" fehlten. Wurzelgriff (Faehigkeit 86) fuegt 11 zu und wirkte deshalb nie,
//    Bosse sind gegen 8 bis 12 immun. Texte wie in db.mjs, Bild und Einblendung aus dem RTP (Symbol 9 und 22, Einblendung 8).
const st = read('States.json');
const zustand = (id, name, o) => ({ id, autoRemovalTiming: 1, chanceByDamage: 100, iconIndex: o.icon, maxTurns: o.max, message1: o.m1, message2: o.m1, message3: '', message4: o.m4,
  minTurns: o.min, motion: 1, name, note: '', overlay: o.overlay, priority: o.prio, releaseByDamage: false, removeAtBattleEnd: true, removeByDamage: false,
  removeByRestriction: false, removeByWalking: false, restriction: 4, stepsToRemove: 100, traits: [{ code: 22, dataId: 1, value: -1 }] });
if (!st[11]) { st[11] = zustand(11, 'Gelähmt', { icon: 9, overlay: 8, prio: 85, min: 1, max: 2, m1: ' ist gelähmt!', m4: ' kann sich wieder bewegen.' }); done.push('Zustand 11 Gelähmt'); }
if (!st[12]) { st[12] = zustand(12, 'Betäubt', { icon: 22, overlay: 0, prio: 80, min: 1, max: 1, m1: ' ist betäubt!', m4: ' ist wieder bei sich.' }); done.push('Zustand 12 Betäubt'); }
if (st[3] && st[3].name === 'Immortal') { st[3].name = 'Unsterblich'; done.push('Zustand 3 deutsch'); }
write('States.json', st);

// 2) Held (Jorin) und Raufbold (Brakka) durften keinen Schmuck tragen, obwohl jeder Schmuck Ruestungstyp 5 ist.
const cl = read('Classes.json');
for (const c of cl) if (c && (c.id === 1 || c.id === 3) && !c.traits.some(t => t.code === 52 && t.dataId === 5)) {
  const i = c.traits.findIndex(t => t.code === 41); c.traits.splice(i < 0 ? c.traits.length : i, 0, { code: 52, dataId: 5, value: 1 }); done.push(`Schmuck für ${c.name}`);
}
write('Classes.json', cl);

// 3) Menue- und Kampftexte (kommen aus "Das Haus am Moor"): Abkuerzungen und Rechtschreibung
const sys = read('System.json');
const T = sys.terms;
const setze = (obj, key, alt, neu) => { if (obj[key] === alt) { obj[key] = neu; done.push(`${alt} → ${neu}`); } };
setze(T.params, 0, 'Max HP', 'Max. LP'); setze(T.params, 1, 'Max MP', 'Max. MP');
setze(T.commands, 5, 'Skill', 'Fähigkeiten'); setze(T.commands, 12, 'Waffe', 'Waffen'); setze(T.commands, 13, 'Rüstung', 'Rüstungen');
setze(T.commands, 14, 'Schlüsselgegen.', 'Wichtiges');
setze(T.messages, 'actorGain', '%1 hat %2 %3 dazu gewonnen!', '%1 hat %2 %3 dazugewonnen!');
setze(T.messages, 'enemyGain', '%1 hat %2 %3 dazu gewonnen!', '%1 hat %2 %3 dazugewonnen!');
setze(T.messages, 'expNext', 'Zum nächsten %1', 'Zur nächsten %1');
setze(T.messages, 'expTotal', 'Aktuell %1', '%1 bisher');
setze(T.messages, 'bgmVolume', 'BGM-Lautstärke', 'Musik'); setze(T.messages, 'bgsVolume', 'BGS-Lautstärke', 'Umgebung');
setze(T.messages, 'meVolume', 'ME-Lautstärke', 'Kurze Melodien'); setze(T.messages, 'seVolume', 'SE-Lautstärke', 'Geräusche');
write('System.json', sys);

// 4) Beschreibungen: Weltkarte erklaert sich selbst; Waffen und Ruestungen sagen, wer sie tragen kann.
const items = read('Items.json');
for (const it of items) if (it && it.name === 'Weltkarte' && /^Taste:/.test(it.description)) { it.description = 'Zeigt die ganze Welt und wo du gerade bist.'; done.push('Weltkarte-Beschreibung'); }
write('Items.json', items);
const actors = read('Actors.json').filter(Boolean);
const wer = (code, id) => {
  const n = actors.filter(a => cl[a.classId] && cl[a.classId].traits.some(t => t.code === code && t.dataId === id)).map(a => a.name);
  return n.length === actors.length ? 'alle' : n.length > 1 ? n.slice(0, -1).join(', ') + ' und ' + n[n.length - 1] : n[0] || '';
};
const EL = sys.elements, WART = { 1: 'Dolch', 2: 'Schwert', 3: 'Stab', 4: 'Faustwaffe' };
const weapons = read('Weapons.json'); let nw = 0;
for (const w of weapons) if (w && !w.description) {
  const el = (w.traits.find(t => t.code === 31) || {}).dataId;
  w.description = `${WART[w.wtypeId] || 'Waffe'} für ${wer(51, w.wtypeId)}.` + (el > 1 && EL[el] ? `\nMacht ${EL[el]}schaden.` : ''); nw++;
}
write('Weapons.json', weapons);
// ausgeschriebene Namen der Werte, passend zu den Kuerzeln im Menue (Verteid., M.Verteid., Geschick)
const PN = ['LP', 'MP', 'Angriff', 'Verteidigung', 'Magieangriff', 'Magieverteidigung', 'Geschick', 'Glück'];
const ART = a => a.etypeId === 2 ? 'Schild' : a.etypeId === 5 ? 'Schmuck' : a.etypeId === 3 ? (a.atypeId === 3 ? 'Schwerer Helm' : 'Kopfbedeckung')
  : (sys.armorTypes[a.atypeId] || 'Rüstung');
const armors = read('Armors.json'); let na = 0;
for (const a of armors) if (a && !a.description) {
  const schutz = a.traits.filter(t => t.code === 11 && t.value < 1 && EL[t.dataId]).map(t => ` Halbiert ${EL[t.dataId]}schaden.`).join('');
  const werte = a.etypeId === 5 ? a.params.map((v, k) => v > 0 ? `${PN[k]} +${v}` : '').filter(Boolean).join(', ') : '';
  a.description = `${ART(a)} für ${wer(52, a.atypeId)}.${schutz}` + (werte ? `\n${werte}.` : ''); na++;
}
write('Armors.json', armors);
if (nw || na) done.push(`Beschreibungen: ${nw} Waffen, ${na} Rüstungen`);

// 5) Allgemeines Ereignis 30 (Stehlen): "\V[3]" stand mit einfachem Backslash im Quelltext und erschien als "V[3]".
//    CommonEvents.json schreibt db.mjs erst am Ende, deshalb beim Beenden pruefen.
process.on('exit', () => {
  const ce = read('CommonEvents.json'); let n = 0;
  for (const e of ce) if (e) for (const c of e.list) if (c.code === 401 && typeof c.parameters[0] === 'string' && /(^|[^\\])V\[3\] Gold/.test(c.parameters[0]) && !/\\V\[3\]/.test(c.parameters[0])) {
    c.parameters[0] = c.parameters[0].replace('V[3] Gold', '\\V[3] Gold'); n++;
  }
  if (n) { write('CommonEvents.json', ce); console.log('Fundstücke: Stehlen-Meldung zeigt wieder den Betrag.'); }
});
console.log('Fundstücke:', done.length ? done.join(' | ') : 'nichts zu tun');
