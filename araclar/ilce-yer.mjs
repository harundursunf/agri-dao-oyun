// İlçede oyun yerleri için boş nokta bulur (galeri, durak, akaryakıt …): yola bakan, bina ve yolla çakışmayan en yakın yer.
//   node araclar/ilce-yer.mjs <ilçe> ad=x,z,en,boy,pay[,enAzG] …     en: yola paralel, boy: yola dik (m); pay: yol kenarından uzaklık; enAzG: yolun en az genişliği
//   node araclar/ilce-yer.mjs <ilçe> yol x,z>x2,z2[>x3,z3]           iki nokta arası en kısa yol (dolmuş hattı): köşeler
import fs from 'node:fs'; import path from 'node:path';
const [ilce, ...A] = process.argv.slice(2), KOK = path.join(import.meta.dirname, '..'), M = path.join(KOK, 'ciktilar/mahalle', ilce), oku = (f) => JSON.parse(fs.readFileSync(f, 'utf8'));
const L = oku(path.join(KOK, `ornek/veri/${ilce}/mahalle/liste.json`)).filter((a) => fs.existsSync(path.join(M, a, 'taban.json')));
const son = L.map((a) => [fs.statSync(path.join(M, a, 'yol-son.json')).mtimeMs, a]).sort((a, b) => b[0] - a[0])[0][1], Y = oku(path.join(M, son, 'yol-son.json')).yollar;
const B = []; for (const a of L) for (const b of oku(path.join(M, a, 'taban.json'))) if (b.kat && typeof b.no === 'number') B.push(b.p);
const parcaMesafe = (x, z, ax, az, bx, bz) => { const dx = bx - ax, dz = bz - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1))); return Math.hypot(x - ax - dx * t, z - az - dz * t); };
const icinde = (p, x, z) => { let c = false; for (let i = 0, j = p.length - 2; i < p.length; j = i, i += 2) if (p[i + 1] > z !== p[j + 1] > z && x < ((p[j] - p[i]) * (z - p[i + 1])) / (p[j + 1] - p[i + 1]) + p[i]) c = !c; return c; };
if (A[0] === 'yol') {
  const G = new Map(), k = (x, z) => x.toFixed(1) + ',' + z.toFixed(1), ek = (a, b, d) => (G.get(a) ?? G.set(a, []).get(a)).push([b, d]);
  for (const y of Y) for (let i = 2; i < y.p.length; i += 2) { const a = k(y.p[i - 2], y.p[i - 1]), b = k(y.p[i], y.p[i + 1]), d = Math.hypot(y.p[i] - y.p[i - 2], y.p[i + 1] - y.p[i - 1]) * (y.g >= 8 ? 1 : y.g >= 6 ? 1.3 : 2); ek(a, b, d); ek(b, a, d); }
  const yakin = (x, z) => { let e = 1e9, r; for (const q of G.keys()) { const [a, b] = q.split(',').map(Number), d = Math.hypot(a - x, b - z); if (d < e) { e = d; r = q; } } return r; }, N = A[1].split('>').map((q) => yakin(...q.split(',').map(Number))), hat = [N[0]];
  for (let i = 1; i < N.length; i++) { const D = new Map([[N[i - 1], 0]]), g = new Map(), Q = new Set([N[i - 1]]), bit = new Set(); while (Q.size) { let u, e = 1e18; for (const q of Q) if (D.get(q) < e) { e = D.get(q); u = q; } Q.delete(u); bit.add(u); if (u === N[i]) break; for (const [v, d] of G.get(u)) if (!bit.has(v) && e + d < (D.get(v) ?? 1e18)) { D.set(v, e + d); g.set(v, u); Q.add(v); } }
    const p = []; for (let u = N[i]; u !== N[i - 1]; u = g.get(u)) { if (!u) throw new Error('yol yok'); p.push(u); } hat.push(...p.reverse()); }
  const P = hat.map((q) => q.split(',').map(Number)); let u = 0; for (let i = 1; i < P.length; i++) u += Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]); console.log(`${P.length} köşe, ${u.toFixed(0)} m`); console.log(JSON.stringify(P.flat())); process.exit(0);
}
for (const t of A) { const [ad, q] = t.split('='), [x0, z0, en, boy, pay, enAzG = 0] = q.split(',').map(Number), aday = [], YK = Y.filter((y) => { for (let i = 0; i < y.p.length; i += 2) if (Math.hypot(y.p[i] - x0, y.p[i + 1] - z0) < 320) return true; }), BK = B.filter((p) => Math.hypot(p[0] - x0, p[1] - z0) < 320);
  for (const y of YK) { if (y.g < enAzG) continue; for (let i = 2; i < y.p.length; i += 2) { const ax = y.p[i - 2], az = y.p[i - 1], bx = y.p[i], bz = y.p[i + 1], L = Math.hypot(bx - ax, bz - az); if (L < 0.5) continue; const tx = (bx - ax) / L, tz = (bz - az) / L;
    for (let s = 0; s < L; s += 2) for (const yan of [-1, 1]) { const nx = -tz * yan, nz = tx * yan, o = y.g / 2 + pay + boy / 2, x = ax + tx * s + nx * o, z = az + tz * s + nz * o, d = Math.hypot(x - x0, z - z0); if (d < 180) aday.push({ d, x, z, nx, nz, tx, tz, y }); } } }
  aday.sort((a, b) => a.d - b.d); let bul = null;
  for (const c of aday) { let bos = true; for (let u = -en / 2; bos && u <= en / 2 + 0.01; u += en / Math.max(2, Math.ceil(en / 1.5))) for (let v = -boy / 2; bos && v <= boy / 2 + 0.01; v += boy / Math.max(2, Math.ceil(boy / 1.5))) { const x = c.x + c.tx * u + c.nx * v, z = c.z + c.tz * u + c.nz * v;
      for (const p of BK) if (icinde(p, x, z)) { bos = false; break; } if (!bos) break;
      for (const p of BK) { for (let i = 0; i < p.length; i += 2) if (parcaMesafe(x, z, p[i], p[i + 1], p[(i + 2) % p.length], p[(i + 3) % p.length]) < 0.8) { bos = false; break; } if (!bos) break; } if (!bos) break;
      for (const y of YK) { for (let i = 2; i < y.p.length; i += 2) if (parcaMesafe(x, z, y.p[i - 2], y.p[i - 1], y.p[i], y.p[i + 1]) < y.g / 2 + Math.min(pay, 1)) { bos = false; break; } if (!bos) break; } }
    if (bos) { bul = c; break; } }
  console.log(bul ? `${ad}: { x: ${bul.x.toFixed(1)}, z: ${bul.z.toFixed(1)}, yon: ${Math.atan2(-bul.nx, -bul.nz).toFixed(3)} }  // ${bul.d.toFixed(0)} m, yol ${bul.y.i} g${bul.y.g}` : `${ad}: YOK`); }
