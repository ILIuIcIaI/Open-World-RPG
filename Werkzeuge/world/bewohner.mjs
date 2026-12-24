// Bewohner der Wohnhaeuser und Gassenfiguren (Fundstuecke, Update v0.2). town_plans3.mjs ruft das ueber homesFor und laneNpcs auf.
// Vorher: Name und Figur passten oft nicht (in Lindenfeld bei allen Bewohnern, z. B. Hanna auf dem Jungen,
// "Mein Mann ist Fuhrmann" bei Otto), und im selben Ort gab es Namen doppelt (zwei Gassenfiguren "Kurt",
// Bewohner "Hinrich Kutscher" neben "Stallmeister Hinrich").
// Jetzt: Bewohner behalten Haus, Nachnamen und Satz. Der Vorname bleibt, wenn er im Ort frei ist und zum Satz passt,
// die Figur kommt wie bisher aus dem Vorrat des Volkes, aber mit passendem Geschlecht.
// Gassenfiguren behalten Figur, Platz und Satz und bekommen einen freien Vornamen, der zur Figur passt.

// Geschlecht der RTP-Figuren nach ihren Gesichtern (img/faces/PeopleN.png): m, w oder ? (passt zu beidem)
const FIGUR = { People1: 'mwmwmwmw', People2: 'wmwmmwmw', People3: 'mwmwmmmm', People4: '?wmwmwmw', Evil: 'mm????ww' };

// weitere Vornamen je Volk (die zwoelf aus FOLK reichen nicht fuer Bewohner und Gassen ohne Doppelungen)
const MEHR = {
  gruen: { w: ['Marie', 'Lotte', 'Anni', 'Klara', 'Erna', 'Gerda'], m: ['Hans', 'Fritz', 'Jakob', 'Willi', 'Heinrich', 'Georg'] },
  meer: { w: ['Antje', 'Frauke', 'Swantje', 'Hilke', 'Kea', 'Tomke'], m: ['Jan', 'Keno', 'Momme', 'Arne', 'Ocke', 'Sönke'] },
  wald: { w: ['Myrte', 'Kamille', 'Lärche', 'Mistel', 'Schlehe', 'Malve'], m: ['Dorn', 'Ginster', 'Holm', 'Wacholder', 'Kastan', 'Moosbart'] },
  berg: { w: ['Dagna', 'Helga', 'Sigrid', 'Brunhild', 'Gerdis', 'Thyra'], m: ['Grom', 'Knut', 'Harald', 'Barek', 'Dorgar', 'Hrok'] },
  sand: { w: ['Yasmin', 'Dalia', 'Farida', 'Lina', 'Rana', 'Aylin'], m: ['Karim', 'Malik', 'Nabil', 'Sami', 'Faris', 'Idris'] },
  nord: { w: ['Astrid', 'Inga', 'Solveig', 'Thora', 'Gudrun', 'Liv'], m: ['Leif', 'Sven', 'Gunnar', 'Erik', 'Ivar', 'Knud'] },
  moor: { w: ['Quappe', 'Seerose', 'Morla', 'Plätscha', 'Schlamma', 'Wasserlinse'], m: ['Molch', 'Tümpel', 'Blubbo', 'Gluck', 'Modder', 'Brack'] },
  kreuz: { w: ['Gertrud', 'Margret', 'Helene', 'Liesel', 'Irmgard', 'Dorothea'], m: ['Konrad', 'Veit', 'Albrecht', 'Ruprecht', 'Kaspar', 'Ludwig'] }
};
// Geschlecht der Vornamen aus FOLK (nicht genannte gelten als ?, etwa Glibb oder Quaki im Moor)
const WEIBLICH = ['Hanna', 'Liese', 'Greta', 'Frieda', 'Rosa', 'Ida', 'Gesa', 'Ebba', 'Wiebke', 'Imke', 'Rieke', 'Linde', 'Mispel', 'Erle', 'Farna', 'Hasel',
  'Weide', 'Ilse', 'Eibe', 'Grida', 'Rauna', 'Kira', 'Hilde', 'Varga', 'Amira', 'Safa', 'Nura', 'Leyla', 'Samira', 'Zarah', 'Hild', 'Freya', 'Runa', 'Sigrun',
  'Ylva', 'Oda', 'Mudda', 'Brakwa', 'Molla', 'Linse', 'Agathe', 'Martha', 'Hanne'];
const MAENNLICH = ['Kurt', 'Otto', 'Paul', 'Emil', 'Karl', 'Bernd', 'Harm', 'Fiete', 'Jasper', 'Tjark', 'Onno', 'Folke', 'Hauke', 'Ahorn', 'Birk', 'Tann', 'Lorin',
  'Bolt', 'Funk', 'Thrak', 'Durin', 'Gorm', 'Ulf', 'Bror', 'Kadir', 'Tarek', 'Omar', 'Yusuf', 'Hamid', 'Rasim', 'Ulrik', 'Halvar', 'Eske', 'Bjarne', 'Ragnar',
  'Torvald', 'Rohr', 'Schlick', 'Kröt', 'Wendelin', 'Matz', 'Ole', 'Gregor', 'Ebert', 'Lukas', 'Ansgar', 'Hinrich', 'Bo'];
// Vornamen der festen Figuren je Ort (Wirt, Laden, Schmiede, Gaeste, Aelteste, Geschenkfiguren), damit niemand gleich heisst
const ROLLEN = {
  gruen: ['Hilde', 'Anton', 'Bodo', 'Elsa', 'Berta', 'Ilka', 'Ole'], kreuz: ['Martha', 'Ebert', 'Gregor', 'Hanne', 'Lukas', 'Hinrich'],
  meer: ['Kalle', 'Wenke', 'Jaan', 'Piet', 'Oskar', 'Bente'], wald: ['Farna', 'Ilse', 'Lorin', 'Eiba', 'Birk'],
  sand: ['Hamid', 'Zarah', 'Rasim', 'Omar', 'Leyla'], nord: ['Sigrun', 'Ragnar', 'Bjarne', 'Runa', 'Torvald'],
  berg: ['Gorm', 'Hilde', 'Durin', 'Varga', 'Thrak'], moor: ['Unke', 'Molla', 'Kröt', 'Schlick', 'Brakwa']
};
const GEFAEHRTEN = ['Jorin', 'Selva', 'Brakka', 'Mira', 'Fenn', 'Morvak'];

const GW = new Set([...WEIBLICH, ...Object.values(MEHR).flatMap(v => v.w)]), GM = new Set([...MAENNLICH, ...Object.values(MEHR).flatMap(v => v.m)]);
export const geschlechtName = n => GW.has(n) ? 'w' : GM.has(n) ? 'm' : '?';
export const geschlechtFigur = img => (FIGUR[img.name] || '')[img.index] || '?';
const passt = (a, b) => a === '?' || b === '?' || a === b;
// gleich oder zum Verwechseln aehnlich (Birk/Birke, Eibe/Eiba, Lind/Linde)
const aehnlich = (a, b) => { a = a.toLowerCase(); b = b.toLowerCase(); return a === b || a.startsWith(b) || b.startsWith(a) || (a.length === b.length && a.slice(0, 3) === b.slice(0, 3)); };
// Saetze, die nur zu einer Frau bzw. einem Mann passen
const satzGeschlecht = lines => lines.some(l => /\bMein Mann\b/.test(l)) ? 'w' : lines.some(l => /\bMeine Frau\b/.test(l)) ? 'm' : '?';
const kandidaten = (folk, F, start) => [...F.first.slice(start), ...F.first.slice(0, start), ...(MEHR[folk] ? [...MEHR[folk].w, ...MEHR[folk].m] : [])];

const VERGEBEN = {};   // je Volk: vergebene Vornamen und Nachnamen der Haeuser (homesFor laeuft vor laneNpcs)

export function bewohnerHaeuser(folk, F, n) {
  const nachnamen = Array.from({ length: n }, (_, k) => F.sur[k % F.sur.length]);
  const used = new Set([...(ROLLEN[folk] || []), ...GEFAEHRTEN]);
  const frei = (name, sg) => passt(sg, geschlechtName(name)) && ![...used].some(u => aehnlich(u, name)) && !nachnamen.some(s => aehnlich(s, name));
  const plan = Array.from({ length: n }, (_, k) => ({ k, sur: nachnamen[k], lines: F.lines[k % F.lines.length], first: F.first[(k * 5) % F.first.length] }));
  for (const p of plan) { p.sg = satzGeschlecht(p.lines); p.fest = frei(p.first, p.sg); if (p.fest) used.add(p.first); }
  for (const p of plan) if (!p.fest) {
    const c = kandidaten(folk, F, (F.first.indexOf(p.first) + 1) % F.first.length).find(x => frei(x, p.sg));
    if (c) p.first = c; else console.log(`  WARNUNG bewohner.mjs: kein freier Vorname für Haus ${p.sur} (${folk})`);
    used.add(p.first);
  }
  for (const p of plan) {
    const want = geschlechtName(p.first) !== '?' ? geschlechtName(p.first) : p.sg;
    p.img = F.img[p.k % F.img.length];
    if (!passt(geschlechtFigur(p.img), want)) {
      const c = Array.from({ length: F.img.length - 1 }, (_, j) => F.img[(p.k + 1 + j) % F.img.length]).find(i => passt(geschlechtFigur(i), want));
      if (c) p.img = c; else console.log(`  WARNUNG bewohner.mjs: keine passende Figur für ${p.first} ${p.sur}`);
    }
  }
  VERGEBEN[folk] = { used, nachnamen };
  return plan.map(p => ({ name: `Haus ${p.sur}`, npc: [`${p.first} ${p.sur}`, p.img, p.lines] }));
}

export function gassenNamen(folk, F, n) {
  const v = VERGEBEN[folk] || { used: new Set([...(ROLLEN[folk] || []), ...GEFAEHRTEN]), nachnamen: [] };
  const out = [];
  for (let k = 0; k < n; k++) {
    const img = F.img[(k + 2) % F.img.length], lines = F.lines[(k + 5) % F.lines.length], start = (k * 3 + 1) % F.first.length;
    const g = geschlechtFigur(img), sg = satzGeschlecht(lines);
    const name = kandidaten(folk, F, start).find(x => passt(g, geschlechtName(x)) && passt(sg, geschlechtName(x))
      && ![...v.used].some(u => aehnlich(u, x)) && !v.nachnamen.some(s => aehnlich(s, x)));
    if (!name) console.log(`  WARNUNG bewohner.mjs: kein freier Vorname für Gassenfigur ${k} (${folk})`);
    v.used.add(name || F.first[start]);
    out.push({ name: name || F.first[start], img, lines });
  }
  return out;
}
