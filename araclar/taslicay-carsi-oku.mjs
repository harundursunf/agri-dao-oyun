// Taşlıçay çarşısındaki binaları oyundaki gibi (mahalleVeriHazirla + bulvar taşıması) kurup listeler: node araclar/taslicay-carsi-oku.mjs [x0 x1 z0 z1 enAzKat]
import fs from 'node:fs';
import { mahalleVeriHazirla } from '../ornek/mahalle.js';
const V = 'ornek/veri/taslicay/', oku = (f) => JSON.parse(fs.readFileSync(V + f));
export function sehirKur() {
  const sehir = oku('sehir.json'), L = oku('mahalle/liste.json'), M = [...L, 'sinirlar'].map((ad) => { try { return oku(`mahalle/${ad}.json`); } catch { return null; } });
  const duzen = {}; mahalleVeriHazirla(sehir, duzen, M.filter(Boolean)); return sehir;
}
export const orta = (p) => { let x = 0, z = 0; for (let i = 0; i < p.length; i += 2) { x += p[i]; z += p[i + 1]; } return [(x * 2) / p.length, (z * 2) / p.length]; };
if (process.argv[1]?.endsWith('taslicay-carsi-oku.mjs')) {
  const [x0 = -340, x1 = 150, z0 = -470, z1 = 60, k = 3] = process.argv.slice(2).map(Number), S = sehirKur();
  for (const b of S.binalar) { const [x, z] = orta(b.p); if (x < x0 || x > x1 || z < z0 || z > z1 || (b.kat ?? 0) < k) continue; console.log(b.id, 'kat', b.kat, x.toFixed(0), z.toFixed(0), b.dukkan ? 'DUK' : '', JSON.stringify(b.p), JSON.stringify(b.ek)); }
}
