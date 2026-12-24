// Drehbuch der Szenen S1 bis S6 (Update v0.2, Punkt 5: Anfang der Geschichte) und Ziel-Anzeige (CE 3).
// Quelle: Planung/v0.2/plan-schiedsrichter-story.md, Anhang A und B (Texte unverändert, nur die Schlüssel dieser Szenen).
// Boxformat: [sprecher, ...zeilen]. 'erz' = abgedunkelte Box ohne Namen, 'info' = normale Box, 'lauf' = Lauftext, sonst SPRECHER.
// Steuerzeichen immer mit doppeltem Backslash ('\\C[6]'). {RICHTUNG} setzt story_anfang.mjs beim Bauen ein (längstes Wort: nordwestlich).
// Beim Import geprüft (Breite in 14-px-Zellen wie events.mjs zellen(), Zeilen je Box, Sprecher, Steuerzeichen); jeder Fehler bricht ab.
import { zellen } from './events.mjs';

export const SPRECHER = {
  jorin: { name: 'Jorin', face: { name: 'Actor1', index: 4 } },
  elsa: { name: 'Elsa', face: { name: 'People1', index: 5 } },
  berta: { name: 'Berta', face: { name: 'People1', index: 7 } },
  schatten: { name: '???', face: { name: 'Evil', index: 5 }, farbe: 31 },
  morvak: { name: 'Morvak', face: { name: 'Evil', index: 5 }, farbe: 31 },
  morvakAlt: { name: 'Morvak', face: { name: 'People1', index: 6 } },
  selva: { name: 'Selva', face: { name: 'Actor3', index: 7 } },
  brakka: { name: 'Brakka', face: { name: 'Actor1', index: 2 } },
  mira: { name: 'Mira', face: { name: 'Actor2', index: 3 } },
  fenn: { name: 'Fenn', face: { name: 'Actor3', index: 6 } },   // Seitenansicht v0.2: Fenn ist Actor3 Nr. 6
  ole: { name: 'Ole' }
};

export const T = {
  vorspann: [
    ['lauf', 'Vor tausend Jahren kroch die Nacht', 'aus einem Turm im Nordosten.', 'Sie fraß Felder, Wälder und Lieder.', '', 'Da schlossen sechs Völker einen Bund:', 'Wald und Berg, Sand und Moor, Frost und Meer.', 'Mit sechs Siegeln verschlossen sie das Tor,', 'und der Turm schlief tausend Jahre lang.', '', 'Doch in diesem Frühjahr wird im Norden', 'das Gras grau. Jede Nacht ein Stück mehr.', '', 'In Lindenfeld, einem Dorf in der Grünmark,', 'schläft ein Bauernsohn namens Jorin.', 'Und er träumt.']],
  vorspannFrage: [['info', 'Den Vorspann ansehen?']],
  traum: [
    ['jorin', 'Wo … bin ich hier?'],
    ['schatten', 'Ganz oben, kleiner Bauer. Im Turm,', 'den deine Völker einst verschlossen haben.'],
    ['jorin', 'Wer bist du?'],
    ['schatten', 'Einer, der wartet. Schon sehr lange.', 'Sechs Steine fehlen mir.', 'Sechs kleine Steine.']],
  traum2: [
    ['schatten', 'Und du wirst sie mir bringen.'],
    ['jorin', 'Niemals! Ich bring dir gar nichts!'],
    ['schatten', 'Oh doch. Du hörst mich ja schon.', 'Frag Berta, wer ich bin.']],
  aufwachen: [
    ['elsa', 'Jorin? … Jorin!'],
    ['jorin', 'Haah … Nur ein Traum.'],
    ['elsa', 'Du hast im Schlaf gerufen. Schon wieder.'],
    ['jorin', 'Da war ein Turm. Und ein Mann in Rüstung.', 'Ich soll Berta fragen, wer er ist.'],
    ['elsa', 'Berta? Seltsam. Sie hat heute früh', 'nach dir schicken lassen.'],
    ['elsa', 'Ihr Haus liegt {RICHTUNG} von hier.'],
    ['elsa', 'Und Jorin … Ole sagt, an den Nordfeldern', 'ist das Gras heute Nacht grau geworden.'],
    ['elsa', 'Frühstück gibt es, wenn du zurück bist.', 'Und vergiss dein Holzschwert nicht.']],
  aufwachenTipp: [['info', '\\C[6]Tipp:\\C[0] Mit Enter oder Antippen sprichst du Leute an.', 'Esc oder ein Tipp mit zwei Fingern öffnet das Menü.']],
  dorfmorgen: [
    ['jorin', 'Im Norden wird das Gras grau …', 'Ich geh besser gleich zu Berta.'],
    ['info', '\\C[6]Ziel:\\C[0] Sprich mit der Ältesten Berta.', 'Ihr Haus liegt {RICHTUNG} von hier.']],
  bertaErst: [
    ['berta', 'Jorin. Gut, dass du so schnell kommst.'],
    ['jorin', 'Berta, ich hab von einem Turm geträumt.', 'Ein Mann in Rüstung. Er sagte, ich soll', 'dich fragen, wer er ist.'],
    ['berta', '… Dann ist es schlimmer, als ich dachte.'],
    ['berta', 'Die Graufäule frisst sich vom Schattenland', 'bis an unsere Felder. Der Turm erwacht.'],
    ['berta', 'Vor tausend Jahren verschlossen ihn', 'die sechs Völker mit sechs Siegeln.', 'Jedes Volk hütet seither eins davon.'],
    ['berta', 'Jetzt hat der Schatten die Hüter vergiftet.', 'Hol die Siegel zurück: Wald, Berg, Sand,', 'Moor, Frost und Meer. Der Weg ist deiner.'],
    ['berta', 'Mit allen sechs öffnet sich das Turmtor.', 'Und nur mit ihnen schließt man es wieder.'],
    ['jorin', 'Und der Mann aus meinem Traum?'],
    ['berta', 'Darüber reden wir, wenn du zurück bist.']],
  bertaErstBienenNein: [
    ['berta', 'Fang klein an: In der Bienenhöhle', 'südöstlich von hier stimmt etwas nicht.', 'Sieh dort nach. Und nimm das hier mit.']],
  bertaErstBienenJa: [
    ['berta', 'Du warst schon in der Bienenhöhle?', 'Dann kennst du die grauen Fäden.', 'Das ist sein Werk. Nimm das hier mit.']],
  bertaGeschenk: [['info', '\\C[3]3 Heiltränke\\C[0], \\C[3]100 Gold\\C[0] und die \\C[3]Weltkarte\\C[0] erhalten!', 'Die Karte kannst du unter „Gegenstand“ benutzen.']],
  phoenixErhalten: [['info', '\\C[3]Phönixfeder\\C[0] erhalten!']],
  bertaHonig: [
    ['berta', 'Graue Fäden um die Bienenkönigin?', 'Wie Spinnweben aus Rauch …'],
    ['berta', 'Das ist die Graufäule. Sie macht selbst', 'Tiere zu Dienern des Schattens.'],
    ['berta', 'Gut gemacht, Jorin. Nimm das für den Weg.']],
  bertaAlleSechs: [
    ['berta', 'Alle sechs Siegel! Unglaublich.', 'Der Schattenturm liegt im Nordosten,', 'mitten im Schattenland. Viel Glück!']],
  bertaHinweis: [
    ['berta', 'Siegel gesammelt: \\V[1] von 6.', 'Die Völker leben weit verstreut.', 'Frag in den Gasthäusern nach dem Weg.']],
  ueberfall1: [
    ['ole', 'Jorin! Pass auf! Ein Schatten, mitten im Dorf!'],
    ['jorin', 'Was ist das für ein Ding?!']],
  ueberfallTipp: [['info', '\\C[6]Tipp:\\C[0] Im Kampf wählst du Befehle mit den', 'Pfeiltasten und Enter oder per Antippen.']],
  ueberfall2: [
    ['erz', 'Der Schatten zerfasert, aber er vergeht nicht.'],
    ['berta', 'Weiche, Schatten!', 'Hier hast du nichts verloren!']],
  ueberfall3: [
    ['schatten', 'Der Junge aus dem Traum. Wie rührend.'],
    ['schatten', 'Lauf nur, Bauernjunge.', 'Lauf zu deinen Siegeln. Ich warte.']],
  ueberfall4: [
    ['berta', 'Jorin! Bist du verletzt?'],
    ['jorin', 'Die Stimme … das war der Mann im Traum!'],
    ['berta', 'Er kennt dich also schon.', 'Dann bleibt uns keine Zeit mehr.'],
    ['berta', 'Geh, Jorin. Hol die Siegel.', 'Und komm heil wieder nach Hause.'],
    ['erz', 'Berta legt Jorin die Hand auf die Schulter.', 'Alle Wunden schließen sich.']],
  elsa1: [['elsa', 'Pass auf dich auf, Jorin.', 'Wenn du müde bist, leg dich hin.']],
  elsaRuhe: [['info', 'Alle sind wieder bei Kräften.']]
};

// Ziel-Anzeige (CE 3): die erste passende Zeile gilt. Platzhalter {k} Siegelzahl, {g} VAR 2, {n} erster fehlender Eintrag aus NAECHSTES.
// Texte ohne Steuerzeichen, höchstens 49 Zellen (wegen „Ziel: “ davor).
export const ZIELE = [
  { wenn: 'SW10', ziel: 'Die Grünmark ist gerettet. Die Welt gehört dir.', tipp: 'Geheimnisse gefunden: {g}' },
  { wenn: 'SW9', ziel: 'Besiege Morvak oben im Schattenturm.', tipp: 'Vor ihm wartet ein Heilkristall.' },
  { wenn: 'k==6', ziel: 'Zum Schattenturm im Nordosten!', tipp: 'Berta in Lindenfeld möchte dich vorher sehen.', tippMitSW22: 'Nimm alle mit, die an dich glauben.' },
  { wenn: 'VAR6>=3 && !SW21', ziel: 'Frag Berta in Lindenfeld nach ihrem Bruder.', tipp: '{n}' },
  { wenn: 'SW1 && !SW2 && k==0', ziel: 'Sieh in der Bienenhöhle nach dem Rechten.', tipp: 'Sie liegt südöstlich von Lindenfeld.' },
  { wenn: 'SW1', ziel: 'Hol die Siegel der sechs Völker: {k} von 6.', tipp: '{n}' },
  { wenn: 'sonst', ziel: 'Sprich mit der Ältesten Berta in Lindenfeld.', tipp: 'Ihr Haus hat ein rotes Dach.' }
];
// Reihenfolge wie im Walkthrough; Gegenstand-Nr. des Siegels -> Tipp
export const NAECHSTES = [[21, 'Waldsiegel: Wurzelruine, nordwestlich'], [22, 'Bergsiegel: Alte Zwergenmine, nördlich'], [23, 'Sandsiegel: Sonnengrab, östlich'], [26, 'Meersiegel: Gezeitengrotte, per Schiff'], [24, 'Moorsiegel: Versunkener Tempel, westlich'], [25, 'Frostsiegel: Eisgrotte, hoher Norden']];

// ---------- Prüfung beim Import ----------
const ohneCodes = s => s.replace(/\\[A-Za-z]+\[\d*\]/g, '').replace(/\\[.|!><^{}$G]/g, '');
const breite = s => zellen(s.replace(/\{RICHTUNG\}/g, 'nordwestlich'));
export function pruefeTexte() {
  const fehler = [];
  const zeile = (z, grenze, p) => {
    if (typeof z !== 'string') { fehler.push(`${p}: keine Zeichenkette`); return; }
    if (breite(z) > grenze) fehler.push(`${p}: ${breite(z)} > ${grenze} Zellen: ${z}`);
    if (/(^|[^\\])[CVNI]\[\d+\]/.test(ohneCodes(z))) fehler.push(`${p}: Steuerzeichen ohne Backslash: ${z}`);
  };
  for (const [k, boxen] of Object.entries(T)) boxen.forEach((b, i) => {
    const [wer, ...z] = b, p = `T.${k}[${i}]`;
    if (wer === 'lauf') { z.forEach(l => zeile(l, 55, p)); return; }
    const frei = wer === 'erz' || wer === 'info', sp = SPRECHER[wer];
    if (!frei && !sp) fehler.push(`${p}: unbekannter Sprecher ${wer}`);
    if (!z.length || z.length > (frei ? 4 : 3)) fehler.push(`${p}: ${z.length} Zeilen`);
    z.forEach(l => zeile(l, sp && sp.face ? 43 : 55, p));
  });
  const laengstes = NAECHSTES.reduce((a, [, t]) => (zellen(t) > zellen(a) ? t : a), '');
  for (const [i, z] of ZIELE.entries()) for (const f of ['ziel', 'tipp', 'tippMitSW22']) {
    if (z[f] === undefined) continue;
    const t = z[f].replace(/\{k\}/g, '6').replace(/\{g\}/g, '999').replace(/\{n\}/g, laengstes);
    if (zellen(t) > 49) fehler.push(`ZIELE[${i}].${f}: ${zellen(t)} > 49 Zellen`);
    if (/\\/.test(t)) fehler.push(`ZIELE[${i}].${f}: Steuerzeichen`);
  }
  for (const [id, t] of NAECHSTES) { if (zellen(t) > 49) fehler.push(`NAECHSTES ${id}: zu lang`); if (/\\/.test(t)) fehler.push(`NAECHSTES ${id}: Steuerzeichen`); }
  if (fehler.length) throw new Error('story_anfang_texte.mjs:\n' + fehler.join('\n'));
  return true;
}
pruefeTexte();
