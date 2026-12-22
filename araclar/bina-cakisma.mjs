// node araclar/bina-cakisma.mjs [önek] [en az m²] — oyundaki hâliyle (bütün mahalle dosyaları) birbirine giren bina tabanları. Tarayıcısız.
import fs from 'node:fs';
import { mahalleVeriHazirla, icindeMi, MAHALLELER, parcaDonusum } from '../ornek/mahalle.js';
const oku = (f) => JSON.parse(fs.readFileSync(new URL('../ornek/veri/' + f, import.meta.url))), onek = process.argv[2] ?? 'g-', esik = +(process.argv[3] ?? 4);
const S = oku('sehir.json'); mahalleVeriHazirla(S, {}, [...MAHALLELER, 'sinirlar'].map((a) => oku(`mahalle/${a}.json`)));
const D = parcaDonusum({ merkez: [-4000, -2750], aci: 37 });
const B = S.binalar.map((b) => { let k = [1e9, 1e9, -1e9, -1e9]; for (let i = 0; i < b.p.length; i += 2) k = [Math.min(k[0], b.p[i]), Math.min(k[1], b.p[i + 1]), Math.max(k[2], b.p[i]), Math.max(k[3], b.p[i + 1])]; return { b, k }; });
let say = 0;
for (const q of B) if (q.b.id.startsWith(onek)) for (const r of B) { if (r === q || (r.b.id.startsWith(onek) && r.b.id < q.b.id)) continue;
  const x0 = Math.max(q.k[0], r.k[0]), x1 = Math.min(q.k[2], r.k[2]), z0 = Math.max(q.k[1], r.k[1]), z1 = Math.min(q.k[3], r.k[3]); if (x1 - x0 < 0.4 || z1 - z0 < 0.4) continue;
  let n = 0; for (let x = x0 + 0.25; x < x1; x += 0.5) for (let z = z0 + 0.25; z < z1; z += 0.5) if (icindeMi(x, z, q.b.p) && icindeMi(x, z, r.b.p)) n++;
  if (n * 0.25 >= esik) { say++; const [u, v] = D.yerel((x0 + x1) / 2, (z0 + z1) / 2); console.log(`${(n * 0.25).toFixed(0)} m²  ${q.b.id} (${q.b.kat}) × ${r.b.id} (${r.b.kat})  uv ${u.toFixed(0)},${v.toFixed(0)}`); } }
console.log(say ? say + ' çakışma' : 'çakışma yok');
