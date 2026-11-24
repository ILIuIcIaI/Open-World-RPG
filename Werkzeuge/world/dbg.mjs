import { buildWorld, MW } from './worldgen.mjs';
const c = buildWorld();
const s = c.dungeons.find(d => d.name === 'Schattenturm');
const i = s.my * MW + s.mx;
console.log('Schattenturm', s.mx, s.my, 'BIO', c.BIO[i], 'L', c.L[i], 'WALL', c.WALLK[i]);
// Umgebung: Stufen in 40er Schritten nach Sueden
for (let y = s.my; y < s.my + 260; y += 10) { let row = ''; for (let x = s.mx - 120; x < s.mx + 120; x += 6) { const j = y * MW + x; row += c.WALLK[j] ? '#' : c.BIO[j] <= 1 ? '~' : c.BIO[j] === 12 || c.BIO[j] === 11 ? 'w' : String(c.L[j]); } console.log(String(y).padStart(4), row); }
