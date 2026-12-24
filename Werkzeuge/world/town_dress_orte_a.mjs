// Dichtere, volkstypische Ausstattung für Lindenfeld (Grünvolk, Bauerndorf) und Kreuzweg (Handelsknoten, Rastplatz).
// Läuft wie town_dress.mjs (Frostwacht, Möwenkap) in towns.mjs nach P.decorate und vor pruneFinds, mit eigenem Zufall
// je Ort; Häuser, Wege, Funde und alles Übrige bleiben, andere Orte merken davon nichts. Keine neuen Ereignisse.
// Regeln: siehe town_dress.mjs (nichts auf Wege, vor Türen, Tore, Marktstände, Wegenden, neben Ereignisse, in Suchfelder
// von Nischenfiguren; keine neue Engstelle, keine neue Sackgasse; kein Brunnen 75/147, kein Feuer 83/84).
// Der Block bis "Laternen" ist unverändert aus town_dress.mjs übernommen (dort nicht exportiert).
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
    if (!istWeg(0, 0)) { console.log(`  WARNUNG ${P.t.name}: Ortsmitte liegt auf keinem Weg`); this.start = RING.find(([x, y]) => istWeg(x, y)) || [0, 0]; }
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
// Lindenfeld (Grünvolk, Bauerndorf in der Grünmark): Heuhaufen und Brennholz an den Hofseiten der Häuser, Heu- und
// Holzlager auf den Wiesen, Vogelscheuchen neben den Gärten, Beerensträucher und Farne, Blumenbeete und Laub unter den
// Bäumen, Trittsteine, Eimer und Fässer; keine Laternen (das Dorf geht mit dem Tageslicht)
// ---------------------------------------------------------------------------------------------------------------
const GRUEN_ = { heu: 184, holz: 106, stamm: 100, stumpf: 92, stumpfMoos: 179, fass: 77, kiste: 116, kisteA: 117, kisteB: 118, eimer: 81, eimerWasser: 82, topf: 80,
  scheuche: 104, busch: 102, strauch: 181, farn: 182, fels: 95, steine: 107, blumen: [96, 97, 98, 99], beet: 186, gras: [88, 89, 90, 91], laub: 188, tritt: 76 };

export function dressLindenfeld(P) {
  const D = new Ausstatter(P, P.t.mx * 7919 + P.t.my * 104729 + 4011);
  const S = GRUEN_, B_ = (P.cozy && P.cozy.B_) || {}, built = (P.cozy && P.cozy.built) || [];
  D.hauptwege(['inn', 'shop', 'smith', 'elder']);
  D.schuetzeFiguren();
  const vorherOffen = D.unerreichbar();
  const flaeche = []; for (let y = -D.R; y <= D.R; y++) for (let x = -D.R; x <= D.R; x++) flaeche.push([x, y]);

  // 1. Hofseiten der Häuser: Heuhaufen, Brennholz, Stämme, Fässer, Kisten, Eimer; höchstens 4 je Haus, bevorzugt an den Seiten und hinten
  const WANDKRAM = [S.heu, S.heu, S.holz, S.holz, S.stamm, S.fass, S.kiste, S.kisteA, S.eimer, S.topf];
  for (const b of built) {
    const seiten = [];
    for (let y = b.y + 1; y <= b.y + b.roof + 1; y++) { seiten.push([b.x - 1, y]); seiten.push([b.x + b.w, y]); }
    for (let x = b.x; x < b.x + b.w; x++) seiten.push([x, b.y - 1]);
    D.mische(seiten);
    let n = 0;
    for (const [x, y] of seiten) {
      if (n >= 5 || D.r() > 0.6) continue;
      const id = D.wahl(WANDKRAM);
      if (D.objekt(x, y, B(id), id === S.heu ? 'Heuhaufen' : id === S.holz || id === S.stamm ? 'Holz' : 'Fass/Kiste/Eimer')) n++;
    }
  }
  // 1b. grüne Banner (Wappentuch des Grünvolks) neben der Tür von Gasthaus und Haus der Ältesten
  for (const s of ['inn', 'elder']) {
    const H = B_[s]; if (!H) continue;
    for (const dx of [-1, 1]) if (D.wand(H.x + dx, H.y - 1, C(36))) { if (D.wand(H.x + dx, H.y, C(44))) D.zaehle('Banner'); else P.s(H.x + dx, H.y - 1, 2, 0); }
  }
  // 2. Landwirtschaft: Eimer an Küche und Laden, Heu und Fässer an der Schmiede
  for (const [s, ids] of [['inn', [S.fass, S.eimerWasser]], ['shop', [S.kiste, S.kisteB]], ['smith', [S.holz, S.stamm, S.eimerWasser]], ['farmE', [S.heu, S.heu, S.fass]], ['home', [S.holz, S.eimer]]]) {
    const H = B_[s]; if (!H) continue;
    for (const id of ids) {
      const p = D.suche(H.outX, H.outY, 6, (x, y) => !D.haupt.has(K(x, y)) && Math.hypot(x - H.outX, y - H.outY) >= 2 && D.boden(x, y) && D.sperrbar([[x, y]]));
      if (p) { D.setze(p[0], p[1], B(id)); D.zaehle(id === S.heu ? 'Heuhaufen' : id === S.holz || id === S.stamm ? 'Holz' : 'Fass/Kiste/Eimer'); }
    }
  }
  // 3. Vogelscheuchen neben den eingezäunten Gärten und Feldern (Zaun in der Nähe, nicht davor)
  const zaeune = []; for (const [x, y] of flaeche) if (D.zaun(x, y)) zaeune.push([x, y]);
  const nahZaun = (x, y) => zaeune.some(([a, b]) => Math.hypot(a - x, b - y) <= 3.5);
  let scheuchen = 0; const sp = [];
  for (const [x, y] of D.mische(flaeche.slice())) {
    if (scheuchen >= 3) break;
    if (!nahZaun(x, y) || sp.some(([a, b]) => Math.hypot(a - x, b - y) < 10) || zaeune.some(([a, b]) => Math.hypot(a - x, b - y) < 2)) continue;
    if (N8.some(([a, b]) => D.weg(x + a, y + b)) || !D.boden(x, y) || !D.sperrbar([[x, y]])) continue;
    D.setze(x, y, B(S.scheuche)); D.zaehle('Vogelscheuche'); sp.push([x, y]); scheuchen++;
  }
  // 4. Lager und Büsche auf den Wiesen: Heu, Holz, Beerensträucher, Farne, Felsbrocken in kleinen Gruppen
  const FORMEN = [
    [[0, 0, S.heu], [1, 0, S.heu]], [[0, 0, S.heu], [1, 0, S.heu], [0, 1, S.heu]], [[0, 0, S.heu], [1, 0, S.holz]], [[0, 0, S.holz], [1, 0, S.holz], [2, 0, S.stamm]],
    [[0, 0, S.stamm], [1, 0, S.stumpf]], [[0, 0, S.strauch], [1, 0, S.busch]], [[0, 0, S.strauch], [1, 0, S.strauch]], [[0, 0, S.busch], [1, 0, S.farn]], [[0, 0, S.farn], [1, 1, S.busch]],
    [[0, 0, S.stumpfMoos], [1, 0, S.farn]], [[0, 0, S.fels], [1, 0, S.steine]], [[0, 0, S.busch]], [[0, 0, S.strauch]]
  ];
  D.streue(D.mische(flaeche.slice()), FORMEN, { max: 40, abstand: 3.5, was: 'Heu/Holz/Strauch' });
  // 5. Blumenbeete: Blütenflecken und Blumen in kleinen Beeten auf den freien Wiesen, dazu Laub unter den Bäumen
  const beete = D.mische(flaeche.slice());
  let nb = 0; const bp = [];
  for (const [x, y] of beete) {
    if (nb >= 16) break;
    if (bp.some(([a, b]) => Math.hypot(a - x, b - y) < 4.5)) continue;
    const feld = [[0, 0], [1, 0], [0, 1], [1, 1]].map(([a, b]) => [x + a, y + b]);
    if (!feld.every(([a, b]) => D.boden(a, b, true) && !D.weg(a, b))) continue;
    for (const [a, b] of feld) D.klein(a, b, B(D.r() < 0.6 ? S.beet : D.wahl(S.blumen)), 'Beet');
    bp.push([x, y]); nb++;
  }
  // 6. Trittsteine, Gras, Laub: begehbare Kleinigkeiten auf den freien Wiesen
  for (const [x, y] of flaeche) if (D.r() < 0.11) D.klein(x, y, B(D.wahl([...S.gras, S.laub, S.laub, S.tritt, S.steine])), 'Gras/Laub/Trittstein');
  D.abschluss(vorherOffen);
}

// ---------------------------------------------------------------------------------------------------------------
// Kreuzweg (Handelsknoten und Rastplatz): Laternen an Hauptweg und Plätzen, Warenstapel aus Kisten und Fässern an den
// Handelshäusern, Anbindebalken vor Rasthaus, Stall und Kontor, Heu und Tränke am Stall, Wegweiser an der Kreuzung,
// Banner an Rasthaus, Kontor und Waffenhändler, Lagerplätze an den Wegen
// ---------------------------------------------------------------------------------------------------------------
const WEG_ = { fass: 77, kiste: 116, kisteA: 117, kisteB: 118, kisteC: 119, kisteDunkel: 124, kisteDunkelA: 125, kisteDunkelB: 126, eimer: 81, eimerWasser: 82, topf: 80, heu: 184, holz: 106, stamm: 100,
  stumpf: 92, balken: 85, weiser: [73, 74], laterne: [211, 219, 227], blumen: [96, 97, 98, 99, 186], gras: [88, 89, 90, 91], steine: 107, busch: 102 };

export function dressKreuzweg(P) {
  const D = new Ausstatter(P, P.t.mx * 7919 + P.t.my * 104729 + 4012);
  const S = WEG_, B_ = (P.cozy && P.cozy.B_) || {}, built = (P.cozy && P.cozy.built) || [];
  D.hauptwege(['inn', 'shop', 'smith', 'stall']);
  D.schuetzeFiguren();
  const vorherOffen = D.unerreichbar();
  const flaeche = []; for (let y = -D.R; y <= D.R; y++) for (let x = -D.R; x <= D.R; x++) flaeche.push([x, y]);
  const amWeg = (x, y) => N4.some(([a, b]) => D.weg(x + a, y + b));
  const amHaupt = (x, y, max) => D.abstandHaupt(x, y) <= max;

  // 1. Laternen (Eisenlaterne): zuerst am Hauptweg und an den Plätzen, dann an den Gassen, 7 Felder auseinander
  const platz = []; for (const [x, y] of flaeche) if (kindOf(P.g(x, y, 1)) === P.st.plaza) platz.push([x, y]);
  laternenSetzen(D, [...D.hauptListe, ...platz], S.laterne, 10);
  // 2. Banner neben der Tür: orange am Rasthaus und am Waffenhändler, blau am Handelskontor
  for (const [s, oben, unten] of [['inn', 32, 40], ['shop', 34, 42], ['smith', 32, 40]]) {
    const H = B_[s]; if (!H) continue;
    for (const dx of [-1, 1]) if (D.wand(H.x + dx, H.y - 1, C(oben))) { if (D.wand(H.x + dx, H.y, C(unten))) D.zaehle('Banner'); else P.s(H.x + dx, H.y - 1, 2, 0); }
  }
  // 3. Warenstapel an den Handelshäusern: Kontor Kisten und Fässer, Rasthaus Fässer und Töpfe, Waffenhändler Holz und Eimer,
  //    Stall Heu, Tränke (Wasserbecken) und Holz; höchstens 6 Felder um die Tür, nie auf dem Hauptweg
  for (const [s, ids] of [['shop', [S.kiste, S.kisteA, S.kisteDunkel, S.fass, S.kisteB]], ['inn', [S.fass, S.fass, S.topf, S.eimerWasser]], ['smith', [S.holz, S.stamm, S.eimer, S.kisteDunkelA]],
    ['stall', [S.heu, S.heu, S.heu, S.eimerWasser, S.eimerWasser, S.holz]]]) {
    const H = B_[s]; if (!H) continue;
    for (const id of ids) {
      const p = D.suche(H.outX, H.outY, 7, (x, y) => !D.haupt.has(K(x, y)) && Math.hypot(x - H.outX, y - H.outY) >= 2 && D.boden(x, y) && D.sperrbar([[x, y]]));
      if (p) { D.setze(p[0], p[1], B(id)); D.zaehle(id === S.heu ? 'Heu' : id === S.eimerWasser ? 'Tränke' : id === S.holz || id === S.stamm ? 'Holz' : 'Fass/Kiste'); }
    }
  }
  // 4. Anbindebalken (Absperrbalken, zwei Felder breit) am Wegrand vor Rasthaus, Stall und Kontor, 3 bis 8 Felder von der Tür
  for (const s of ['inn', 'stall', 'shop']) {
    const H = B_[s]; if (!H) continue;
    const anker = RING.map(([dx, dy]) => [H.outX + dx, H.outY + dy]).filter(([x, y]) => Math.hypot(x - H.outX, y - H.outY) >= 3 && Math.hypot(x - H.outX, y - H.outY) <= 8 && amWeg(x, y) && amWeg(x + 1, y));
    D.streue(anker, [[[0, 0, S.balken], [1, 0, S.balken]]], { max: 1, abstand: 99, was: 'Anbindebalken', ohneWeg: false });
  }
  // 5. Wegweiser (Schild auf Pfosten) neben dem Weg nahe der Kreuzung, zwei Stück
  const weiser = [];
  for (let n = 0; n < 2; n++) {
    const p = D.suche(0, 0, 9, (x, y) => amWeg(x, y) && Math.hypot(x, y) >= 3 && weiser.every(([a, b]) => Math.hypot(a - x, b - y) >= 6) && D.boden(x, y) && D.sperrbar([[x, y]]));
    if (p) { D.setze(p[0], p[1], B(S.weiser[n])); D.zaehle('Wegweiser'); weiser.push(p); }
  }
  // 6. Hauswände: Kisten, Fässer, Holz und Heu an den Seitenwänden
  const WANDKRAM = [S.kiste, S.kisteA, S.kisteB, S.kisteDunkel, S.fass, S.fass, S.holz, S.heu, S.eimer, S.topf];
  for (const b of built) {
    const seiten = [];
    for (let y = b.y + 1; y <= b.y + b.roof + 1; y++) { seiten.push([b.x - 1, y]); seiten.push([b.x + b.w, y]); }
    for (let x = b.x; x < b.x + b.w; x++) seiten.push([x, b.y - 1]);
    D.mische(seiten);
    let n = 0;
    for (const [x, y] of seiten) {
      if (n >= 3 || D.r() > 0.45) continue;
      const id = D.wahl(WANDKRAM);
      if (D.objekt(x, y, B(id), id === S.holz || id === S.heu ? 'Holz/Heu' : 'Fass/Kiste')) n++;
    }
  }
  // 7. Lagerplätze an den Wegen: Stapel aus Kisten und Fässern, Heu und Holz, höchstens 5 Felder neben dem Hauptweg
  const FORMEN = [
    [[0, 0, S.kiste], [1, 0, S.kisteA], [0, 1, S.fass]], [[0, 0, S.kisteDunkel], [1, 0, S.kisteB]], [[0, 0, S.fass], [1, 0, S.fass], [2, 0, S.kisteC]], [[0, 0, S.kisteA], [0, 1, S.kisteDunkelB]],
    [[0, 0, S.fass], [1, 0, S.kisteDunkelA]], [[0, 0, S.heu], [1, 0, S.heu]], [[0, 0, S.holz], [1, 0, S.holz], [2, 0, S.stamm]], [[0, 0, S.kiste], [1, 0, S.eimerWasser]]
  ];
  const lager = flaeche.filter(([x, y]) => amHaupt(x, y, 8));
  D.streue(D.mische(lager), FORMEN, { max: 11, abstand: 4.5, was: 'Lagerplatz', ohneWeg: false });
  // 8. Gasträume: Büsche, Stümpfe und Steine in Gruppen auf den freien Wiesen
  const GRUPPEN = [[[0, 0, S.busch], [1, 0, S.busch]], [[0, 0, S.busch]], [[0, 0, S.stumpf], [1, 0, S.stamm]], [[0, 0, S.steine]], [[0, 0, S.stumpf]]];
  D.streue(D.mische(flaeche.slice()), GRUPPEN, { max: 18, abstand: 4, was: 'Busch/Stumpf' });
  // 9. Blumen an den Hausecken vor dem Haus, Gras und Steinchen auf den freien Wiesen
  for (const b of built) {
    const fy = b.y + b.roof + 2;
    for (const x of [b.x, b.x + b.w - 1]) if (D.r() < 0.6) D.klein(x, fy, B(D.wahl(S.blumen)), 'Blumen');
  }
  for (const [x, y] of flaeche) if (D.r() < 0.09) D.klein(x, y, B(D.wahl([...S.gras, S.steine])), 'Gras/Steinchen');
  D.abschluss(vorherOffen);
}
