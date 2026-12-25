// Kasabanın dış 400 m'si ile dışındaki ilk 200 m oyunda kaba araziye (uzak.bin, 200 m) karışır; tepe yamacından geçen yol orada kaba düğümün kotuna çıkıp iniyordu (Patnos yolu: 40 m'de 6 m).
// Kuşaktaki kaba düğümler en küçük kareyle yolların kotuna çekilir; yolu olmayan düğüm kıpırdamaz. Her koşuda ham kopyadan başlar. patnos-arazi.mjs çağırır; sonucu patnos-yuzey.mjs ölçer.
import fs from 'node:fs'; import path from 'node:path'; import { araziOku } from './patnos-arazi.mjs';
const V = path.join(import.meta.dirname, '../ornek/veri/patnos'), HAM = path.join(import.meta.dirname, '../ciktilar/onbellek/patnos/duz-oncesi-uzak.bin'), oku = (a) => JSON.parse(fs.readFileSync(path.join(V, a), 'utf8'));
export function sinirKaba({ tutma = 0.6, enCok = 30 } = {}) {
  if (!fs.existsSync(HAM)) fs.copyFileSync(path.join(V, 'uzak.bin'), HAM);
  const u = new Float32Array(new Uint8Array(fs.readFileSync(HAM)).buffer), M = oku('meta.json'), U = M.uzak, Y = M.yakin, x1 = Y.x0 + (Y.nx - 1) * Y.dx, z1 = Y.z0 + (Y.nz - 1) * Y.dz, y = araziOku(), no = new Map(), ornek = [];
  if (u.length !== U.nx * U.nz) throw new Error('ham kaba arazi ile meta.json uyuşmuyor: ' + HAM);
  const dugum = (x, z) => { const fx = (x - U.x0) / U.dx, fz = (z - U.z0) / U.dz, i = Math.floor(fx), j = Math.floor(fz), p = fx - i, t = fz - j, k = j * U.nx + i; return p + t <= 1 ? [[k, 1 - p - t], [k + 1, p], [k + U.nx, t]] : [[k + U.nx + 1, p + t - 1], [k + U.nx, 1 - p], [k + 1, 1 - t]]; };
  const ekle = (n, g) => { for (let k = 1; k < n.length; k++) { const [a, b] = n[k - 1], [c, d] = n[k], B = Math.hypot(c - a, d - b), m = Math.max(1, Math.round(B / 8)); if (B < 1) continue; for (let j = 0; j < m; j++) {
    const X = a + ((c - a) * (j + .5)) / m, Z = b + ((d - b) * (j + .5)) / m, di = Math.min(X - Y.x0, x1 - X, Z - Y.z0, z1 - Z), dd = di >= 0 ? di : Math.hypot(Math.max(Y.x0 - X, 0, X - x1), Math.max(Y.z0 - Z, 0, Z - z1)), K = di >= 0 ? 400 : 200; if (dd >= K || (di >= 0 && di < 20)) continue; // kenar düğümü düzeltilmemiş ham araziyi taşır
    const s = dd / K, w = g * (1 - s * s * (3 - 2 * s)) ** 2, h = y(X, Z); for (const e of [-5, 0, 5]) ornek.push({ d: dugum(X - ((d - b) / B) * e, Z + ((c - a) / B) * e), h, w }); } } };
  for (const r of oku('koyler.json').yollar) ekle(r.n, r.tur === 'ana' ? 4 : r.tur === 'ara' ? 2 : 1);
  for (const r of oku('sehir.json').yollar) { const n = []; for (let i = 0; i < r.p.length; i += 2) n.push([r.p[i], r.p[i + 1]]); ekle(n, r.s === 'ana' ? 4 : r.s === 'ara' ? 2 : 1); }
  for (const q of ornek) for (const [k] of q.d) if (!no.has(k)) no.set(k, no.size);
  const N = no.size, A = Array.from({ length: N }, (_, i) => { const v = new Float64Array(N + 1); v[i] = tutma; return v; });
  for (const { d, h, w } of ornek) { const f = h - d.reduce((t, [k, a]) => t + a * u[k], 0); for (const [k, a] of d) { const S = A[no.get(k)]; S[N] += w * a * f; for (const [l, b] of d) S[no.get(l)] += w * a * b; } }
  for (let i = 0; i < N; i++) for (let j = i + 1; j < N; j++) { const f = A[j][i] / A[i][i]; if (f) for (let k = i; k <= N; k++) A[j][k] -= f * A[i][k]; }
  const c = new Float64Array(N); for (let i = N - 1; i >= 0; i--) { let t = A[i][N]; for (let k = i + 1; k < N; k++) t -= A[i][k] * c[k]; c[i] = t / A[i][i]; }
  let en = 0, oynayan = 0; for (const [k, i] of no) { const v = Math.max(-enCok, Math.min(enCok, c[i])); u[k] += v; en = Math.max(en, Math.abs(v)); if (Math.abs(v) > 0.5) oynayan++; }
  fs.writeFileSync(path.join(V, 'uzak.bin.gecici'), Buffer.from(u.buffer)); fs.renameSync(path.join(V, 'uzak.bin.gecici'), path.join(V, 'uzak.bin')); return { ornek: ornek.length, dugum: N, oynayan, enCok: +en.toFixed(1) };
}
if (process.argv[1]?.endsWith('patnos-sinir.mjs')) console.log(sinirKaba());
