// İlçe zemini: yükselti verisi dam ve ağaç yüksekliğini de içerir; binalı yerde sokak düzeyini (alt zarf) bulur.
// Yöntem araclar/zemin-duzelt.mjs ile aynı (asimetrik en küçük kareler + eğrilik cezası), ilçeden bağımsız hâli. İki çözüm iki işçide yan yana koşar.
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
const yum = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };

function altZarf(h, mk, W, H, LAMBDA, PUST) {
  const N = W * H, w = new Float64Array(N), z = Float64Array.from(h), r = new Float64Array(N), p = new Float64Array(N), Ap = new Float64Array(N);
  const A = (v, o) => {
    for (let k = 0; k < N; k++) o[k] = w[k] * v[k];
    for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
      const k = j * W + i;
      if (i > 0 && i < W - 1) { const d = LAMBDA * (v[k - 1] - 2 * v[k] + v[k + 1]); o[k - 1] += d; o[k] -= 2 * d; o[k + 1] += d; }
      if (j > 0 && j < H - 1) { const d = LAMBDA * (v[k - W] - 2 * v[k] + v[k + W]); o[k - W] += d; o[k] -= 2 * d; o[k + W] += d; }
      if (i < W - 1 && j < H - 1) { const d = 2 * LAMBDA * (v[k] - v[k + 1] - v[k + W] + v[k + W + 1]); o[k] += d; o[k + 1] -= d; o[k + W] -= d; o[k + W + 1] += d; }
    }
  };
  for (let tur = 0; tur < 12; tur++) {
    for (let k = 0; k < N; k++) w[k] = mk[k] * (h[k] > z[k] ? PUST : 1 - PUST) + (1 - mk[k]) * 3;
    A(z, Ap); let rr = 0;
    for (let k = 0; k < N; k++) { r[k] = w[k] * h[k] - Ap[k]; p[k] = r[k]; rr += r[k] * r[k]; }
    for (let it = 0; it < 250 && rr > N * 1e-6; it++) {
      A(p, Ap); let pa = 0; for (let k = 0; k < N; k++) pa += p[k] * Ap[k];
      const al = rr / pa; let r2 = 0; for (let k = 0; k < N; k++) { z[k] += al * p[k]; r[k] -= al * Ap[k]; r2 += r[k] * r[k]; }
      const be = r2 / rr; rr = r2; for (let k = 0; k < N; k++) p[k] = r[k] + be * p[k];
    }
  }
  return z;
}
if (!isMainThread && workerData?.altZarf) { const q = workerData; parentPort.postMessage(altZarf(q.h, q.mk, q.W, q.H, q.lambda, q.p)); }

const alan = (p) => { let a = 0; for (let i = 0, j = p.length - 2; i < p.length; j = i, i += 2) a += p[j] * p[i + 1] - p[i] * p[j + 1]; return Math.abs(a / 2); };

// ham: Float32Array(nx·nz), m: { x0, z0, dx, dz, nx, nz }, binalar: [{ p: [x, z, …] }] → düzeltilmiş Float32Array
export async function zeminDuzelt(ham, m, binalar) {
  const { nx, nz } = m, say = new Float32Array(nx * nz), damga = (x, z, R, ek) => {
    const ci = (x - m.x0) / m.dx, cj = (z - m.z0) / m.dz, r = Math.ceil(R / m.dx);
    for (let j = Math.max(0, Math.round(cj) - r); j <= Math.min(nz - 1, Math.round(cj) + r); j++) for (let i = Math.max(0, Math.round(ci) - r); i <= Math.min(nx - 1, Math.round(ci) + r); i++)
      if (Math.hypot((i - ci) * m.dx, (j - cj) * m.dz) <= R) say[j * nx + i] = ek === null ? say[j * nx + i] + 1 : Math.max(say[j * nx + i], ek);
  };
  for (const { p } of binalar) {
    damga(p[0], p[1], 70, null);
    if (alan(p) < 500) continue; // tek başına duran büyük çatı da kabarıklık yapar: tabanının 40 m çevresi sık doku sayılır
    for (let i = 0, j = p.length - 2; i < p.length; j = i, i += 2) { const L = Math.hypot(p[i] - p[j], p[i + 1] - p[j + 1]), n = Math.ceil(L / 12) || 1; for (let k = 0; k < n; k++) damga(p[j] + ((p[i] - p[j]) * k) / n, p[j + 1] + ((p[i + 1] - p[j + 1]) * k) / n, 40, 6); }
  }
  let mk = new Float32Array(nx * nz);
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) mk[j * nx + i] = yum(1, 6, say[j * nx + i]) * yum(10, 110, Math.min(i * m.dx, j * m.dz, (nx - 1 - i) * m.dx, (nz - 1 - j) * m.dz));
  for (let t = 0; t < 3; t++) { const Y = mk.slice(); for (let j = 1; j < nz - 1; j++) for (let i = 1; i < nx - 1; i++) { let s = 0; for (let a = -1; a <= 1; a++) for (let c = -1; c <= 1; c++) s += mk[(j + a) * nx + i + c]; Y[j * nx + i] = s / 9; } mk = Y; }
  let i0 = nx, i1 = 0, j0 = nz, j1 = 0; for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) if (mk[j * nx + i] > 0) { i0 = Math.min(i0, i); i1 = Math.max(i1, i); j0 = Math.min(j0, j); j1 = Math.max(j1, j); }
  i0 = Math.max(0, i0 - 20); i1 = Math.min(nx - 1, i1 + 20); j0 = Math.max(0, j0 - 20); j1 = Math.min(nz - 1, j1 + 20);
  const W = i1 - i0 + 1, H = j1 - j0 + 1, h = new Float64Array(W * H), k2 = new Float64Array(W * H);
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { h[j * W + i] = ham[(j + j0) * nx + i + i0]; k2[j * W + i] = mk[(j + j0) * nx + i + i0]; }
  const coz = (lambda, p) => new Promise((ok, no) => { const w = new Worker(new URL(import.meta.url), { workerData: { altZarf: 1, h, mk: k2, W, H, lambda, p } }); w.once('message', ok); w.once('error', no); });
  const [duz, dik] = await Promise.all([coz(30, 0.12), coz(1.5, 0.3)]);
  // gerçek yokuşta (±96 m'lik eğim %5–9'dan sonrası) yalnız kısa pürüz alınır, değişim 2,5 m'yi geçmez
  const ort = (i, j) => { let t = 0, n = 0; for (let a = -2; a <= 2; a++) for (let c = -2; c <= 2; c++) { const u = i + c, v = j + a; if (u >= 0 && v >= 0 && u < nx && v < nz) { t += ham[v * nx + u]; n++; } } return t / n; };
  const yeni = ham.slice();
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
    const k = j * W + i, q = (j + j0) * nx + i + i0; if (!(k2[k] > 0)) continue;
    const I = i + i0, J = j + j0, a = Math.min(nx - 1, I + 6), b = Math.max(0, I - 6), c = Math.min(nz - 1, J + 6), d = Math.max(0, J - 6);
    const s = yum(5, 9, 100 * Math.hypot((ort(a, J) - ort(b, J)) / ((a - b) * m.dx), (ort(I, c) - ort(I, d)) / ((c - d) * m.dz)));
    yeni[q] = ham[q] + ((duz[k] - ham[q]) * (1 - s) + 2.5 * Math.tanh((dik[k] - ham[q]) / 2.5) * s) * k2[k];
  }
  return yeni;
}
