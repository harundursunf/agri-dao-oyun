// Ölçülmüş (elle eklenmemiş) binalardan fazlalık olanları bulur, 'sil' satırı basar: başka binanın üstüne binen küçükler, yolun üstünde kalan tente/araç lekeleri.
//   node araclar/ilce-ayikla.mjs <ciktilar/mahalle/<ilçe>/<ad>> [--kirp]   (araclar/ilce-kipi.mjs <ilçe> ayikla <ad> [--kirp] bunu koşup uygular)
import fs from 'node:fs'; import path from 'node:path';
const K = process.argv[2], T = JSON.parse(fs.readFileSync(path.join(K, 'taban.json'))), Y = JSON.parse(fs.readFileSync(path.join(K, 'yol-son.json'))).yollar, ELLE = 2000, A = 0.5;
const ic = (p, x, z) => { let c = false; for (let i = 0, j = p.length - 2; i < p.length; j = i, i += 2) if ((p[i + 1] > z) !== (p[j + 1] > z) && x < (p[j] - p[i]) * (z - p[i + 1]) / (p[j + 1] - p[i + 1]) + p[i]) c = !c; return c; };
for (const b of T) { // tabanın 0,5 m'lik noktaları
  const xs = b.p.filter((_, i) => i % 2 === 0), zs = b.p.filter((_, i) => i % 2); b.k = [Math.min(...xs), Math.min(...zs), Math.max(...xs), Math.max(...zs)]; b.n = [];
  for (let x = b.k[0] + A / 2; x < b.k[2]; x += A) for (let z = b.k[1] + A / 2; z < b.k[3]; z += A) if (ic(b.p, x, z)) b.n.push(x, z);
  b.alan = b.n.length / 2 * A * A;
}
const sil = new Map();
const sira = [...T].sort((a, b) => (a.no >= ELLE) - (b.no >= ELLE) || a.alan - b.alan); // önce küçük ölçülmüşler elenir
for (const b of sira) {
  if (typeof b.no !== 'number' || b.no >= ELLE || !b.alan) continue; // yazı numaralı: komşu parçanın binası, burada silinmez
  for (const c of T) {
    if (c === b || sil.has(c.no) || (typeof c.no === 'number' && c.no < ELLE && c.alan < b.alan) || c.k[0] > b.k[2] || c.k[2] < b.k[0] || c.k[1] > b.k[3] || c.k[3] < b.k[1]) continue;
    let n = 0; for (let i = 0; i < b.n.length; i += 2) if (ic(c.p, b.n[i], b.n[i + 1])) n++;
    const o = n * A * A; if (o > 0.3 * b.alan || (b.alan < 60 && o > 0.12 * b.alan)) { sil.set(b.no, `${Math.round(100 * o / b.alan)}% #${c.no}`); break; }
  }
  if (sil.has(b.no) || b.alan > 90) continue;
  let n = 0; const S = []; for (const y of Y) for (let i = 2; i < y.p.length; i += 2) { const [x1, z1, x2, z2] = y.p.slice(i - 2, i + 2), g = y.g / 2; if (Math.min(x1, x2) - g < b.k[2] && Math.max(x1, x2) + g > b.k[0] && Math.min(z1, z2) - g < b.k[3] && Math.max(z1, z2) + g > b.k[1]) S.push([x1, z1, x2 - x1, z2 - z1, g * g]); }
  if (S.length) for (let i = 0; i < b.n.length; i += 2) if (S.some(([x, z, a, c, g]) => { const t = Math.max(0, Math.min(1, ((b.n[i] - x) * a + (b.n[i + 1] - z) * c) / (a * a + c * c || 1))); return (b.n[i] - x - t * a) ** 2 + (b.n[i + 1] - z - t * c) ** 2 < g; })) n++;
  if (n * A * A > 0.25 * b.alan) sil.set(b.no, `yolda ${Math.round(100 * n * A * A / b.alan)}%`);
}
// --kirp: silinmeyen ama asfalta 0,4 m'den çok giren ölçülmüş binanın o yanı kesilir; geriye yarısından azı kalırsa bina silinir (dış mahallelerde elle düzeltme yerine)
const ekle = [];
if (process.argv.includes('--kirp')) {
  const BS = JSON.parse(fs.readFileSync(path.join(K, 'bina-son.json'))), S0 = new Map((BS.binalar ?? BS).map((b) => [b.no, b])), { egiklik: E } = (await import(`./ilce/${path.basename(path.dirname(path.resolve(K)))}.mjs`)).default, KX = E.k * Math.sin(E.aci * Math.PI / 180) * 3, KZ = -E.k * Math.cos(E.aci * Math.PI / 180) * 3;
  const alan = (p) => Math.abs(p.reduce((t, v, i) => t + (i % 2 ? 0 : v * p[(i + 3) % p.length] - p[(i + 2) % p.length] * p[i + 1]), 0)) / 2;
  for (const b of T) {
    if (typeof b.no !== 'number' || b.no >= ELLE || sil.has(b.no) || !b.alan) continue; let p = b.p.slice(), kesik = false; const cx = b.p.filter((_, i) => i % 2 === 0).reduce((a, c) => a + c, 0) * 2 / b.p.length, cz = b.p.filter((_, i) => i % 2).reduce((a, c) => a + c, 0) * 2 / b.p.length;
    for (const y of Y) for (let i = 2; i < y.p.length; i += 2) {
      const [x1, z1, x2, z2] = y.p.slice(i - 2, i + 2), L = Math.hypot(x2 - x1, z2 - z1), g = y.g / 2; if (L < 0.5 || Math.min(x1, x2) - g > b.k[2] || Math.max(x1, x2) + g < b.k[0] || Math.min(z1, z2) - g > b.k[3] || Math.max(z1, z2) + g < b.k[1]) continue;
      const ux = (x2 - x1) / L, uz = (z2 - z1) / L; let en = 0; // bu parçanın önündeki en derin giriş
      for (let q = 0; q < b.n.length; q += 2) { const t = (b.n[q] - x1) * ux + (b.n[q + 1] - z1) * uz; if (t < 0 || t > L) continue; const d = Math.abs((b.n[q + 1] - z1) * ux - (b.n[q] - x1) * uz); if (g - d > en) en = g - d; }
      if (en < 0.4) continue; const yan = Math.sign((cz - z1) * ux - (cx - x1) * uz) || 1, uz0 = (x, z) => yan * ((z - z1) * ux - (x - x1) * uz) - g - 0.3, r = [];
      for (let q = 0; q < p.length; q += 2) { const a = [p[q], p[q + 1]], c = [p[(q + 2) % p.length], p[(q + 3) % p.length]], da = uz0(...a), dc = uz0(...c); if (da >= 0) r.push(...a); if (da >= 0 !== dc >= 0) { const t = da / (da - dc); r.push(a[0] + (c[0] - a[0]) * t, a[1] + (c[1] - a[1]) * t); } }
      p = r; kesik = true; if (p.length < 6) break;
    }
    if (!kesik) continue; const o = S0.get(b.no), kalan = p.length < 6 ? 0 : alan(p); sil.set(b.no, `kırpıldı ${Math.round(100 * kalan / alan(b.p))}%`); if (kalan < 0.5 * alan(b.p) || kalan < 18) continue;
    ekle.push(`e ${b.kat} ${{ duz: 'd', kirma: 'k', besik: 'b' }[o?.cati] ?? 'd'} ${p.reduce((t, v, i) => t + (i % 2 ? ',' + (v - KZ * b.kat).toFixed(1) : ' ' + (v - KX * b.kat).toFixed(1)), '').trim()} | #${(o?.r ?? [150, 145, 135]).map((v) => Math.round(v).toString(16).padStart(2, '0')).join('')}`);
  }
}
console.error([...sil].map(([n, s]) => `${n} (${s})`).join(' · ')); if (sil.size) console.log('sil ' + [...sil.keys()].join(' '));
if (ekle.length) console.log('kare 0 0 1\n' + ekle.join('\n'));
