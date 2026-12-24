// Deutsche Mehrzahl fuer Fund- und Truhenmeldungen (Fundstuecke, Update v0.2).
// Vorher stand dort "3 Heiltrank gefunden!" oder "Im Topf liegt 2 × Heiltrank!".
const MEHRZAHL = {
  'Heiltrank': 'Heiltränke', 'Großer Heiltrank': 'Große Heiltränke', 'Manatrank': 'Manatränke', 'Gegengift': 'Gegengifte',
  'Phönixfeder': 'Phönixfedern', 'Elixier': 'Elixiere', 'Rauchkugel': 'Rauchkugeln', 'Feuerbombe': 'Feuerbomben', 'Wanderbrot': 'Wanderbrote'
};
// anzahl(3, 'Heiltrank') -> '3 Heiltränke', anzahl(1, 'Heiltrank') -> 'Heiltrank'
export const anzahl = (n, name) => n > 1 ? `${n} ${MEHRZAHL[name] || name}` : name;
// Verb passend zur Menge: liegt / liegen
export const liegt = n => n > 1 ? 'liegen' : 'liegt';
