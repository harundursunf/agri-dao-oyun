// Kayık duran bir yolu, uydudan okunan yeni orta çizgiye oturtur; ortak köşeleri paylaşan bütün yolları birlikte taşır (ilce-dugum.mjs ile).
//   node araclar/ilce-yol-tasi.mjs <ilçe> <ad> <yol no> "x,z x,z …" [enÇok=14] [--uygula]      (dünya metre; ad: yolu ölçen parça. --uygula yoksa yalnız kaç metre kayacağını yazar)
// Çizginin iki ucunun ötesindeki köşelere dokunmaz. Sonunda ilce-dugum'un adını yazdığı parçalarda 'hepsi' yeniden koşulur.
import fs from 'node:fs'; import path from 'node:path'; import { spawnSync } from 'node:child_process';
const [ilce, ad, no, cizgi, en] = process.argv.slice(2), UY = process.argv.includes('--uygula'), KOK = path.join(import.meta.dirname, '..'), EN = +en || 14;
if (!cizgi) { console.error('kullanım: node araclar/ilce-yol-tasi.mjs <ilçe> <ad> <yol no> "x,z x,z …" [enÇok] [--uygula]'); process.exit(1); }
const C = cizgi.trim().split(/\s+/).map((q) => q.split(',').map(Number)), y = JSON.parse(fs.readFileSync(path.join(KOK, `ciktilar/mahalle/${ilce}/${ad}/yol-son.json`), 'utf8')).yollar.find((q) => q.i === +no); if (!y) throw new Error(`${no} numaralı yol ${ad} parçasında yok`);
const T = []; let top = 0, enB = 0;
for (let i = 0; i < y.p.length; i += 2) {
  const x = y.p[i], z = y.p[i + 1]; let e = 1e9, b = null, uc = false;
  for (let k = 1; k < C.length; k++) { const [ax, az] = C[k - 1], dx = C[k][0] - ax, dz = C[k][1] - az, t = ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz), s = Math.max(0, Math.min(1, t)), d = Math.hypot(ax + dx * s - x, az + dz * s - z); if (d < e) { e = d; b = [ax + dx * s, az + dz * s]; uc = (k === 1 && t < 0) || (k === C.length - 1 && t > 1); } }
  if (uc || e > EN || e < 0.25) continue; T.push(`${x.toFixed(2)},${z.toFixed(2)}>${b[0].toFixed(2)},${b[1].toFixed(2)}`); top += e; enB = Math.max(enB, e);
}
console.log(`yol ${no}: ${y.p.length / 2} köşeden ${T.length} tanesi taşınır, ortalama ${(top / (T.length || 1)).toFixed(1)} m, en çok ${enB.toFixed(1)} m`);
if (UY && T.length) { const r = spawnSync(process.execPath, ['araclar/ilce-dugum.mjs', ilce, ad, ...T], { cwd: KOK, encoding: 'utf8' }); console.log([...(r.stdout + r.stderr).matchAll(/^(== \S+|UYARI.*|.*[Ee]rror.*)$/gm)].map((m) => m[1]).slice(0, 20).join('\n')); process.exit(r.status ?? 1); }
