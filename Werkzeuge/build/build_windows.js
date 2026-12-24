// Baut die Windows-Version mit Game.exe (wie "Spiel verteilen" im RPG Maker MV), nur benutzte Dateien,
// Klaenge als unveraenderte Original-.ogg aus Projekt/audio (Loop-Tags bleiben). Startet nichts.
// Aufruf: node build_windows.js <Zielordner> [Titel]      (fehlt ein Klang, ein benutztes Bild oder data/WeltKlang.json, bricht der Build mit FEHLEN ab)
// Vorlage: "Das Haus am Moor"/Werkzeuge/house/build_windows.js
const fs = require('fs');
const path = require('path');
const { collect, SRC } = require('./assets');
const NWJS = process.env.RPGMAKER_MV_NWJS ? path.dirname(process.env.RPGMAKER_MV_NWJS) : 'E:/SteamLibrary/steamapps/common/RPG Maker MV/nwjs-win';
const NAME = JSON.parse(fs.readFileSync(path.join(__dirname, '../spielname.json'), 'utf8')); const OUT = process.argv[2] || path.join(__dirname, '../../Builds', `${NAME.dateiname}-${NAME.version}-Windows`);   // Spielname und Standard-Ausgabename: Werkzeuge/spielname.json
const TITLE = process.argv[3] || NAME.titel;
if (!OUT) throw new Error('Zielordner fehlt');
const WWW = path.join(OUT, 'www');
const A = collect();                                   // zuerst pruefen, dann den Zielordner leeren
if (A.fehlen.length) { console.log('FEHLEN:', A.fehlen.join(', ')); if (A.fehlen.hinweis) console.log(A.fehlen.hinweis); process.exit(1); }
fs.rmSync(OUT, { recursive: true, force: true });
fs.mkdirSync(WWW, { recursive: true });

// 1. Laufzeit kopieren (ohne deren package.json und leeren www-Ordner)
for (const name of fs.readdirSync(NWJS)) {
  if (name === 'package.json' || name === 'www') continue;
  fs.cpSync(path.join(NWJS, name), path.join(OUT, name), { recursive: true });
}
// 2. Spieldateien
const copy = rel => { const from = path.join(SRC, rel), to = path.join(WWW, rel); if (!fs.existsSync(from)) return false; fs.mkdirSync(path.dirname(to), { recursive: true }); fs.copyFileSync(from, to); return true; };
const copyDir = (rel, filter) => { for (const name of fs.readdirSync(path.join(SRC, rel))) { const r = path.join(rel, name); if (fs.statSync(path.join(SRC, r)).isDirectory()) copyDir(r, filter); else if (!filter || filter(name)) copy(r); } };
copyDir('js', n => n.endsWith('.js'));
for (const f of A.data) copy('data/' + f);
for (const rel of A.img) copy(rel);
const missing = [];
for (const [folder, names] of Object.entries(A.audio)) for (const n of names) if (!copy(`audio/${folder}/${n}.ogg`)) missing.push(`audio/${folder}/${n}.ogg`);
if (missing.length) { console.log('FEHLEN:', missing.join(', ')); process.exit(1); }
copy('icon/icon.png');
fs.cpSync(path.join(SRC, 'fonts'), path.join(WWW, 'fonts'), { recursive: true });
let index = fs.readFileSync(path.join(SRC, 'index.html'), 'utf8').replace(/<title>[^<]*<\/title>/, `<title>${TITLE}</title>`);
fs.writeFileSync(path.join(WWW, 'index.html'), index);
// nicht benutzte Plugins nicht mitnehmen (plugins.js unveraendert, die Dateien sind klein)
// 3. Startdatei fuer Game.exe
const pkg = JSON.parse(fs.readFileSync(path.join(SRC, 'package.json'), 'utf8'));
pkg.name = NAME.paket; pkg.main = 'www/index.html'; pkg.window.title = TITLE; pkg.window.icon = 'www/icon/icon.png';
fs.writeFileSync(path.join(OUT, 'package.json'), JSON.stringify(pkg, null, 4));
// LIES-MICH.txt: ueberall echte Umlaute, als UTF-8 mit BOM (\ufeff) und CRLF, damit der Windows-Editor sie richtig zeigt.
// Im Quelltext stehen Umlaute, Anfuehrungszeichen und Pfeil als \u-Zeichen, die Datei hier bleibt reines ASCII.
fs.writeFileSync(path.join(OUT, 'LIES-MICH.txt'), '\ufeff' + [
  `${TITLE} - Windows-Version`, '='.repeat(TITLE.length + 18), '',
  'Starten: Doppelklick auf Game.exe.', '',
  'Steuerung: Pfeiltasten laufen, Shift rennen, Enter oder Leertaste reden/untersuchen, Esc Men\u00fc.',
  'Die Weltkarte bekommst du von der \u00c4ltesten Berta in Lindenfeld.',
  'Danach findest du sie im Men\u00fc unter \u201eGegenstand\u201c \u2192 \u201eWichtiges\u201c.',
  'F4 schaltet zwischen Fenster und Vollbild um.',
  'Spielst\u00e4nde landen im Unterordner www\\save.', '',
  'Windows fragt beim ersten Start eventuell nach (SmartScreen), weil die Datei',
  'nicht signiert ist: \u201eWeitere Informationen\u201c und dann \u201eTrotzdem ausf\u00fchren\u201c.', '',
  // Rechtevermerk (Spezifikation 6.7, nach der MV-EULA; Ausnahme Weltkarte und "Programm" ergaenzt 15.12.2026)
  'Erstellt mit RPG Maker MV. Grafik, Musik und Kl\u00e4nge stammen aus dem RPG Maker MV',
  '(Standard-RTP und mitgelieferte Grundressourcen \u201eBaseResource\u201c) und sind unver\u00e4ndert',
  '\u00fcbernommen. Ausnahme: Die Weltkarte im Spiel und ihre Markierung',
  '(www\\img\\pictures\\Weltkarte.png und Markierung.png) zeichnen die Werkzeuge des Projekts,',
  'die Weltkarte verkleinert aus den RTP-Kacheln.',
  '\u00a9Gotcha Gotcha Games Inc./YOJI OJIMA 2015.',
  'RPG MAKER ist eine Marke der Gotcha Gotcha Games Inc.',
  'Wolken, Nebel, Lichtbahnen und der dunkle Rand in Dungeons (www\\img\\parallaxes) sind',
  'unver\u00e4nderte Bilder aus dem RPG-Maker-DLC \u201eParallax Resource Pack\u201c (BIT/O).',
  'Programm und Materialien des RPG Maker MV d\u00fcrfen nicht aus dem Spiel herausgel\u00f6st,',
  'ver\u00e4ndert oder anderweitig verwendet werden, auch nicht in eigenen Spielen.', ''
].join('\r\n'));
let n = 0, total = 0;
(function count(dir) { for (const name of fs.readdirSync(dir)) { const p = path.join(dir, name), st = fs.statSync(p); if (st.isDirectory()) count(p); else { n++; total += st.size; } } })(OUT);
console.log(`Windows-Version: ${n} Dateien, ${(total / 1048576).toFixed(1)} MB in ${OUT}`);
