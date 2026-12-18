// Bir noktanın çevresindeki sokak parçalarını doğrultularıyla listeler (parça açısını seçmek için).
// Kullanım: node araclar/mahalle-sokak.mjs <x> <z> [yarıçap=120]
//   açı: derece, +x'ten +z'ye (0–180); parça "aci" değeri olarak bu ya da bunun 90° farklısı kullanılır.
import fs from 'node:fs';
import path from 'node:path';
const [X, Z, R = 120] = process.argv.slice(2).map(Number);
if (!Number.isFinite(X) || !Number.isFinite(Z)) { console.error('kullanım: node araclar/mahalle-sokak.mjs <x> <z> [yarıçap]'); process.exit(1); }
const sehir = JSON.parse(fs.readFileSync(path.join(import.meta.dirname, '../ornek/veri/sehir.json'), 'utf8'));
const satir = [];
for (const y of sehir.yollar) for (let i = 2; i < y.p.length; i += 2) {
  const ax = y.p[i - 2], az = y.p[i - 1], bx = y.p[i], bz = y.p[i + 1], mx = (ax + bx) / 2, mz = (az + bz) / 2, L = Math.hypot(bx - ax, bz - az);
  const d = Math.hypot(mx - X, mz - Z); if (d > R || L < 8) continue;
  const a = ((Math.atan2(bz - az, bx - ax) * 180) / Math.PI + 360) % 180;
  satir.push([Math.round(d), (y.ad || '-').padEnd(24), y.s.padEnd(6), String(y.g).padStart(3) + ' m', `orta (${Math.round(mx)}, ${Math.round(mz)})`, `açı ${a.toFixed(0)}`, `boy ${Math.round(L)}`]);
}
satir.sort((a, b) => a[0] - b[0]);
for (const s of satir) console.log(s.slice(1).join('  '), ` (${s[0]} m)`);
