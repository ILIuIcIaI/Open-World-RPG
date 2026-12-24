// Dichtere, volkstypische Ausstattung von Felsenhall (Bergvolk) und Oase Sahir (Sandvolk). Läuft wie town_dress.mjs
// in towns.mjs nach P.decorate und vor pruneFinds, mit eigenem Zufall je Ort und ohne neue Ereignisse.
// Regeln wie dort (Update v0.2 Punkt 1, Hitboxen): nichts auf Wegen, vor Türen, vor Marktständen, neben Ereignissen,
// in Gassen von einem Feld, in Toren und Zugängen von Gehegen und Gärten, an Wegenden, in Suchfeldern von Nischenfiguren
// und Funden; keine neue Engstelle und keine Sackgasse; keine Brunnen 75/147 und kein Feuer 83/84 (klang.mjs).
// Der Ausstatter (Klasse Ausstatter) ist eine unveränderte Kopie aus town_dress.mjs, damit beide Dateien unabhängig bleiben.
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
    const istWeg = (x, y) => Math.abs(x) <= max && Math.abs(y) <= max && (arten.includes(kindOf(this.g(x, y, 1))) || this.ctx.ROAD[this.i(x, y)] === 3);   // Treppen der Oberstadt (Tiefe B1/C1) gehören zum Weg
    // Oase Sahir: In der Ortsmitte liegt die Oase (Wasser mit der Quelle, town_plans3.mjs center). Die Hauptwege beginnen dann am
    // nächsten Weg um das Wasser; eine Warnung gibt es nur, wenn die Mitte trocken ist und trotzdem auf keinem Weg liegt.
    if (!istWeg(0, 0)) {
      this.start = RING.find(([x, y]) => istWeg(x, y)) || [0, 0];
      if (P.wet(0, 0)) console.log(`  ${P.t.name}: Ortsmitte ist Wasser (Oase), Hauptwege ab dem nächsten Weg ${this.start.join(',')}`);
      else console.log(`  WARNUNG ${P.t.name}: Ortsmitte liegt auf keinem Weg`);
    }
    const [sx, sy] = this.start, prev = new Map([[K(sx, sy), null]]), q = [[sx, sy]];
    for (let h = 0; h < q.length; h++) { const [x, y] = q[h]; for (const [a, b] of N4) { const nx = x + a, ny = y + b, k = K(nx, ny); if (prev.has(k) || !istWeg(nx, ny)) continue; prev.set(k, K(x, y)); q.push([nx, ny]); } }
    for (const s of schluessel) {
      const H = B_[s]; if (!H) { console.log(`  WARNUNG ${P.t.name}: Hauptgebäude ${s} fehlt`); continue; }
      const z = K(H.outX, H.outY);
      // Oberstadt mit Pflaster (Tiefe B1): der Pflasterboden ist dort selbst der Weg, die Treppe führt hinauf; keine Hauptweg-Laternen hinauf
      if (!prev.has(z) && P.terrasse && P.terrasse.T.pflaster !== false && (P.terrasse.oben || []).includes(s)) { console.log(`  ${P.t.name}: ${H.name} in der Oberstadt (Pflaster, über die Treppe erreichbar), Hauptweg endet unten`); continue; }
      if (!prev.has(z)) { console.log(`  WARNUNG ${P.t.name}: ${H.name} nicht über Wege erreichbar`); continue; }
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

// gemeinsame Bausteine ------------------------------------------------------------------------------------------
// Banner/Wandbehang neben der Tür (oben + unten); steht nur das obere, wird es wieder entfernt
function banner(D, H, oben, unten) {
  let n = 0;
  for (const dx of [-1, 1]) if (D.wand(H.x + dx, H.y - 1, C(oben))) { if (D.wand(H.x + dx, H.y, C(unten))) { D.zaehle('Banner'); n++; } else D.P.s(H.x + dx, H.y - 1, 2, 0); }
  return n;
}
// Kram vor und neben den Hauptgebäuden (nicht auf dem Hauptweg, mindestens 2 Felder von der Tür)
function amGebaeude(D, H, ids, was, radius = 6) {
  if (!H) return;
  for (const id of ids) {
    const p = D.suche(H.outX, H.outY, radius, (x, y) => !D.haupt.has(K(x, y)) && Math.hypot(x - H.outX, y - H.outY) >= 2 && D.boden(x, y) && D.sperrbar([[x, y]]));
    if (p) { D.setze(p[0], p[1], B(id)); D.zaehle(was); }
  }
}
// Kram an den Seiten- und Rückwänden der Häuser
function wandKram(D, built, ids, { max = 4, wkeit = 0.45, was = 'Wandkram' } = {}) {
  for (const b of built) {
    const seiten = [];
    for (let y = b.y + 1; y <= b.y + b.roof + 1; y++) { seiten.push([b.x - 1, y]); seiten.push([b.x + b.w, y]); }
    for (let x = b.x; x < b.x + b.w; x++) seiten.push([x, b.y - 1]);
    let n = 0;
    for (const [x, y] of seiten) { if (n >= max || D.r() > wkeit) continue; if (D.objekt(x, y, B(D.wahl(ids)), was)) n++; }
  }
}
// Gruppen (Formen aus [dx, dy, Kachel]) auf mischbare Flächen streuen
function flaecheDe(rad, hy = 1.1) { const f = []; for (let y = -rad; y <= rad; y++) for (let x = -rad; x <= rad; x++) if (Math.hypot(x, y * hy) <= rad - 1) f.push([x, y]); return f; }
// Blumenkästen an schlichten Fenstern und Blumen an den Hausecken
function fensterUndEcken(D, built, kaesten, blumen, anteil = 0.7) {
  for (const b of built) {
    const fy = b.y + b.roof + 1;
    for (let x = b.x; x < b.x + b.w; x++) if (D.P.g(x, fy, 2) === B(32) && D.r() < anteil) { D.P.s(x, fy, 2, B(D.wahl(kaesten))); D.zaehle('Blumenkasten'); }
    for (const x of [b.x, b.x + b.w - 1]) if (D.r() < 0.6) D.klein(x, fy + 1, B(D.wahl(blumen)), 'Blumen');
  }
}

// ---------------------------------------------------------------------------------------------------------------
// Felsenhall (Bergvolk, Stein und Schmiedekunst): Wandbehänge (rot an der Schmiede, grün am Gasthaus, blau an der Halle
// des Steinrats), Steinmetzplatz mit Felsblöcken und Schutt an der Großen Schmiede,
// Holz, Fässer, Kisten und Eimer an den Wänden, Steinhaufen an der Ortsmauer, Laternen, Felsen und Büsche auf den
// Wiesen, Blumenkästen
// ---------------------------------------------------------------------------------------------------------------
const BERG = { fels: 95, felsBraun: 103, holz: 106, stamm: 100, fass: 77, kiste: 124, kasten: 127, eimer: 81, eimerWasser: 82, topf: 80, schutt: C(16), schutt2: C(17),
  busch: [91, 92], gras: [88, 89, 90, 91], steinchen: 76, blumen: [96, 97, 98, 99], pilz: [170, 171], laterne: [211, 219, 227], kaesten: [33, 34] };

export function dressFelsenhall(P) {
  const D = new Ausstatter(P, P.t.mx * 7919 + P.t.my * 104729 + 4003);
  const S = BERG, B_ = (P.cozy && P.cozy.B_) || {}, built = (P.cozy && P.cozy.built) || [];
  D.hauptwege(['inn', 'shop', 'smith', 'elder']);
  D.schuetzeFiguren();
  const vorherOffen = D.unerreichbar();

  // 1. Wandbehänge neben den Türen
  for (const [s, oben, unten] of [['smith', 32, 40], ['inn', 36, 44], ['elder', 34, 42], ['shop', 36, 44]]) if (B_[s]) banner(D, B_[s], oben, unten);
  // 2. Steinmetzplatz bei der Großen Schmiede: Felsblöcke, Schutt, Holz und Eimer
  const sm = B_.smith;
  if (sm) {
    const FORM = [[[0, 0, S.fels], [1, 0, S.felsBraun]], [[0, 0, S.fels], [1, 0, S.fels], [0, 1, S.schutt]], [[0, 0, S.felsBraun], [1, 0, S.schutt]], [[0, 0, S.schutt], [1, 0, S.schutt2]], [[0, 0, S.fels]]];
    const anker = []; for (let r = 4; r <= 9; r++) for (let a = 0; a < 24; a++) anker.push([Math.round(sm.outX + Math.cos(a / 24 * 6.2832) * r), Math.round(sm.outY + Math.sin(a / 24 * 6.2832) * r * 0.8)]);
    D.streue(D.mische(anker), FORM, { max: 4, abstand: 3, was: 'Steinmetzplatz' });
    amGebaeude(D, sm, [S.holz, S.holz, S.stamm, S.eimerWasser, S.topf], 'Schmiede-Kram');
  }
  amGebaeude(D, B_.inn, [S.fass, S.fass, S.kiste], 'Fass/Kiste');
  amGebaeude(D, B_.shop, [S.kiste, S.kasten, S.topf, S.fass], 'Fass/Kiste');
  amGebaeude(D, B_.elder, [S.topf], 'Topf');
  // 4. Hauswände
  wandKram(D, built, [S.holz, S.holz, S.stamm, S.fass, S.fass, S.kiste, S.kasten, S.eimer, S.topf, S.fels], { max: 4, wkeit: 0.4 });
  // 5. Steinhaufen und Holz innen an der Ortsmauer
  const anMauer = [];
  for (let y = -26; y <= 26; y++) for (let x = -26; x <= 26; x++) if (Math.hypot(x, y) >= 12 && N4.some(([a, b]) => kindOf(P.g(x + a, y + b, 1)) === 38 && Math.hypot(x + a, y + b) > Math.hypot(x, y))) anMauer.push([x, y]);
  const MAUER = [[[0, 0, S.fels], [1, 0, S.felsBraun]], [[0, 0, S.holz], [1, 0, S.holz], [2, 0, S.stamm]], [[0, 0, S.felsBraun], [0, 1, S.fels]], [[0, 0, S.schutt], [1, 0, S.fels]], [[0, 0, S.holz], [0, 1, S.holz]]];
  D.streue(D.mische(anMauer), MAUER, { max: 6, abstand: 6, was: 'Stein/Holz an der Mauer' });
  // 6. Laternen: Hauptweg, Platz, Gassen
  const platz = []; for (let y = -D.R; y <= D.R; y++) for (let x = -D.R; x <= D.R; x++) if (kindOf(P.g(x, y, 1)) === P.st.plaza) platz.push([x, y]);
  laternenSetzen(D, [...D.hauptListe, ...platz], S.laterne, 6);
  // 7. freie Wiesen: Felsen, Büsche, Holzlager in kleinen Gruppen, dazu Gras, Steinchen, Blumen und Pilze (begehbar)
  const FORMEN = [[[0, 0, S.fels]], [[0, 0, S.felsBraun], [1, 0, S.fels]], [[0, 0, S.busch[0]], [1, 0, S.busch[1]]], [[0, 0, S.busch[1]]], [[0, 0, S.fels], [1, 1, S.busch[0]]],
    [[0, 0, S.holz], [1, 0, S.stamm]], [[0, 0, S.felsBraun]], [[0, 0, S.schutt], [1, 0, S.fels]]];
  const flaeche = flaecheDe(20);
  D.streue(D.mische(flaeche.slice()), FORMEN, { max: 18, abstand: 5, was: 'Fels/Busch/Holz' });
  for (const [x, y] of flaeche) if (D.r() < 0.08) D.klein(x, y, B(D.wahl([...S.gras, S.steinchen, S.steinchen, ...S.blumen, ...S.pilz])), 'Gras/Steinchen/Blumen');
  // 8. Blumenkästen und Hausecken
  fensterUndEcken(D, built, S.kaesten, S.blumen);
  D.abschluss(vorherOffen);
}

// ---------------------------------------------------------------------------------------------------------------
// Oase Sahir (Sandvolk, Karawanenrast): Teppiche (Wandbehänge) an den Zelthäusern, Kisten, Säcke, Krüge und Früchte am
// Basarzelt und an den Marktständen, Fässer, Krüge und Heuballen an der Karawanserei, Eimer und Holz am Klingenzelt,
// Rastplätze mit Kisten, Krügen und Heu an den Randzelten, Kakteen, Trockenbüsche und Felsen im Sand, Gras und
// Blumen am Wasser, Laternen
// ---------------------------------------------------------------------------------------------------------------
const SAND = { kiste: 124, kisteGut: 125, kisteKorn: 127, kisteFrucht: 126, kasten: 124, fass: 77, krug: 80, eimer: 81, eimerWasser: 82, heu: 185, holz: 106, stamm: 100,
  kaktus: 174, trocken: 184, felsBraun: 103, fels: 95, dorn: [175, 183, 188], gras: [88, 89, 90], blumen: [96, 97, 98, 99], laterne: [211, 219, 227], kaesten: [33, 34] };

export function dressOaseSahir(P) {
  const D = new Ausstatter(P, P.t.mx * 7919 + P.t.my * 104729 + 4004);
  const S = SAND, B_ = (P.cozy && P.cozy.B_) || {}, built = (P.cozy && P.cozy.built) || [];
  D.hauptwege(['inn', 'shop', 'smith', 'elder']);
  D.schuetzeFiguren();
  const vorherOffen = D.unerreichbar();

  // 1. Teppiche an den Zelthäusern neben den Eingängen
  for (const [s, oben, unten] of [['inn', 34, 42], ['shop', 32, 40], ['smith', 32, 40], ['elder', 34, 42]]) if (B_[s]) banner(D, B_[s], oben, unten);
  // 2. Kram an den Hauptgebäuden
  amGebaeude(D, B_.inn, [S.fass, S.fass, S.krug, S.heu, S.heu], 'Fass/Krug/Heu');
  amGebaeude(D, B_.shop, [S.kisteFrucht, S.kisteGut, S.kisteKorn, S.krug, S.kiste], 'Warenkisten');
  amGebaeude(D, B_.smith, [S.eimerWasser, S.holz, S.stamm, S.fels], 'Schmiede-Kram');
  amGebaeude(D, B_.elder, [S.krug, S.krug, S.kisteKorn], 'Krüge');
  // 3. Marktstände: Kisten, Säcke und Krüge links und rechts neben jedem Stand (Ausweichfelder wie in Möwenkap)
  for (let y = -D.R; y <= D.R; y++) for (let x = -D.R; x <= D.R; x++) {
    if (![P.g(x, y, 2), P.g(x, y, 3)].includes(220)) continue;
    const ohneZaun = (von, bis, py) => { for (let xx = Math.min(von, bis); xx <= Math.max(von, bis); xx++) if (D.zaun(xx, py)) return false; return true; };
    const amStand = (px, py) => py <= y && py >= y - 1 && ((px >= x - 2 && px <= x - 1 && ohneZaun(px, x - 1, py)) || (px >= x + 4 && px <= x + 5 && ohneZaun(x + 4, px, py)));
    for (const [xx, yy, id] of [[x - 1, y, S.kisteFrucht], [x + 4, y, S.kisteGut], [x + 4, y - 1, S.krug], [x - 1, y - 1, S.kisteKorn]]) {
      if (D.objekt(xx, yy, B(id), 'Marktstand')) continue;
      const p = D.suche(xx, yy, 3, (px, py) => amStand(px, py) && D.boden(px, py) && D.sperrbar([[px, py]]));
      if (p) { D.setze(p[0], p[1], B(id)); D.zaehle('Marktstand'); }
    }
  }
  // 4. Rastplätze an den Randzelten: Zelte sind die großen Zeltkacheln (B 208-250 ohne Marktstand 220-223)
  const zelt = new Set();
  for (let y = -D.R; y <= D.R; y++) for (let x = -D.R; x <= D.R; x++) for (const z of [2, 3]) { const t = P.g(x, y, z); if (t >= 208 && t <= 250 && !(t >= 212 && t <= 215) && !(t >= 220 && t <= 223) && !(t >= 228 && t <= 231)) zelt.add(K(x, y)); }
  const gruppen = [], gesehen = new Set();
  for (const k of zelt) {
    if (gesehen.has(k)) continue;
    const q = [XY(k)], g = []; gesehen.add(k);
    while (q.length) { const [x, y] = q.pop(); g.push([x, y]); for (const [a, b] of N8) { const nk = K(x + a, y + b); if (zelt.has(nk) && !gesehen.has(nk)) { gesehen.add(nk); q.push([x + a, y + b]); } } }
    gruppen.push(g);
  }
  const RAST = [[[0, 0, S.kiste], [1, 0, S.krug]], [[0, 0, S.krug], [1, 0, S.fass]], [[0, 0, S.heu], [1, 0, S.heu]], [[0, 0, S.kisteKorn], [0, 1, S.krug]]];
  for (const g of gruppen) {
    const x0 = Math.min(...g.map(p => p[0])), x1 = Math.max(...g.map(p => p[0])), y1 = Math.max(...g.map(p => p[1]));
    let n = 0;
    for (const [ax, ay] of [[x0 - 2, y1], [x1 + 2, y1], [x0 + 1, y1 + 2], [x1 - 1, y1 + 2]]) {
      if (n >= 2) break;
      const p = D.suche(ax, ay, 3, (x, y) => D.boden(x, y) && D.sperrbar([[x, y]]));
      if (!p) continue;
      const teile = D.wahl(RAST).map(([dx, dy, id]) => [p[0] + dx, p[1] + dy, B(id)]);
      if (D.gruppe(teile, 'Rastplatz')) n++;
    }
  }
  // 5. Hauswände: Krüge, Kisten, Fässer, Holz, Heu
  wandKram(D, built, [S.krug, S.krug, S.kiste, S.kisteGut, S.kisteKorn, S.fass, S.heu, S.holz, S.eimer], { max: 3, wkeit: 0.4 });
  // 6. Laternen am Hauptweg und am Platz
  const platz = []; for (let y = -D.R; y <= D.R; y++) for (let x = -D.R; x <= D.R; x++) if (kindOf(P.g(x, y, 1)) === P.st.plaza) platz.push([x, y]);
  laternenSetzen(D, [...D.hauptListe, ...platz], S.laterne, 5);
  // 7. Sandflächen: Kakteen, Trockenbüsche, Felsen, Heuballen und Krüge in kleinen Gruppen; dazu Dornen, Gras und Blumen
  const FORMEN = [[[0, 0, S.kaktus]], [[0, 0, S.kaktus], [1, 0, S.felsBraun]], [[0, 0, S.trocken], [1, 0, S.trocken]], [[0, 0, S.trocken]], [[0, 0, S.felsBraun], [1, 0, S.fels]],
    [[0, 0, S.felsBraun]], [[0, 0, S.heu], [1, 0, S.heu]], [[0, 0, S.krug], [1, 0, S.kiste]]];
  const flaeche = flaecheDe(22);
  D.streue(D.mische(flaeche.slice()), FORMEN, { max: 20, abstand: 4, was: 'Kaktus/Fels/Trockenbusch' });
  for (const [x, y] of flaeche) if (D.r() < 0.07) D.klein(x, y, B(D.wahl([...S.dorn, ...S.dorn, ...S.gras, ...S.blumen])), 'Dornen/Gras/Blumen');
  fensterUndEcken(D, built, S.kaesten, S.blumen, 0.7);
  D.abschluss(vorherOffen);
}
