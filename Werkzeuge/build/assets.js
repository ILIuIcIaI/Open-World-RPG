// Ermittelt alle Dateien, die das Spiel wirklich braucht (gemeinsam fuer alle Builds).
const fs = require('fs');
const path = require('path');
const SRC = 'C:/Claude/RPG Maker/RPG Maker MV/Open-World-RPG/Projekt';
const rd = (rel, enc) => fs.readFileSync(path.join(SRC, rel), enc);
const json = rel => JSON.parse(rd(rel, 'utf8'));
const exists = rel => fs.existsSync(path.join(SRC, rel));

function collect() {
  const sys = json('data/System.json');
  const infos = json('data/MapInfos.json');
  const mapIds = infos.filter(Boolean).map(m => m.id);
  const data = fs.readdirSync(path.join(SRC, 'data')).filter(f => f.endsWith('.json')).filter(f => { const m = f.match(/^Map(\d{3})\.json$/); return !m || mapIds.includes(+m[1]); });
  const img = new Set(), audio = { bgm: new Set(), bgs: new Set(), me: new Set(), se: new Set() };
  const addImg = (folder, name) => { if (name && exists(`img/${folder}/${name}.png`)) img.add(`img/${folder}/${name}.png`); };
  for (const f of fs.readdirSync(path.join(SRC, 'img/system'))) if (f.endsWith('.png')) img.add('img/system/' + f);
  for (const f of fs.readdirSync(path.join(SRC, 'img/characters'))) if (f.endsWith('.png')) img.add('img/characters/' + f);
  for (const f of fs.readdirSync(path.join(SRC, 'img/pictures'))) if (f.endsWith('.png')) img.add('img/pictures/' + f);
  const actors = json('data/Actors.json');
  for (const a of actors) if (a) { addImg('faces', a.faceName); addImg('sv_actors', a.battlerName); }
  const tilesets = json('data/Tilesets.json');
  const usedTs = new Set();
  const scan = list => (list || []).forEach(c => {
    const p = c.parameters && c.parameters[0];
    if (c.code === 101 && c.parameters[0]) addImg('faces', c.parameters[0]);
    if (c.code === 231) addImg('pictures', c.parameters[1]);
    if (c.code === 132 && p) audio.bgm.add(p.name);
    if (!p || typeof p !== 'object' || !p.name) return;
    if (c.code === 241) audio.bgm.add(p.name);
    if (c.code === 245) audio.bgs.add(p.name);
    if (c.code === 249) audio.me.add(p.name);
    if (c.code === 250) audio.se.add(p.name);
  });
  const battlebacks = new Set();
  for (const id of mapIds) {
    const m = json(`data/Map${String(id).padStart(3, '0')}.json`);
    usedTs.add(m.tilesetId);
    if (m.autoplayBgm && m.bgm.name) audio.bgm.add(m.bgm.name);
    if (m.autoplayBgs && m.bgs.name) audio.bgs.add(m.bgs.name);
    if (m.parallaxName) addImg('parallaxes', m.parallaxName);
    if (m.specifyBattleback) { battlebacks.add('1/' + m.battleback1Name); battlebacks.add('2/' + m.battleback2Name); }
    for (const e of m.events) if (e) e.pages.forEach(pg => scan(pg.list));
  }
  for (const ce of json('data/CommonEvents.json')) if (ce) scan(ce.list);
  for (const t of json('data/Troops.json')) if (t) t.pages.forEach(pg => scan(pg.list));
  for (const t of usedTs) for (const n of tilesets[t].tilesetNames) addImg('tilesets', n);
  addImg('titles1', sys.title1Name); addImg('titles2', sys.title2Name);
  // Kampfhintergruende: Plugin-Tabelle + Karten
  const kh = rd('js/plugins/WeltKampfhintergrund.js', 'utf8');
  for (const m of kh.matchAll(/\['([A-Za-z0-9]+)', '([A-Za-z0-9]+)'\]/g)) { battlebacks.add('1/' + m[1]); battlebacks.add('2/' + m[2]); }
  for (const b of battlebacks) addImg('battlebacks' + b[0], b.slice(2));
  // Gegnerbilder aus den Gruppen
  const enemies = json('data/Enemies.json');
  for (const t of json('data/Troops.json')) if (t) for (const m of t.members) { const e = enemies[m.enemyId]; if (e) addImg(sys.optSideView ? 'sv_enemies' : 'enemies', e.battlerName); }
  // Animationen aus Faehigkeiten, Gegenstaenden, Waffen + deren Klaenge
  const anims = json('data/Animations.json'), animIds = new Set([1]);
  for (const s of json('data/Skills.json')) if (s && s.animationId > 0) animIds.add(s.animationId);
  for (const s of json('data/Items.json')) if (s && s.animationId > 0) animIds.add(s.animationId);
  for (const w of json('data/Weapons.json')) if (w && w.animationId > 0) animIds.add(w.animationId);
  for (const t of json('data/Troops.json')) if (t) t.pages.forEach(pg => (pg.list || []).forEach(c => { if (c.code === 337 || c.code === 212) animIds.add(c.parameters[1]); }));
  for (const id of mapIds) { const m = json(`data/Map${String(id).padStart(3, '0')}.json`); for (const e of m.events) if (e) e.pages.forEach(pg => pg.list.forEach(c => { if (c.code === 212) animIds.add(c.parameters[1]); })); }
  for (const id of animIds) { const a = anims[id]; if (!a) continue; addImg('animations', a.animation1Name); addImg('animations', a.animation2Name); for (const t of a.timings) if (t.se && t.se.name) audio.se.add(t.se.name); }
  // System-Klaenge und -Musik
  audio.bgm.add(sys.titleBgm.name); audio.bgm.add(sys.battleBgm.name);
  audio.me.add(sys.victoryMe.name); audio.me.add(sys.defeatMe.name); audio.me.add(sys.gameoverMe.name);
  for (const v of ['boat', 'ship', 'airship']) if (sys[v] && sys[v].bgm && sys[v].bgm.name) audio.bgm.add(sys[v].bgm.name);
  sys.sounds.forEach(s => s && s.name && audio.se.add(s.name));
  for (const k of Object.keys(audio)) audio[k].delete('');
  // Plugins
  const pluginsJs = rd('js/plugins.js', 'utf8');
  const plugins = JSON.parse(pluginsJs.slice(pluginsJs.indexOf('['), pluginsJs.lastIndexOf(']') + 1));
  return { SRC, sys, data, img: [...img], audio, plugins: plugins.filter(p => p.status), mapIds };
}
module.exports = { collect, SRC };
