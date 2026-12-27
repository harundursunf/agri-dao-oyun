// Yükselti verisinden (Copernicus GLO-30) suyun toplandığı çizgiler: ilçenin köy karolarını kapsayan 30 m'lik kafeste çukurlar doldurulur,
// her gözün en dik iniş yönü ve üstünden su toplayan alan (km²) bulunur. Sonuç ciktilar/onbellek/koy-dere/<ilçe>.* altında saklanır.
// Kullanım: node araclar/koy-dere-akis.mjs <ilçe>   ya da   import { akisAl, ilceAl } from './koy-dere-akis.mjs'
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
export const KOK = path.join(import.meta.dirname, '..'), ESKI = process.env.AGRI_ESKI ?? 'C:/agrioyun', D = 30;
export async function ilceAl(ad) {
  const kon = ad === 'dogubayazit' ? { lat0: 39.52038, lon0: 44.1291, mlat: 111025, mlon: 86011, dem: ['dem/glo30/Copernicus_DSM_COG_10_N39_00_E043_00_DEM.tif', 'dem/glo30-opentopo/Copernicus_DSM_10_N39_00_E044_00_DEM.tif'].map((f) => ESKI + '/araclar/onbellek/' + f) }
    : (await import(pathToFileURL(path.join(KOK, 'araclar/ilce', ad + '.mjs')).href)).default;
  const veri = path.join(KOK, 'ornek/veri', ad === 'dogubayazit' ? '' : ad), oku = (f) => JSON.parse(fs.readFileSync(path.join(veri, f), 'utf8')), V = oku('koyler.json');
  return { ad, kon, veri, V, meta: oku('meta.json'), bin: fs.readFileSync(path.join(veri, 'koyler.bin')), latlon: (x, z) => [kon.lat0 - z / kon.mlat, kon.lon0 + x / kon.mlon] };
}
export async function akisAl(I) {
  const on = path.join(KOK, 'ciktilar/onbellek/koy-dere'), f = path.join(on, I.ad); fs.mkdirSync(on, { recursive: true });
  const K = I.V.karo, P = 7000, x0 = K.x0 + Math.min(...K.liste.map((q) => q[0])) * K.boy - P, z0 = K.z0 + Math.min(...K.liste.map((q) => q[1])) * K.boy - P, x1 = K.x0 + (Math.max(...K.liste.map((q) => q[0])) + 1) * K.boy + P, z1 = K.z0 + (Math.max(...K.liste.map((q) => q[1])) + 1) * K.boy + P;
  const W = Math.ceil((x1 - x0) / D), B = Math.ceil((z1 - z0) / D), n = W * B, son = { x0, z0, W, B, D };
  if (fs.existsSync(f + '.bin') && fs.readFileSync(f + '.json', 'utf8') === JSON.stringify(son)) { const b = fs.readFileSync(f + '.bin'), u = b.buffer.slice(b.byteOffset, b.byteOffset + b.length); return { ...son, H: new Float32Array(u, 0, n), A: new Float32Array(u, n * 4, n), yon: new Int32Array(u, n * 8, n) }; }
  const GT = await import(pathToFileURL(path.join(ESKI, 'node_modules/geotiff/dist-module/geotiff.js')).href), H = new Float32Array(n).fill(NaN);
  for (const d of I.kon.dem) { const yol = path.isAbsolute(d) ? d : path.join(KOK, d), im = await (await GT.fromFile(yol)).getImage(), [ox, oy] = im.getOrigin(), [rx, ry] = im.getResolution(), GW = im.getWidth(), GH = im.getHeight();
    const [laU, loS] = I.latlon(x0, z0), [laA, loD] = I.latlon(x1, z1), c0 = Math.max(0, Math.floor((loS - ox) / rx) - 2), c1 = Math.min(GW, Math.ceil((loD - ox) / rx) + 2), r0 = Math.max(0, Math.floor((laU - oy) / ry) - 2), r1 = Math.min(GH, Math.ceil((laA - oy) / ry) + 2); if (c1 - c0 < 3 || r1 - r0 < 3) continue;
    const [T] = await im.readRasters({ window: [c0, r0, c1, r1] }), w = c1 - c0, h = r1 - r0;
    for (let j = 0; j < B; j++) { const la = I.latlon(0, z0 + (j + 0.5) * D)[0], fy = (la - oy) / ry - 0.5 - r0; if (fy < -0.6 || fy > h - 0.4) continue; const a = Math.max(0, Math.min(h - 2, Math.floor(fy))), v = Math.max(0, Math.min(1, fy - a));
      for (let i = 0; i < W; i++) { const k = j * W + i; if (!Number.isNaN(H[k])) continue; const lo = I.latlon(x0 + (i + 0.5) * D, 0)[1], fx = (lo - ox) / rx - 0.5 - c0; if (fx < -0.6 || fx > w - 0.4) continue; const b = Math.max(0, Math.min(w - 2, Math.floor(fx))), u = Math.max(0, Math.min(1, fx - b)), g = (p, q) => T[(a + q) * w + b + p], y = (g(0, 0) * (1 - u) + g(1, 0) * u) * (1 - v) + (g(0, 1) * (1 - u) + g(1, 1) * u) * v; if (y > 100) H[k] = y; } } }
  // öncelikli taşma: verisiz göz ve kenar çıkış sayılır
  const F = new Float64Array(n), yon = new Int32Array(n).fill(-1), gor = new Uint8Array(n), yig = [], KOM = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]; for (let k = 0; k < n; k++) F[k] = Number.isNaN(H[k]) ? -1 : H[k];
  const it = (k) => { let i = yig.length; yig.push(k); while (i) { const p = (i - 1) >> 1; if (F[yig[p]] <= F[k]) break; yig[i] = yig[p]; i = p; } yig[i] = k; }, al = () => { const b = yig[0], s = yig.pop(), L = yig.length; if (L) { let i = 0; for (;;) { let c = 2 * i + 1; if (c >= L) break; if (c + 1 < L && F[yig[c + 1]] < F[yig[c]]) c++; if (F[yig[c]] >= F[s]) break; yig[i] = yig[c]; i = c; } yig[i] = s; } return b; };
  for (let k = 0; k < n; k++) { const i = k % W, j = (k - i) / W; if (F[k] < 0 || !i || !j || i === W - 1 || j === B - 1) { gor[k] = 1; it(k); } }
  while (yig.length) { const k = al(), i = k % W, j = (k - i) / W; for (const [a, b] of KOM) { const p = i + a, q = j + b; if (p < 0 || q < 0 || p >= W || q >= B) continue; const m = q * W + p; if (gor[m]) continue; gor[m] = 1; F[m] = Math.max(F[m], F[k] + 1e-4); yon[m] = k; it(m); } }
  for (let k = 0; k < n; k++) { if (F[k] < 0) { yon[k] = -1; continue; } const i = k % W, j = (k - i) / W; let en = 0, e = yon[k]; for (const [a, b] of KOM) { const p = i + a, q = j + b; if (p < 0 || q < 0 || p >= W || q >= B) continue; const m = q * W + p; if (F[m] < 0) continue; const s = (F[k] - F[m]) / (a && b ? 1.4142 : 1); if (s > en) { en = s; e = m; } } yon[k] = e; }
  const A = new Float32Array(n).fill(D * D / 1e6), gelen = new Uint8Array(n); for (let k = 0; k < n; k++) if (yon[k] >= 0) gelen[yon[k]]++; const S = []; for (let k = 0; k < n; k++) if (!gelen[k]) S.push(k); while (S.length) { const k = S.pop(), m = yon[k]; if (m < 0) continue; A[m] += A[k]; if (!--gelen[m]) S.push(m); }
  fs.writeFileSync(f + '.bin', Buffer.concat([H, A, yon].map((q) => Buffer.from(q.buffer, q.byteOffset, q.byteLength)))); fs.writeFileSync(f + '.json', JSON.stringify(son)); return { ...son, H, A, yon };
}
if (process.argv[1] && path.resolve(process.argv[1]) === path.resolve(import.meta.filename)) for (const ad of process.argv.slice(2)) { const t = performance.now(), a = await akisAl(await ilceAl(ad)); let bos = 0; for (const y of a.H) if (Number.isNaN(y)) bos++; console.log(ad, `${a.W}×${a.B}`, `verisiz %${(100 * bos / a.H.length).toFixed(1)}`, 'en büyük havza', Math.round(a.A.reduce((p, q) => Math.max(p, q), 0)), 'km²', Math.round(performance.now() - t), 'ms'); }
