// Tendürek Dağı arazisi: ornek/veri/tendurek.bin (yükselti, Float32) ve tendurek-ortu.bin (arazi örtüsü sınıfı, Uint8), meta.json'da ekler.tendurek
//   node araclar/tendurek-veri.mjs [--yaz]     Birkaç saniye sürer. Bakmak için: ciktilar/tendurek/*.json, ham30.bin (30 m, 14 km'lik pencere)
// Girdi: Copernicus GLO-30 (N39 E043 ve E044), ESA WorldCover 2021; ikisi de C:/agrioyun önbelleğinde (salt okunur).
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
const KOK = path.join(import.meta.dirname, '..'), ESKI = process.env.AGRI_ESKI ?? 'C:/agrioyun', ONB = path.join(ESKI, 'araclar/onbellek'), CIK = path.join(KOK, 'ciktilar/tendurek'); fs.mkdirSync(CIK, { recursive: true });
const GT = await import(pathToFileURL(path.join(ESKI, 'node_modules/geotiff/dist-module/geotiff.js')).href), metaYol = path.join(KOK, 'ornek/veri/meta.json'), metaYazi = fs.readFileSync(metaYol, 'utf8'), meta = JSON.parse(metaYazi);
export const KUTU = { x0: -27600, z0: 12400, dx: 40, dz: 40, nx: 306, nz: 306 }; // 12,2 km: zirve ortada, doğuda Van–Iğdır yolu
const latlon = (x, z) => [meta.lat0 - z / meta.mlat, meta.lon0 + x / meta.mlon];
async function pencere(dosya, k) {
  const t = await GT.fromFile(dosya), img = await t.getImage(0), [ox, oy] = img.getOrigin(), [rx, ry] = img.getResolution(), W = img.getWidth(), H = img.getHeight();
  const c0 = Math.max(0, Math.floor((k.lonA - ox) / rx) - 2), c1 = Math.min(W, Math.ceil((k.lonB - ox) / rx) + 2), a0 = Math.max(0, Math.floor((k.latB - oy) / ry) - 2), a1 = Math.min(H, Math.ceil((k.latA - oy) / ry) + 2);
  if (c1 <= c0 || a1 <= a0) return null; const [veri] = await img.readRasters({ window: [c0, a0, c1, a1] }); return { veri, w: c1 - c0, h: a1 - a0, ox: ox + c0 * rx, oy: oy + a0 * ry, rx, ry };
}
const x1 = KUTU.x0 + (KUTU.nx - 1) * KUTU.dx, z1 = KUTU.z0 + (KUTU.nz - 1) * KUTU.dz, [latA, lonA] = latlon(KUTU.x0 - 200, z1 + 200), [latB, lonB] = latlon(x1 + 200, KUTU.z0 - 200), K = { latA, latB, lonA, lonB };
const dem = (await Promise.all(['dem/glo30/Copernicus_DSM_COG_10_N39_00_E043_00_DEM.tif', 'dem/glo30-opentopo/Copernicus_DSM_10_N39_00_E044_00_DEM.tif'].map((f) => pencere(path.join(ONB, f), K)))).filter(Boolean);
const orn = (p, lat, lon) => { const fx = (lon - p.ox) / p.rx - 0.5, fy = (lat - p.oy) / p.ry - 0.5; if (!(fx >= 0 && fy >= 0 && fx < p.w - 1 && fy < p.h - 1)) return NaN; const i = Math.floor(fx), j = Math.floor(fy), t = fx - i, u = fy - j, V = p.veri, q = j * p.w + i; return (V[q] * (1 - t) + V[q + 1] * t) * (1 - u) + (V[q + p.w] * (1 - t) + V[q + p.w + 1] * t) * u; };
const y = (x, z) => { const [la, lo] = latlon(x, z); for (const p of dem) { const v = orn(p, la, lo); if (Number.isFinite(v)) return v; } const p = dem.find((q) => lo >= q.ox) ?? dem[0], c = Math.min(p.w - 1.01, Math.max(0, (lo - p.ox) / p.rx - 0.5)); return orn(p, la, p.ox + (c + 0.5) * p.rx); }; // 44. boylamdaki yarım hücrelik dikiş
const izgara = (b) => { const h = new Float32Array(b.nx * b.nz); for (let j = 0; j < b.nz; j++) for (let i = 0; i < b.nx; i++) h[j * b.nx + i] = y(b.x0 + i * b.dx, b.z0 + j * b.dz); return h; };
const h = izgara(KUTU), eksik = h.filter((v) => !Number.isFinite(v)).length, INCE = { x0: KUTU.x0, z0: KUTU.z0, dx: 20, dz: 20, nx: 611, nz: 611 }, hi = izgara(INCE);
const wp = await pencere(path.join(ONB, 'worldcover/ESA_WorldCover_10m_2021_v200_N39E042_Map.tif'), K), ortu = new Uint8Array(h.length), say = {};
for (let j = 0; j < KUTU.nz; j++) for (let i = 0; i < KUTU.nx; i++) { const [la, lo] = latlon(KUTU.x0 + i * 40, KUTU.z0 + j * 40), S = {}; const c = Math.floor((lo - wp.ox) / wp.rx), r = Math.floor((la - wp.oy) / wp.ry); for (let a = -2; a <= 2; a++) for (let b = -2; b <= 2; b++) { const v = wp.veri[Math.min(wp.h - 1, Math.max(0, r + a)) * wp.w + Math.min(wp.w - 1, Math.max(0, c + b))]; S[v] = (S[v] ?? 0) + 1; } const en = +Object.entries(S).sort((a, b) => b[1] - a[1])[0][0]; ortu[j * KUTU.nx + i] = en; say[en] = (say[en] ?? 0) + 1; }
// zirve, çukurlar (dışa akışı olmayan yer: doldurma algoritması)
let en = 0; hi.forEach((v, k) => { if (v > hi[en]) en = k; }); const yer = (b, k) => [b.x0 + (k % b.nx) * b.dx, b.z0 + Math.floor(k / b.nx) * b.dz];
const dolu = new Float32Array(hi.length).fill(Infinity), H = []; const it = (v, k) => { let i = H.push([v, k]) - 1; while (i) { const p = (i - 1) >> 1; if (H[p][0] <= H[i][0]) break; [H[p], H[i]] = [H[i], H[p]]; i = p; } }, al = () => { const t = H[0], s = H.pop(); if (H.length) { H[0] = s; let i = 0; for (;;) { let c = 2 * i + 1; if (c >= H.length) break; if (c + 1 < H.length && H[c + 1][0] < H[c][0]) c++; if (H[i][0] <= H[c][0]) break; [H[c], H[i]] = [H[i], H[c]]; i = c; } } return t; };
const n = INCE.nx; for (let k = 0; k < hi.length; k++) { const i = k % n, j = Math.floor(k / n); if (!i || !j || i === n - 1 || j === INCE.nz - 1) { dolu[k] = hi[k]; it(hi[k], k); } }
while (H.length) { const [v, k] = al(), i = k % n; for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, -1], [1, -1], [-1, 1]]) { const I = i + a, J = Math.floor(k / n) + b; if (I < 0 || J < 0 || I >= n || J >= INCE.nz) continue; const q = J * n + I; if (dolu[q] !== Infinity) continue; dolu[q] = Math.max(hi[q], v); it(dolu[q], q); } }
const gor = new Uint8Array(hi.length), cukur = []; for (let k = 0; k < hi.length; k++) { if (gor[k] || dolu[k] - hi[k] < 4) continue; const Y = [k]; gor[k] = 1; let dip = k, c = 0, sx = 0, sz = 0; while (Y.length) { const q = Y.pop(); c++; const [x, z] = yer(INCE, q); sx += x; sz += z; if (hi[q] < hi[dip]) dip = q; for (const d of [1, -1, n, -n]) { const w = q + d; if (w >= 0 && w < hi.length && !gor[w] && dolu[w] - hi[w] >= 4) { gor[w] = 1; Y.push(w); } } } cukur.push({ derin: +(dolu[dip] - hi[dip]).toFixed(1), alanHa: +(c * 0.04).toFixed(1), merkez: [Math.round(sx / c), Math.round(sz / c)], dip: yer(INCE, dip), dipY: +hi[dip].toFixed(1), agizY: +dolu[dip].toFixed(1) }); }
cukur.sort((a, b) => b.derin * b.alanHa - a.derin * a.alanHa);
const oz = { eksik, enAz: +h.reduce((a, b) => Math.min(a, b)).toFixed(1), enCok: +h.reduce((a, b) => Math.max(a, b)).toFixed(1), zirve: [...yer(INCE, en), +hi[en].toFixed(1)], ortu: say, cukur: cukur.slice(0, 14) }; console.log(JSON.stringify(oz, null, 1));
fs.writeFileSync(path.join(CIK, 'ozet.json'), JSON.stringify(oz, null, 1)); fs.writeFileSync(path.join(CIK, 'ince20.bin'), Buffer.from(hi.buffer)); fs.writeFileSync(path.join(CIK, 'ince20.json'), JSON.stringify(INCE));
if (process.argv.includes('--yaz')) {
  fs.writeFileSync(path.join(KOK, 'ornek/veri/tendurek.bin'), Buffer.from(h.buffer)); fs.writeFileSync(path.join(KOK, 'ornek/veri/tendurek-ortu.bin'), Buffer.from(ortu.buffer)); console.log('yazıldı', h.length * 4, 'bayt');
}
