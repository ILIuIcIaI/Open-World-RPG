// Baut die Windows-Version mit Game.exe (wie "Spiel verteilen" im RPG Maker MV), nur benutzte Dateien, Klaenge als .ogg.
// Aufruf: node build_windows.js <Zielordner> [Titel]
// Vorlage: "Das Haus am Moor"/Werkzeuge/house/build_windows.js
const fs = require('fs');
const path = require('path');
const { collect, SRC } = require('./assets');
const NWJS = process.env.RPGMAKER_MV_NWJS ? path.dirname(process.env.RPGMAKER_MV_NWJS) : 'E:/SteamLibrary/steamapps/common/RPG Maker MV/nwjs-win';
const OUT = process.argv[2];
const TITLE = process.argv[3] || 'Open-World-RPG';
if (!OUT) throw new Error('Zielordner fehlt');
const WWW = path.join(OUT, 'www');
fs.rmSync(OUT, { recursive: true, force: true });
fs.mkdirSync(WWW, { recursive: true });

// 1. Laufzeit kopieren (ohne deren package.json und leeren www-Ordner)
for (const name of fs.readdirSync(NWJS)) {
  if (name === 'package.json' || name === 'www') continue;
  fs.cpSync(path.join(NWJS, name), path.join(OUT, name), { recursive: true });
}
// 2. Spieldateien
const A = collect();
const copy = rel => { const from = path.join(SRC, rel), to = path.join(WWW, rel); if (!fs.existsSync(from)) return false; fs.mkdirSync(path.dirname(to), { recursive: true }); fs.copyFileSync(from, to); return true; };
const copyDir = (rel, filter) => { for (const name of fs.readdirSync(path.join(SRC, rel))) { const r = path.join(rel, name); if (fs.statSync(path.join(SRC, r)).isDirectory()) copyDir(r, filter); else if (!filter || filter(name)) copy(r); } };
copyDir('js', n => n.endsWith('.js'));
for (const f of A.data) copy('data/' + f);
for (const rel of A.img) copy(rel);
const missing = [];
for (const [folder, names] of Object.entries(A.audio)) for (const n of names) if (!copy(`audio/${folder}/${n}.ogg`)) missing.push(`audio/${folder}/${n}.ogg`);
copy('icon/icon.png');
fs.cpSync(path.join(SRC, 'fonts'), path.join(WWW, 'fonts'), { recursive: true });
let index = fs.readFileSync(path.join(SRC, 'index.html'), 'utf8').replace(/<title>[^<]*<\/title>/, `<title>${TITLE}</title>`);
fs.writeFileSync(path.join(WWW, 'index.html'), index);
// nicht benutzte Plugins nicht mitnehmen (plugins.js unveraendert, die Dateien sind klein)
// 3. Startdatei fuer Game.exe
const pkg = JSON.parse(fs.readFileSync(path.join(SRC, 'package.json'), 'utf8'));
pkg.name = 'open-world-rpg'; pkg.main = 'www/index.html'; pkg.window.title = TITLE; pkg.window.icon = 'www/icon/icon.png';
fs.writeFileSync(path.join(OUT, 'package.json'), JSON.stringify(pkg, null, 4));
fs.writeFileSync(path.join(OUT, 'LIES-MICH.txt'), [
  `${TITLE} - Windows-Version`, '='.repeat(TITLE.length + 18), '',
  'Starten: Doppelklick auf Game.exe.', '',
  'Steuerung: Pfeiltasten laufen, Shift rennen, Enter oder Leertaste reden/untersuchen, Esc Menue.',
  'Die Weltkarte liegt im Menue unter "Gegenstand".',
  'F4 schaltet zwischen Fenster und Vollbild um.',
  'Spielstaende landen im Unterordner www\\save.', '',
  'Windows fragt beim ersten Start eventuell nach (SmartScreen), weil die Datei',
  'nicht signiert ist: "Weitere Informationen" und dann "Trotzdem ausfuehren".', ''
].join('\r\n'));
let n = 0, total = 0;
(function count(dir) { for (const name of fs.readdirSync(dir)) { const p = path.join(dir, name), st = fs.statSync(p); if (st.isDirectory()) count(p); else { n++; total += st.size; } } })(OUT);
console.log(`Windows-Version: ${n} Dateien, ${(total / 1048576).toFixed(1)} MB in ${OUT}`);
if (missing.length) console.log('FEHLEN:', missing.join(', '));
