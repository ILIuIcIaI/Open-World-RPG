// Fuehrt das Skript der Karte in Node aus, ohne Browser: So prueft verify.cjs Suche und Anzeige mit dem echten Code von viewer.html.
// oeffne(html, data?) -> { daten, suche(text), klick(attribut, wert) }   suche und klick liefern danach das HTML der Seitenleiste
//   html: Inhalt von viewer.html (dann mit data) oder einer fertigen Karte (Daten stecken schon darin)
//   klick('sel', '{"map":31,...}') wirkt wie ein Klick auf ein Element mit data-sel, ebenso 'ref', 'open', 'tab', 'town', 'go'
const vm = require('vm');

function oeffne(html, data) {
  if (data) html = html.replace('/*__DATA__*/null', () => JSON.stringify(data)).replace('/*__IMG__*/null', '{}');
  // nichts: nimmt jeden Zugriff und jeden Aufruf an (Zeichenflaeche, Klassen, Stile)
  const nichts = new Proxy(function () {}, { get: (t, k) => k === Symbol.toPrimitive ? () => 0 : nichts, set: () => true, apply: () => nichts, construct: () => nichts });
  const hoerer = {}, elemente = {};
  const element = (name, eigen) => new Proxy({ addEventListener: (typ, f) => { hoerer[name + ' ' + typ] = f; }, querySelector: () => null, querySelectorAll: () => [],
    getBoundingClientRect: () => ({ left: 0, top: 0, width: 1000, height: 800 }), ...eigen }, { get: (t, k) => k in t ? t[k] : nichts, set: (t, k, v) => { t[k] = v; return true; } });
  let fenster = null;   // Fenster eines Gegenstands: haengt ueber der Seitenleiste (setPanelPop)
  elemente['#panel'] = element('#panel', { prepend: e => { fenster = e; } });
  const document = element('document', { querySelector: s => elemente[s] = elemente[s] || element(s), createElement: s => element(s) });
  const welt = vm.createContext({ document, window: element('window', { devicePixelRatio: 1 }), localStorage: { getItem: () => null },
    requestAnimationFrame: () => 1, setTimeout: f => { f(); return 1; }, clearTimeout: () => {}, ResizeObserver: nichts });
  for (const m of html.matchAll(/<script>([\s\S]*?)<\/script>/g)) vm.runInContext(m[1], welt);
  const tu = (ziel, ereignis) => { fenster = null; hoerer[ziel](ereignis); return (fenster ? fenster.innerHTML : '') + elemente['#panel'].innerHTML; };
  return {
    daten: vm.runInContext('DATA', welt),
    suche: text => tu('#search input', { target: { value: text } }),
    klick: (attribut, wert) => tu('document click', { target: { closest: () => ({ dataset: { [attribut]: wert } }) } }),
  };
}
module.exports = { oeffne };
