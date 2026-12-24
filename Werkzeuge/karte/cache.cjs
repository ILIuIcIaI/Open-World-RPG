// Cache-Ordner der interaktiven Karte: data.json (extract.cjs) und img/ (render_all.cjs).
// Standard: Builds/karte-cache. Fuer Probebauten anderswo: Umgebungsvariable KARTE_CACHE=<Ordner>.
const path = require('path');
module.exports = process.env.KARTE_CACHE ? path.resolve(process.env.KARTE_CACHE) : path.join(__dirname, '../../Builds/karte-cache');
