// Kasabanın ağaçlarını seyreltir (patnos-kirp'ten sonra, en son adım): oyun bütün ağaçları her karede birden çizer (sokak.js → koyAgacKur), 70 bin ağaç telefona ağır.
//   node araclar/patnos-agac-seyrelt.mjs [--yaz]     yazmazsa yalnız sayar. İkinci koşu bir şey değiştirmez; bir parça yeniden kurulursa yine koşulmalı.
//   Kural (boy uydudan ölçülü): 7 m ve üstü hep kalır; 6–7 m yola 45 m'den, 4–6 m yola 20 m'den yakınsa kalır; 4 m'den kısası çıkar.
//   Seyreltilmemiş hâl: ciktilar/onbellek/patnos/mahalle-agac-tam/
import fs from 'node:fs';
const YAZ = process.argv.includes('--yaz'), D = 'ornek/veri/patnos/', YEDEK = 'ciktilar/onbellek/patnos/mahalle-agac-tam/', oku = (a) => JSON.parse(fs.readFileSync(D + a)), H = 50, G = new Map();
const L = oku('mahalle/liste.json'), M = L.map((f) => [f, oku(`mahalle/${f}.json`)]), yol = [...oku('sehir.json').yollar, ...M.flatMap(([, J]) => J.yollar ?? [])];
for (const y of yol) { if (y.kaldir || !y.p) continue; const p = y.p.flat(); for (let i = 2; i < p.length; i += 2) { const dx = p[i] - p[i - 2], dz = p[i + 1] - p[i - 1], n = Math.max(1, Math.ceil(Math.hypot(dx, dz) / 8)); for (let k = 0; k <= n; k++) { const x = p[i - 2] + (dx * k) / n, z = p[i - 1] + (dz * k) / n, a = `${Math.floor(x / H)},${Math.floor(z / H)}`; (G.get(a) ?? G.set(a, []).get(a)).push(x, z); } } }
const yakin = (x, z, r) => { const i = Math.floor(x / H), j = Math.floor(z / H); for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) { const q = G.get(`${i + a},${j + b}`) ?? []; for (let k = 0; k < q.length; k += 2) if (Math.hypot(q[k] - x, q[k + 1] - z) < r) return true; } return false; };
const kalir = ([x, z, , boy]) => boy >= 7 || (boy >= 6 ? yakin(x, z, 45) : boy >= 4 && yakin(x, z, 20));
let once = 0, sonra = 0; const az = [];
for (const [f, J] of M) { let a = 0, b = 0; for (const q of J.parcalar ?? []) if (q.agaclar) { a += q.agaclar.length; q.agaclar = q.agaclar.filter(kalir); b += q.agaclar.length; }
  once += a; sonra += b; if (a > 100 && b / a < 0.35) az.push(`${f} ${a}→${b}`);
  if (YAZ && a !== b) { const y = `${D}mahalle/${f}.json`; fs.mkdirSync(YEDEK, { recursive: true }); fs.copyFileSync(y, `${YEDEK}${f}.json`); fs.writeFileSync(y, JSON.stringify(J)); } }
console.log(`ağaç ${once} → ${sonra}${YAZ ? ' (yazıldı)' : ''}`); if (az.length) console.log('çok seyrelen:', az.join(', '));
