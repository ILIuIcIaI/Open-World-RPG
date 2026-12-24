// Dichtere, volkstypische Ausstattung einzelner Orte (Frostwacht, Möwenkap). Läuft in towns.mjs nach P.decorate
// und vor pruneFinds, mit eigenem Zufall je Ort: Häuser, Wege, Funde und alles Übrige des Dorfes bleiben wie bisher,
// die übrigen Orte merken davon nichts.
// Regeln (Update v0.2 Punkt 1, Hitboxen):
//  - nur Kacheln aus Outside_B/C und A2, keine neuen Ereignisse (die Ereignis-IDs der Teilkarten und damit alte
//    Spielstände bleiben gültig); vorhandene Tiere dürfen umziehen (dieselben Ereignisse in derselben Reihenfolge)
//  - nichts auf Wegen, vor Türen, vor Marktständen oder direkt neben Ereignissen (Figuren, Funde, Schilder, Tiere)
//  - keine neue Engstelle und keine neue Sackgasse: ein freies Nachbarfeld wird in keiner Achse neu eingeklemmt und
//    behält mindestens zwei freie Nachbarn; was vorher zusammenhing, hängt über eine Umgehung weiter zusammen
//  - nichts Sperrendes neben begehbaren Feldern außerhalb des Ortes (Steg, Wildnis): die Truhenverteilung der Wildnis
//    zählt erreichbare Nachbarfelder (content.mjs rng(777)); keine Brunnen 75/147 und kein Feuer 83/84 (klang.mjs)
import { A, B, C, rng } from './lib.mjs';
import { loadFlags } from './reach.mjs';

let FLAGS = null;
const N4 = [[1, 0], [-1, 0], [0, 1], [0, -1]];
const N8 = [...N4, [1, 1], [1, -1], [-1, 1], [-1, -1]];
const NAH = [[1, 0], [-1, 0], [0, 1], [0, -1], [2, 0], [-2, 0], [0, 2], [0, -2]];   // Nahfelder einer Figur (content.mjs)
const kindOf = id => (id >= 2048 && id < 8192 ? Math.floor((id - 2048) / 48) : -1);
const ZAUN = new Set([22, 38, 46]);   // A2-Zäune der Orte (Holz, Stein, Palisade; town_plans*.mjs fence)
const K = (x, y) => x + ',' + y;
const XY = k => k.split(',').map(Number);
// Tiere bleiben an ihrem Platz: umschauen und hüpfen (wie Hunde und Katzen in town_cozy.mjs)
const LEASH = [{ code: 24, parameters: [] }, { code: 15, parameters: [50] }, { code: 24, parameters: [] }, { code: 15, parameters: [80] }, { code: 14, parameters: [0, 0] }, { code: 15, parameters: [60] }];
// Versätze nach Abstand sortiert (Suche rund um einen Anker, feste Reihenfolge)
const RING = []; for (let dy = -10; dy <= 10; dy++) for (let dx = -10; dx <= 10; dx++) RING.push([dx, dy]);
RING.sort((a, b) => Math.hypot(...a) - Math.hypot(...b) || a[1] - b[1] || a[0] - b[0]);

class Ausstatter {
  constructor(P, seed) {
    FLAGS ||= loadFlags(2);
    this.P = P; this.ctx = P.ctx; this.st = P.st; this.r = rng(seed); this.R = P.t.r;
    this.zahl = {}; this.haupt = new Set(); this.hauptListe = []; this.start = [0, 0]; this.schutz = new Set();
    // Ereignisse im Ort (lokal); für die Prüfungen sperrt jedes Ereignis sein Feld (wie in content.mjs)
    this.ev = new Map();
    for (const e of P.w.events) {
      if (!e) continue;
      const x = e.x - P.ox, y = e.y - P.oy; if (Math.abs(x) > this.R + 8 || Math.abs(y) > this.R + 8) continue;
      if (!this.ev.has(K(x, y))) this.ev.set(K(x, y), []);
      this.ev.get(K(x, y)).push(e);
    }
    // frei zu halten: vor jeder Tür das Feld davor und die Felder daneben (zwei Reihen), vor Marktständen die Kundenreihe
    this.freiHalten = new Set();
    for (const [k, es] of this.ev) if (es.some(e => / Tür$/.test(e.name))) { const [dx, dy] = XY(k); for (let yy = dy + 1; yy <= dy + 2; yy++) for (let xx = dx - 1; xx <= dx + 1; xx++) this.freiHalten.add(K(xx, yy)); }
    for (let y = -this.R; y <= this.R; y++) for (let x = -this.R; x <= this.R; x++) if ([this.g(x, y, 2), this.g(x, y, 3)].includes(220)) for (let a = -1; a <= 4; a++) this.freiHalten.add(K(x + a, y + 1));
    // Kleinigkeiten vor dem Release (15.12.2026): Gehegetore wie Türen (Torgang samt Feld davor, davor die Felder daneben,
    // zwei Reihen) und an jedem Wegende die zwei Felder in Verlängerung des Weges (dort stand eine Kiste quer vor dem Strand)
    for (const k of P.torGang || []) this.freiHalten.add(k);
    for (const [gx, gy] of P.tore || []) for (let yy = gy + 1; yy <= gy + 2; yy++) for (let xx = gx - 1; xx <= gx + 1; xx++) this.freiHalten.add(K(xx, yy));
    const m = this.R + 8;
    for (let y = -m; y <= m; y++) for (let x = -m; x <= m; x++) {
      if (!this.weg(x, y)) continue;
      const nb = N4.filter(([a, b]) => this.weg(x + a, y + b));
      if (nb.length !== 1) continue;
      const [a, b] = nb[0];
      for (const s of [1, 2]) { if (this.weg(x - a * s, y - b * s)) break; this.freiHalten.add(K(x - a * s, y - b * s)); }
    }
  }
  i(x, y) { return this.P.i(x, y); }
  g(x, y, z) { return this.P.g(x, y, z); }
  wahl(a) { return a[Math.floor(this.r() * a.length)]; }
  zaehle(was, n = 1) { this.zahl[was] = (this.zahl[was] || 0) + n; }
  // Kacheln in mindestens eine Richtung begehbar (wie MV checkPassage: Ebenen 3..0, Sternkacheln übersprungen)
  kachelFrei(x, y) {
    for (const bit of [1, 2, 4, 8]) for (let z = 3; z >= 0; z--) { const id = this.g(x, y, z); if (!id) continue; const f = FLAGS[id] || 0; if (f & 0x10) continue; if ((f & bit) === 0) return true; break; }
    return false;
  }
  frei(x, y, zu) { const k = K(x, y); return !(zu && zu.has(k)) && !this.ev.has(k) && this.kachelFrei(x, y); }
  weg(x, y) { return !!this.ctx.ROAD[this.i(x, y)] || [this.st.lane, this.st.plaza, 43].includes(kindOf(this.g(x, y, 1))); }
  haus(x, y) { const g = this.g(x, y, 0); return g >= 4352 && g < 5888; }
  klippe(x, y) { const k = kindOf(this.g(x, y, 0)); return k >= 80 && Math.floor((k - 80) / 8) % 2 === 1; }
  weich(id) { const f = FLAGS[id] || 0; return id > 0 && id < 1024 && !(f & 0x10) && (f & 0x0f) === 0; }
  // freier Boden: im Ort, trocken, kein Haus/Zaun/Weg auf Ebene 1, nichts belegt, kein Ereignis, nicht frei zu halten;
  // weiche Deko (Gras, Blumen, Steinchen) darf ersetzt werden, wenn weichOk
  boden(x, y, weichOk = true) {
    const i = this.i(x, y), c = this.ctx, k = K(x, y);
    if (!c.TOWN[i] || c.WALLK[i] || c.L[i] !== this.P.t.level || this.P.wet(x, y) || this.haus(x, y) || this.klippe(x, y)) return false;
    if (this.g(x, y, 1) || this.P.occupied.has(k) || c.OCC[i] || this.ev.has(k) || this.freiHalten.has(k) || this.schutz.has(k)) return false;
    for (const z of [2, 3]) { const id = this.g(x, y, z); if (id && !(weichOk && this.weich(id))) return false; }
    return this.kachelFrei(x, y);
  }
  randOk(x, y, randFrei) { return N8.every(([a, b]) => this.ctx.TOWN[this.i(x + a, y + b)] || !this.kachelFrei(x + a, y + b) || !!(randFrei && randFrei.has(K(x + a, y + b)))); }
  nebenEreignis(x, y, nurTiere = false) { return N4.some(([a, b]) => (this.ev.get(K(x + a, y + b)) || []).some(e => !(nurTiere && e.name === 'Tier'))); }
  // Dürfen diese Felder gesperrt werden? ausnahme: freie Felder ohne Engstellen-/Sackgassenregel (Innenfläche eines Hofs);
  // tierNah: Tiere daneben sind erlaubt; randFrei: begehbare Felder außerhalb des Orts, die daneben liegen dürfen (Stegdielen)
  sperrbar(zellen, { ausnahme = new Set(), tierNah = false, weichOk = true, randFrei = null } = {}) {
    const neu = new Set(zellen.map(([x, y]) => K(x, y)));
    for (const [x, y] of zellen) if (!this.boden(x, y, weichOk) || this.weg(x, y) || !this.randOk(x, y, randFrei) || this.nebenEreignis(x, y, tierNah)) return false;
    const rand = new Map();
    for (const [x, y] of zellen) for (const [a, b] of N8) { const k = K(x + a, y + b); if (!neu.has(k) && this.frei(x + a, y + b)) rand.set(k, [x + a, y + b]); }
    const eng = (x, y, a, b, zu) => !this.frei(x + a, y + b, zu) && !this.frei(x - a, y - b, zu);
    for (const [k, [x, y]] of rand) {
      if (ausnahme.has(k) || !N4.some(([a, b]) => neu.has(K(x + a, y + b)))) continue;
      for (const [a, b] of [[1, 0], [0, 1]]) if (eng(x, y, a, b, neu) && !eng(x, y, a, b, null)) return false;   // neue Enge
      const nV = N4.filter(([a, b]) => this.frei(x + a, y + b)).length, nN = N4.filter(([a, b]) => this.frei(x + a, y + b, neu)).length;
      if (nN < 2 && nN < nV) return false;
    }
    // Umgehung im Fenster (Rahmen der neuen Sperren plus 7 Felder): was vorher zusammenhing, hängt weiter zusammen
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    for (const [x, y] of zellen) { x0 = Math.min(x0, x - 7); y0 = Math.min(y0, y - 7); x1 = Math.max(x1, x + 7); y1 = Math.max(y1, y + 7); }
    const teile = zu => {
      const lab = new Map(); let n = 0;
      for (const [k, [sx, sy]] of rand) {
        if (lab.has(k)) continue; n++; lab.set(k, n); const q = [[sx, sy]];
        while (q.length) { const [x, y] = q.pop(); for (const [a, b] of N4) { const nx = x + a, ny = y + b, nk = K(nx, ny);
          if (lab.has(nk) || nx < x0 || nx > x1 || ny < y0 || ny > y1 || !this.frei(nx, ny, zu)) continue; lab.set(nk, n); q.push([nx, ny]); } }
      }
      return lab;
    };
    const vor = teile(null), nach = teile(neu), paar = new Map();
    for (const k of rand.keys()) { const a = vor.get(k), b = nach.get(k); if (paar.has(a) && paar.get(a) !== b) return false; paar.set(a, b); }
    return true;
  }
  weichWeg(x, y) { for (const z of [2, 3]) { const t = this.g(x, y, z); if (t && this.weich(t)) this.P.s(x, y, z, 0); } }
  setze(x, y, id) { this.weichWeg(x, y); this.P.s(x, y, this.g(x, y, 2) ? 3 : 2, id); this.P.mark(x, y); }
  // ein sperrendes Objekt, falls erlaubt
  objekt(x, y, id, was, opt) { if (!this.sperrbar([[x, y]], opt)) return false; this.setze(x, y, id); this.zaehle(was); return true; }
  // mehrere Felder auf einmal (Gruppe aus Kisten und Fässern, Zaunstück): alle oder keins
  gruppe(teile, was, opt) {
    if (!this.sperrbar(teile.map(t => [t[0], t[1]]), opt)) return false;
    for (const [x, y, id, art] of teile) { if (art === 'zaun') { this.weichWeg(x, y); this.P.s(x, y, 1, id); this.P.mark(x, y); } else this.setze(x, y, id); }
    this.zaehle(was, teile.length); return true;
  }
  // Reihenfolge mischen (eigener Zufall)
  mische(a) { for (let k = a.length - 1; k > 0; k--) { const j = Math.floor(this.r() * (k + 1)); [a[k], a[j]] = [a[j], a[k]]; } return a; }
  // Gruppen nach Formen ([dx, dy, Kachel]) auf die Ankerfelder streuen, Mindestabstand zwischen den Ankern;
  // ohneWeg: im Rahmen der Gruppe plus einem Feld liegt kein Weg (Gruppen stehen frei, Wegränder bleiben sauber)
  streue(anker, formen, { max, abstand, was, ohneWeg = true, opt } = {}) {
    const gesetzt = [];
    for (const [x, y] of anker) {
      if (gesetzt.length >= max) break;
      if (gesetzt.some(([a, b]) => Math.hypot(a - x, b - y) < abstand)) continue;
      const teile = this.wahl(formen).map(([dx, dy, id]) => [x + dx, y + dy, B(id)]);
      if (ohneWeg && teile.some(([tx, ty]) => N8.some(([a, b]) => this.weg(tx + a, ty + b) || this.ev.has(K(tx + a, ty + b))))) continue;
      if (this.gruppe(teile, was, opt)) gesetzt.push([x, y]);
    }
    return gesetzt;
  }
  // begehbare Kleinigkeit (Gras, Steinchen, Blumen): nur auf leerem Boden, nicht auf Wegen
  klein(x, y, id, was) { if (!this.boden(x, y, false) || this.weg(x, y)) return false; this.P.s(x, y, 2, id); this.zaehle(was); return true; }
  // Zaun (A2-Zaunkacheln der Orte auf Ebene 1) und Lücke darin (Tor): links und rechts oder oben und unten Zaun
  zaun(x, y) { return ZAUN.has(kindOf(this.g(x, y, 1))); }
  zaunLuecke(x, y) { return !this.zaun(x, y) && ((this.zaun(x - 1, y) && this.zaun(x + 1, y)) || (this.zaun(x, y - 1) && this.zaun(x, y + 1))); }
  // Laterne: Fuß sperrt, Mittelteil und Kopf darüber sind Sternkacheln (über den Figuren, begehbar); beide nie über einem
  // frei zu haltenden Feld (Tür, Tor, Wegende) oder in einer Zaunlücke (Kleinigkeiten vor dem Release: Laterne im Hühnertor)
  laterne(x, y, [kopf, mitte, fuss], opt) {
    for (const dy of [1, 2]) {
      const yy = y - dy, k1 = this.g(x, yy, 1);
      if (!this.ctx.TOWN[this.i(x, yy)] || this.haus(x, yy) || this.klippe(x, yy) || this.P.wet(x, yy) || this.g(x, yy, 2) || this.g(x, yy, 3) || this.ev.has(K(x, yy)) || this.schutz.has(K(x, yy))) return false;
      if (this.freiHalten.has(K(x, yy)) || this.zaunLuecke(x, yy)) return false;
      if (k1 && ![this.st.lane, this.st.plaza].includes(kindOf(k1))) return false;
    }
    if (!this.sperrbar([[x, y]], opt)) return false;
    this.setze(x, y, fuss); this.P.s(x, y - 1, 2, mitte); this.P.s(x, y - 2, 2, kopf); this.zaehle('Laterne'); return true;
  }
  // Wandschmuck (Banner): nur auf Hauswänden (A3-Wand), Ebene 2 frei; Wände sperren ohnehin
  wand(x, y, id) { const k = kindOf(this.g(x, y, 0)); if (!(k >= 48 && k < 80 && Math.floor((k - 48) / 8) % 2 === 1) || this.g(x, y, 2) || this.g(x, y, 3) || this.ev.has(K(x, y))) return false; this.P.s(x, y, 2, id); return true; }
  // Hauptwege: kürzeste Wege über Dorfweg und Platz von der Ortsmitte zu den Türen der Hauptgebäude
  // (gleiche Rechnung wie die Abstandsmessung: Breitensuche, Nachbarn rechts, links, unten, oben, Ausschnitt ±(r+6))
  hauptwege(schluessel) {
    const P = this.P, B_ = (P.cozy && P.cozy.B_) || {}, arten = [this.st.lane, this.st.plaza], max = this.R + 6;
    const istWeg = (x, y) => Math.abs(x) <= max && Math.abs(y) <= max && arten.includes(kindOf(this.g(x, y, 1)));
    if (!istWeg(0, 0)) { console.log(`  WARNUNG ${P.t.name}: Ortsmitte liegt auf keinem Weg`); this.start = RING.find(([x, y]) => istWeg(x, y)) || [0, 0]; }
    const [sx, sy] = this.start, prev = new Map([[K(sx, sy), null]]), q = [[sx, sy]];
    for (let h = 0; h < q.length; h++) { const [x, y] = q[h]; for (const [a, b] of N4) { const nx = x + a, ny = y + b, k = K(nx, ny); if (prev.has(k) || !istWeg(nx, ny)) continue; prev.set(k, K(x, y)); q.push([nx, ny]); } }
    for (const s of schluessel) {
      const H = B_[s]; if (!H) { console.log(`  WARNUNG ${P.t.name}: Hauptgebäude ${s} fehlt`); continue; }
      const z = K(H.outX, H.outY); if (!prev.has(z)) { console.log(`  WARNUNG ${P.t.name}: ${H.name} nicht über Wege erreichbar`); continue; }
      for (let k = z; k; k = prev.get(k)) this.haupt.add(k);
    }
    this.hauptListe = [...this.haupt].map(XY);
    return this.haupt;
  }
  abstandHaupt(x, y) { let d = Infinity; for (const [a, b] of this.hauptListe) d = Math.min(d, Math.hypot(a - x, b - y)); return d; }
  // Suche rund um einen Anker: erstes Feld (nach Abstand), das pruefe() erfüllt
  suche(ax, ay, maxR, pruefe) { for (const [dx, dy] of RING) { if (Math.hypot(dx, dy) > maxR) break; if (pruefe(ax + dx, ay + dy)) return [ax + dx, ay + dy]; } return null; }
  tiere() {
    const P = this.P;
    return P.w.events.filter(e => e && e.name === 'Tier' && Math.abs(e.x - P.ox) <= this.R + 8 && Math.abs(e.y - P.oy) <= this.R + 8)
      .map(e => ({ e, art: ['hund', 'katze', 'huhn', 'pferd'][e.pages[0].image.characterIndex], x: e.x - P.ox, y: e.y - P.oy }));
  }
  // vorhandenes Tier-Ereignis an ein neues Feld (gleiches Ereignis, gleiche Reihenfolge); leine: an der Stelle bleiben
  zieheUm(t, x, y, leine) {
    const P = this.P, alt = K(t.x, t.y), rest = (this.ev.get(alt) || []).filter(e => e !== t.e);
    if (rest.length) this.ev.set(alt, rest); else this.ev.delete(alt);
    if (!rest.length && this.kachelFrei(t.x, t.y)) { P.occupied.delete(alt); this.ctx.OCC[this.i(t.x, t.y)] = 0; }
    this.weichWeg(x, y);
    t.e.x = P.ox + x; t.e.y = P.oy + y; t.x = x; t.y = y;
    this.ev.set(K(x, y), [...(this.ev.get(K(x, y)) || []), t.e]); P.mark(x, y);
    if (leine) for (const pg of t.e.pages) { pg.moveType = 3; pg.moveRoute = { list: [...LEASH.map(c => ({ code: c.code, parameters: [...c.parameters] })), { code: 0, parameters: [] }], repeat: true, skippable: true, wait: false }; }
    this.zaehle('Tier umgesetzt');
  }
  // Ereignisse ohne erreichbares Nachbarfeld (Türen: Feld davor), Breitensuche vom Startfeld der Hauptwege
  unerreichbar() {
    const m = this.R + 8, seen = new Set([K(...this.start)]), q = [this.start];
    while (q.length) { const [x, y] = q.pop(); for (const [a, b] of N4) { const nx = x + a, ny = y + b, k = K(nx, ny); if (seen.has(k) || Math.abs(nx) > m || Math.abs(ny) > m || !this.frei(nx, ny)) continue; seen.add(k); q.push([nx, ny]); } }
    const out = new Set();
    for (const [k, es] of this.ev) {
      const [x, y] = XY(k);
      for (const e of es) {
        const ok = / Tür$/.test(e.name) ? seen.has(K(x, y + 1)) : N4.some(([a, b]) => seen.has(K(x + a, y + b)));
        if (!ok) out.add(e);
      }
    }
    return out;
  }
  // content.mjs (afterShape) rückt später Gesprächsfiguren, neben denen kein erreichbares Feld liegt (Abstand 1 oder 2
  // in den vier Richtungen), auf das erste freie Feld ringsum. Gleiche Rechnung hier im Ort: je Figur nah (bleibt
  // stehen) oder Ring und Ziel der Suche.
  figurenSuche() {
    const m = this.R + 8, seen = new Set([K(...this.start)]), q = [this.start];
    while (q.length) { const [x, y] = q.pop(); for (const [a, b] of N4) { const nx = x + a, ny = y + b, k = K(nx, ny); if (seen.has(k) || Math.abs(nx) > m || Math.abs(ny) > m || !this.frei(nx, ny)) continue; seen.add(k); q.push([nx, ny]); } }
    const reach = (x, y) => seen.has(K(x, y));
    const open = (x, y) => reach(x, y) && !this.ev.has(K(x, y)) && N4.every(([a, b]) => reach(x + a, y + b) && !this.ev.has(K(x + a, y + b))) && !this.g(x, y, 2);
    const talk = e => e.pages[0] && e.pages[0].trigger === 0 && e.pages[0].list.some(c => c.code === 101)
      && !/^(Truhe|Gegner|Tier|Fund|Schild|Gedenkstein|Gräber|Boot)$/.test(e.name) && !/Tür$/.test(e.name);
    const out = new Map();
    for (const [k, es] of this.ev) for (const e of es) {
      if (!talk(e)) continue;
      const [x, y] = XY(k);
      if (NAH.some(([a, b]) => reach(x + a, y + b))) { out.set(e, { x, y, nah: true }); continue; }
      let ring = 0, ziel = null;
      for (let r2 = 1; r2 <= 40 && !ziel; r2++) for (let dy = -r2; dy <= r2 && !ziel; dy++) for (let dx = -r2; dx <= r2; dx++) {
        if (Math.max(Math.abs(dx), Math.abs(dy)) === r2 && open(x + dx, y + dy)) { ring = r2; ziel = K(x + dx, y + dy); break; }
      }
      out.set(e, { x, y, nah: false, ring, ziel });
    }
    return out;
  }
  // Damit dabei alles wie bisher ausgeht: die Nahfelder jeder Figur bleiben unangetastet, bei Figuren in Nischen das
  // ganze Suchfeld bis zum Zielring samt Rand (Abschluss prüft das Ergebnis noch einmal)
  schuetzeFiguren() {
    this.figurenVorher = this.figurenSuche();
    const nischen = [];
    for (const [e, f] of this.figurenVorher) {
      for (const [a, b] of NAH) this.schutz.add(K(f.x + a, f.y + b));
      if (f.nah) continue;
      const ring = f.ring || 6;
      for (let dy = -ring - 1; dy <= ring + 1; dy++) for (let dx = -ring - 1; dx <= ring + 1; dx++) this.schutz.add(K(f.x + dx, f.y + dy));
      nischen.push(`${e.name} ${f.x},${f.y} (Ring ${f.ring})`);
    }
    if (nischen.length) console.log(`  ${this.P.t.name}: Suchfeld freigehalten für Figuren in Nischen: ${nischen.join('; ')}`);
  }
  abschluss(vorher) {
    const P = this.P, nachher = this.unerreichbar();
    for (const e of nachher) if (!vorher.has(e)) console.log(`  WARNUNG ${P.t.name}: ${e.name} bei ${e.x - P.ox},${e.y - P.oy} nach der Ausstattung nicht mehr erreichbar`);
    if (this.figurenVorher) for (const [e, f] of this.figurenSuche()) {
      const v = this.figurenVorher.get(e);
      if (!v || v.nah !== f.nah || v.ziel !== f.ziel) console.log(`  WARNUNG ${P.t.name}: ${e.name} bei ${f.x},${f.y} würde von content.mjs anders gerückt als bisher`);
    }
    const n = Object.entries(this.zahl).map(([k, v]) => `${k} ${v}`).join(', ');
    console.log(`  ${P.t.name}: Ausstattung ${n || '-'}`);
  }
}

// ---------------------------------------------------------------------------------------------------------------
// Frostwacht (Nordvolk, Wachtburg im Schnee): Hühnerhof und Hunde am Hauptweg, Holzstapel, Fässer und Kisten an den
// Hauswänden, Trockengestelle am Pelzhandel, Banner an Langhaus, Haus des Wachthauptmanns und Eisschmiede, Laternen, Schneemänner,
// verschneite Büsche, Steine und Stümpfe auf den freien Schneeflächen
// ---------------------------------------------------------------------------------------------------------------
const SCHNEE = { holz: 162, stamm: 164, fass: 149, kiste: 135, kasten: 144, eimer: 134, topf: 133, gestell: 142, heu: 185, schneemann: 160,
  busch: 166, fels: 159, felsen: 167, stumpf: 156, gras: [152, 153, 154, 155], steinchen: 163, trittstein: 148, laterne: [235, 243, 251], zaun: 46 };

export function dressFrostwacht(P) {
  const D = new Ausstatter(P, P.t.mx * 7919 + P.t.my * 104729 + 4001);
  const S = SCHNEE, B_ = (P.cozy && P.cozy.B_) || {}, built = (P.cozy && P.cozy.built) || [];
  D.hauptwege(['inn', 'shop', 'smith', 'elder']);
  D.schuetzeFiguren();
  const vorherOffen = D.unerreichbar();
  const amHaupt = (x, y, max) => D.abstandHaupt(x, y) <= max;
  const tiere = D.tiere(), huehner = tiere.filter(t => t.art === 'huhn'), hunde = tiere.filter(t => t.art === 'hund');
  const liste = ts => ts.map(t => `${t.art} ${t.x},${t.y} (${D.abstandHaupt(t.x, t.y).toFixed(1)})`).join('; ');
  console.log(`  Frostwacht: Tiere vorher ${liste(tiere)}`);

  // 1. Hühnerhof direkt am Hauptweg zum Pelzhandel: Innenfläche 4×2 zwischen Weg und Dorfplatz, Zaun im Westen und
  //    Süden, im Osten die Hauswand, zum Weg hin offen. Heu in der Ecke, die Hühner bleiben an ihrem Platz und picken.
  const hof = { x0: 3, y0: 1, w: 4, h: 2 };
  const innen = []; for (let y = hof.y0; y < hof.y0 + hof.h; y++) for (let x = hof.x0; x < hof.x0 + hof.w; x++) innen.push([x, y]);
  const xe = hof.x0 + hof.w - 1, ys = hof.y0 + hof.h;          // östliche Innenspalte, Zaunreihe im Süden
  const zaun = []; for (let y = hof.y0; y <= ys; y++) zaun.push([hof.x0 - 1, y]); for (let x = hof.x0; x <= xe; x++) zaun.push([x, ys]);
  const hofSet = new Set(innen.map(([x, y]) => K(x, y)));
  let hofOk = innen.every(([x, y]) => D.boden(x, y) && amHaupt(x, y, 2.5)) && [hof.x0, xe].every(x => D.haupt.has(K(x, hof.y0 - 1)))
    && !D.frei(xe + 1, hof.y0 + 1) && !D.frei(xe + 1, ys);
  // Zaun samt Holzstapel in der Ecke unter dem Hof (sonst bliebe dort eine Sackgasse)
  hofOk = hofOk && D.gruppe([...zaun.map(([x, y]) => [x, y, A(S.zaun), 'zaun']), [xe, ys + 1, B(S.holz)]], 'Hofzaun');
  hofOk = hofOk && D.objekt(xe, ys - 1, B(S.heu), 'Heuhaufen', { ausnahme: hofSet });
  // Hühner in der hinteren Reihe am Zaun, die vordere Reihe bleibt ganz frei (keine Nische im Hof)
  const hofPlaetze = hofOk ? [[hof.x0, ys - 1], [hof.x0 + 1, ys - 1], [hof.x0 + 2, ys - 1]] : [];
  if (!hofOk) console.log('  WARNUNG Frostwacht: kein Platz für den Hühnerhof am Hauptweg, Hühner werden einzeln gesetzt');
  huehner.forEach((t, n) => {
    const w = hofPlaetze[n];
    const ziel = w && D.boden(...w) && D.sperrbar([w], { ausnahme: hofSet, tierNah: true }) ? w
      : D.suche(0, 2, 10, (x, y) => amHaupt(x, y, 3) && D.boden(x, y) && D.sperrbar([[x, y]], { tierNah: true }));
    if (ziel) D.zieheUm(t, ziel[0], ziel[1], true); else console.log(`  WARNUNG Frostwacht: kein Platz am Hauptweg für Huhn ${t.x},${t.y}`);
  });
  for (const k of hofSet) D.freiHalten.add(k);                 // die Innenfläche bleibt Hof

  // 2. Schneemänner (vor den Hunden, damit diese sich danach richten): einer auf der Schneefläche an der Ortsmitte,
  //    einer hinter den Wohnhäusern im Süden
  for (const [ax, ay] of [[-3, 1], [2, 17]]) {
    const p = D.suche(ax, ay, 8, (x, y) => D.boden(x, y) && N8.every(([a, b]) => D.frei(x + a, y + b)) && D.sperrbar([[x, y]]));
    if (p) { D.setze(p[0], p[1], B(S.schneemann)); D.zaehle('Schneemann'); }
  }

  // 2b. Hunde: je einer bei Langhaus, Eisschmiede, Haus des Wachthauptmanns und am Dorfplatz (findet sich dort nichts, bei einem noch
  //    freien Hauptgebäude), höchstens 3 Felder neben dem Hauptweg, nie auf dem Weg, auf offener Fläche, ohne einen Weg
  //    oder eine Gasse enger zu machen, mindestens 5 Felder voneinander und vom Hühnerhof entfernt
  const plaetze = [], hofMitte = [hof.x0 + (hof.w - 1) / 2, hof.y0 + (hof.h - 1) / 2];
  const anker = [B_.inn && [B_.inn.outX, B_.inn.outY], B_.smith && [B_.smith.outX, B_.smith.outY], B_.elder && [B_.elder.outX, B_.elder.outY], [0, 5], B_.shop && [B_.shop.outX, B_.shop.outY]].filter(Boolean);
  const hundOk = (x, y) => amHaupt(x, y, 3) && plaetze.every(([a, b]) => Math.hypot(a - x, b - y) >= 5) && Math.hypot(x - hofMitte[0], y - hofMitte[1]) >= 5
    && D.boden(x, y) && N8.filter(([a, b]) => D.frei(x + a, y + b)).length >= 5 && D.sperrbar([[x, y]]);
  const besetzt = new Set();
  hunde.forEach((t, n) => {
    const reihe = anker.map((_, k) => (n + k) % anker.length), folge = [...reihe.filter(k => !besetzt.has(k)), ...reihe.filter(k => besetzt.has(k))];
    let ziel = null;
    for (const k of folge) { ziel = D.suche(anker[k][0], anker[k][1], 9, hundOk); if (ziel) { besetzt.add(k); break; } }
    if (ziel) { D.zieheUm(t, ziel[0], ziel[1], false); plaetze.push(ziel); } else console.log(`  WARNUNG Frostwacht: kein Platz am Hauptweg für Hund ${t.x},${t.y}`);
  });
  console.log(`  Frostwacht: Tiere nachher ${liste(D.tiere())}`);

  // 3. Banner neben der Tür: blau an Langhaus und Haus des Wachthauptmanns, rot an der Eisschmiede
  for (const [s, oben, unten] of [['inn', 34, 42], ['elder', 34, 42], ['smith', 32, 40]]) {
    const H = B_[s]; if (!H) continue;
    for (const dx of [-1, 1]) if (D.wand(H.x + dx, H.y - 1, C(oben))) { if (D.wand(H.x + dx, H.y, C(unten))) D.zaehle('Banner'); else P.s(H.x + dx, H.y - 1, 2, 0); }
  }
  // 4. Pelzhandel: Trockengestelle für Felle und Kisten; Eisschmiede: Holz und Eimer; Langhaus: Fässer und Holz
  for (const [s, ids] of [['shop', [S.gestell, S.gestell, S.kiste]], ['smith', [S.holz, S.eimer, S.stamm]], ['inn', [S.fass, S.fass, S.holz]]]) {
    const H = B_[s]; if (!H) continue;
    for (const id of ids) {
      const p = D.suche(H.outX, H.outY, 6, (x, y) => !D.haupt.has(K(x, y)) && Math.hypot(x - H.outX, y - H.outY) >= 2 && D.boden(x, y) && D.sperrbar([[x, y]]));
      if (p) { D.setze(p[0], p[1], B(id)); D.zaehle(id === S.gestell ? 'Trockengestell' : id === S.holz || id === S.stamm ? 'Holz' : 'Fass/Kiste/Eimer'); }
    }
  }
  // 5. Hauswände: Holzstapel, Stämme, Fässer, Kisten an Seiten- und Rückwänden
  const WANDKRAM = [S.holz, S.holz, S.holz, S.stamm, S.fass, S.fass, S.kiste, S.kasten, S.eimer];
  for (const b of built) {
    const seiten = [];
    for (let y = b.y + 1; y <= b.y + b.roof + 1; y++) { seiten.push([b.x - 1, y]); seiten.push([b.x + b.w, y]); }
    for (let x = b.x; x < b.x + b.w; x++) seiten.push([x, b.y - 1]);
    let n = 0;
    for (const [x, y] of seiten) {
      if (n >= 5 || D.r() > 0.45) continue;
      const id = D.wahl(WANDKRAM);
      if (D.objekt(x, y, B(id), id === S.holz || id === S.stamm ? 'Holz' : 'Fass/Kiste/Eimer')) n++;
    }
  }
  // 6. Laternen (verschneite Laterne): zuerst am Hauptweg und am Dorfplatz, dann an den übrigen Gassen, 7 Felder auseinander
  const platz = []; for (let y = -D.R; y <= D.R; y++) for (let x = -D.R; x <= D.R; x++) if (kindOf(P.g(x, y, 1)) === P.st.plaza) platz.push([x, y]);
  laternenSetzen(D, [...D.hauptListe, ...platz], S.laterne, 6);
  // 7. freie Schneeflächen innerhalb der Palisade: Holzlager, verschneite Büsche, Steine und Stümpfe in kleinen Gruppen
  const FORMEN = [
    [[0, 0, S.holz], [1, 0, S.holz], [2, 0, S.stamm]], [[0, 0, S.holz], [1, 0, S.stamm]], [[0, 0, S.busch], [1, 0, S.busch]], [[0, 0, S.busch], [1, 0, S.fels]],
    [[0, 0, S.felsen]], [[0, 0, S.stumpf], [1, 0, S.stamm]], [[0, 0, S.busch], [1, 0, S.busch], [0, 1, S.fels]], [[0, 0, S.busch]], [[0, 0, S.fels], [1, 1, S.stumpf]]
  ];
  const flaeche = []; for (let y = -20; y <= 20; y++) for (let x = -20; x <= 20; x++) if (Math.hypot(x, y * 1.1) <= 19) flaeche.push([x, y]);
  // Brennholz innen an der Palisade gestapelt (Felder direkt an der Palisade, zur Ortsmitte hin)
  const anPalisade = [];
  for (let y = -24; y <= 24; y++) for (let x = -24; x <= 24; x++) if (Math.hypot(x, y) >= 13 && N4.some(([a, b]) => kindOf(P.g(x + a, y + b, 1)) === S.zaun && Math.hypot(x + a, y + b) > Math.hypot(x, y))) anPalisade.push([x, y]);
  const HOLZ = [[[0, 0, S.holz], [1, 0, S.holz]], [[0, 0, S.holz], [1, 0, S.holz], [2, 0, S.stamm]], [[0, 0, S.holz], [0, 1, S.holz]], [[0, 0, S.stamm], [1, 0, S.holz]]];
  D.streue(D.mische(anPalisade), HOLZ, { max: 5, abstand: 7, was: 'Holz an der Palisade' });
  D.streue(D.mische(flaeche.slice()), FORMEN, { max: 16, abstand: 5, was: 'Holz/Busch/Stein' });
  // dazu verschneites Gras, Steinchen und Trittsteine (begehbar)
  for (const [x, y] of flaeche) if (D.r() < 0.06) D.klein(x, y, B(D.wahl([...S.gras, S.steinchen, S.steinchen, S.trittstein])), 'Gras/Steinchen');
  D.abschluss(vorherOffen);
}

// Laternen neben den Wegfeldern: erst die bevorzugten Felder (Hauptweg, Platz, Stegfuß), dann alle Gassen im Ort
function laternenSetzen(D, bevorzugt, kacheln, max, rad = 20, schon = []) {
  const P = D.P, gassen = [], kand = [];
  for (let y = -rad; y <= rad; y++) for (let x = -rad; x <= rad; x++) if (kindOf(P.g(x, y, 1)) === P.st.lane && !D.haupt.has(K(x, y))) gassen.push([x, y]);
  for (const liste of [bevorzugt, gassen]) {
    const k = []; for (const [x, y] of liste) for (const [a, b] of N4) if (Math.hypot(x + a, (y + b) * 1.1) <= rad) k.push([x + a, y + b]);
    k.sort((p, q) => (p[1] - q[1]) || (p[0] - q[0])); kand.push(...k);
  }
  const gesetzt = [], alle = [...schon];
  for (const [x, y] of kand) {
    if (gesetzt.length >= max || alle.some(([a, b]) => Math.hypot(a - x, b - y) < 7)) continue;
    if (D.laterne(x, y, kacheln.map(i => B(i)))) { gesetzt.push([x, y]); alle.push([x, y]); }
  }
  return gesetzt;
}

// ---------------------------------------------------------------------------------------------------------------
// Möwenkap (Gezeitenvolk, Hafen): Poller mit und ohne Tau am Ufer, Fässer und Kisten an der Hafenkante,
// Fischkisten, Fass und Wassereimer am Marktstand, Bauholz an der Werft, Laternen am Stegfuß und am Hauptweg, Blumenkästen an den Fenstern
// ---------------------------------------------------------------------------------------------------------------
const HAFEN = { poller: 65, pollerTau: 66, fass: 77, kiste: 116, kisteLeer: 117, kisteDunkel: 124, kisteLeerDunkel: 125, kisteFisch: 127, eimerWasser: 82, eimer: 81,
  topf: 80, stamm: 100, holzstapel: 106, laterne: [211, 219, 227], fensterBlumen: [33, 34], blumen: [96, 97, 98, 99, 186] };

export function dressMoewenkap(P) {
  const D = new Ausstatter(P, P.t.mx * 7919 + P.t.my * 104729 + 4002);
  const S = HAFEN, B_ = (P.cozy && P.cozy.B_) || {}, built = (P.cozy && P.cozy.built) || [];
  D.hauptwege(['inn', 'shop', 'smith', 'mira']);
  D.schuetzeFiguren();
  const vorherOffen = D.unerreichbar();
  // Steg: zusammenhängende Holzdielen (A2 43) über dem Wasser beim Liegeplatz des Schiffs; Fuß = Stegfeld nächst der Mitte
  const m = D.R + 8, dielen = new Set();
  for (let y = -m; y <= m; y++) for (let x = -m; x <= m; x++) if (P.wet(x, y) && kindOf(P.g(x, y, 1)) === 43) dielen.add(K(x, y));
  const sh = P.ctx.shipHome ? [P.ctx.shipHome.mx - P.ox, P.ctx.shipHome.my - P.oy] : [0, 0];
  let steg = [];
  if (dielen.size) {
    const s0 = [...dielen].map(XY).reduce((a, b) => (Math.hypot(b[0] - sh[0], b[1] - sh[1]) < Math.hypot(a[0] - sh[0], a[1] - sh[1]) ? b : a));
    const seen = new Set([K(...s0)]), q = [s0];
    while (q.length) { const [x, y] = q.pop(); for (const [a, b] of N4) { const k = K(x + a, y + b); if (dielen.has(k) && !seen.has(k)) { seen.add(k); q.push([x + a, y + b]); } } }
    steg = [...seen].map(XY);
  }
  const fuss = steg.length ? steg.reduce((a, b) => (Math.hypot(...b) < Math.hypot(...a) ? b : a)) : [0, 0];
  const wasser = (x, y) => P.wet(x, y) && !P.g(x, y, 1);
  const ufer = []; for (let y = -D.R; y <= D.R; y++) for (let x = -D.R; x <= D.R; x++) if (!P.wet(x, y) && P.ctx.TOWN[P.i(x, y)] && N4.some(([a, b]) => wasser(x + a, y + b))) ufer.push([x, y]);
  const amFuss = (p, q) => Math.hypot(p[0] - fuss[0], p[1] - fuss[1]) - Math.hypot(q[0] - fuss[0], q[1] - fuss[1]) || p[1] - q[1] || p[0] - q[0];
  ufer.sort(amFuss);
  const ufernah = (x, y, d) => ufer.some(([a, b]) => Math.hypot(a - x, b - y) <= d);

  // 1. Poller an der Uferkante beiderseits des Stegs, abwechselnd mit und ohne Tau, mindestens 3 Felder auseinander
  const poller = [];
  for (const [x, y] of ufer) {
    if (poller.length >= 6 || Math.hypot(x - fuss[0], y - fuss[1]) > 16 || poller.some(([a, b]) => Math.hypot(a - x, b - y) < 3)) continue;
    if (D.objekt(x, y, B(poller.length % 2 ? S.pollerTau : S.poller), 'Poller')) poller.push([x, y]);
  }
  // 2. Hafenkante: Stapel aus Fässern und Kisten (Fisch, leer, dunkel) und Wassereimern am Strand rund um den Steg
  const FORMEN = [
    [[0, 0, S.fass], [1, 0, S.fass], [2, 0, S.kisteFisch]], [[0, 0, S.kisteFisch], [1, 0, S.kisteLeer]], [[0, 0, S.kisteDunkel], [0, 1, S.fass]],
    [[0, 0, S.kisteFisch], [1, 0, S.eimerWasser]], [[0, 0, S.fass], [1, 0, S.kisteLeerDunkel]], [[0, 0, S.kiste], [1, 0, S.kisteFisch], [0, 1, S.fass]], [[0, 0, S.fass], [0, 1, S.fass]]
  ];
  const strand = []; for (let y = -D.R; y <= D.R; y++) for (let x = -D.R; x <= D.R; x++) if (ufernah(x, y, 8) && Math.hypot(x - fuss[0], y - fuss[1]) <= 18) strand.push([x, y]);
  strand.sort(amFuss);
  D.streue(strand, FORMEN, { max: 7, abstand: 4, was: 'Fass/Kiste', ohneWeg: false });
  // 3. Fischstand: Fischkisten, Fass und Wassereimer links und rechts neben jedem Marktstand. Ist das geplante Feld nicht
  //    frei (Zaun, Busch, Engstelle), ein anderes Feld derselben Seite (zwei Spalten neben dem Stand, auf Höhe des Stands,
  //    kein Zaun dazwischen; nie davor in der Kundenreihe, nie dahinter vor der Werft); findet sich keins, eine Meldung
  //    (Kleinigkeiten vor dem Release: bis dahin stand dort nur ein Fass, rechts grenzt in Möwenkap der Hühnerhof an)
  const NAME = { [S.kisteFisch]: 'Fischkiste', [S.eimerWasser]: 'Wassereimer', [S.fass]: 'Fass' };
  for (let y = -D.R; y <= D.R; y++) for (let x = -D.R; x <= D.R; x++) {
    if (![P.g(x, y, 2), P.g(x, y, 3)].includes(220)) continue;     // linkes unteres Feld des Stands (Stand: x..x+3, y-1..y)
    const ohneZaun = (von, bis, py) => { for (let xx = Math.min(von, bis); xx <= Math.max(von, bis); xx++) if (D.zaun(xx, py)) return false; return true; };
    const amStand = (px, py) => py <= y && py >= y - 1 && ((px >= x - 2 && px <= x - 1 && ohneZaun(px, x - 1, py)) || (px >= x + 4 && px <= x + 5 && ohneZaun(x + 4, px, py)));
    const fehlt = [];
    for (const [xx, yy, id] of [[x - 1, y, S.kisteFisch], [x + 4, y, S.kisteFisch], [x + 4, y - 1, S.eimerWasser], [x - 1, y - 1, S.fass]]) {
      if (D.objekt(xx, yy, B(id), 'Fischstand')) continue;
      const p = D.suche(xx, yy, 3, (px, py) => amStand(px, py) && D.boden(px, py) && D.sperrbar([[px, py]]));
      if (p) { D.setze(p[0], p[1], B(id)); D.zaehle('Fischstand'); } else fehlt.push(`${NAME[id]} ${xx < x ? 'links' : 'rechts'}`);
    }
    if (fehlt.length) console.log(`  ${P.t.name}: Marktstand ${x},${y}: ${4 - fehlt.length} von 4 Teilen gesetzt, kein Platz für ${fehlt.join(', ')}`);
  }
  // 4. Werft: Bauholz und Kisten; Fischmarkt: Fischkisten; Gasthaus: Fässer
  for (const [s, ids] of [['smith', [S.stamm, S.stamm, S.holzstapel, S.kisteDunkel]], ['shop', [S.kisteFisch, S.fass]], ['inn', [S.fass, S.fass]]]) {
    const H = B_[s]; if (!H) continue;
    for (const id of ids) {
      const p = D.suche(H.outX, H.outY, 6, (x, y) => !D.haupt.has(K(x, y)) && Math.hypot(x - H.outX, y - H.outY) >= 2 && D.boden(x, y) && D.sperrbar([[x, y]]));
      if (p) { D.setze(p[0], p[1], B(id)); D.zaehle(id === S.stamm || id === S.holzstapel ? 'Bauholz' : 'Fass/Kiste'); }
    }
  }
  // 5. Laternen: zuerst eine am Stegfuß (das erste passende Feld höchstens 4 Felder vom Stegfuß, an Land; neben den Figuren
  //    am Steg ist kein Platz, darum bis Dezember 2026 keine), dann am Hauptweg, dann an den Gassen, 7 Felder auseinander
  const stegFrei = new Set(steg.map(([x, y]) => K(x, y)));   // der Stegfuß selbst liegt außerhalb des Orts (randOk)
  const stegLaterne = steg.length ? D.suche(fuss[0], fuss[1], 4, (x, y) => !P.wet(x, y) && D.laterne(x, y, S.laterne.map(i => B(i)), { randFrei: stegFrei })) : null;
  if (steg.length && !stegLaterne) console.log(`  WARNUNG ${P.t.name}: kein Platz für eine Laterne am Stegfuß ${fuss[0]},${fuss[1]}`);
  laternenSetzen(D, D.hauptListe, S.laterne, stegLaterne ? 5 : 6, 20, stegLaterne ? [stegLaterne] : []);
  // 6. Hauswände: Fässer, Kisten, Fischkisten und Wassereimer an den Seitenwänden
  const WANDKRAM = [S.fass, S.fass, S.kiste, S.kisteFisch, S.eimerWasser, S.kisteDunkel];
  for (const b of built) {
    let n = 0;
    for (let y = b.y + 1; y <= b.y + b.roof + 1; y++) for (const x of [b.x - 1, b.x + b.w]) {
      if (n >= 3 || D.r() > 0.5) continue;
      if (D.objekt(x, y, B(D.wahl(WANDKRAM)), 'Fass/Kiste')) n++;
    }
  }
  // 7. Blumenkästen: die meisten schlichten Fenster der Häuser
  for (const b of built) {
    const fy = b.y + b.roof + 1;
    for (let x = b.x; x < b.x + b.w; x++) if (P.g(x, fy, 2) === B(32) && D.r() < 0.75) { P.s(x, fy, 2, B(D.wahl(S.fensterBlumen))); D.zaehle('Blumenkasten'); }
  }
  // 8. Blumen an den Hausecken vor dem Haus
  for (const b of built) {
    const fy = b.y + b.roof + 2;
    for (const x of [b.x, b.x + b.w - 1]) if (D.r() < 0.7) D.klein(x, fy, B(D.wahl(S.blumen)), 'Blumen');
  }
  D.abschluss(vorherOffen);
}
