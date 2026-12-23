// Tendürek büyük kraterinin ince arazisi: node araclar/tendurek-krater-veri.mjs → ornek/veri/tendurek-krater.bin (tarayıcısız, birkaç saniye)
// Girdi: ciktilar/tendurek/ince20.bin (Copernicus GLO-30, 20 m) ve veri/tendurek.bin (40 m, kutunun kenarı bununla birebir). Çıktı KRATER kutusunda 10 m'lik 161×161 düğüm:
//   Int16 yükseklik (cm, KOT_CM'den) · Uint8×4 (içeride, kaya duvar, döküntü, dip) · Uint8×4 (gök açıklığı, kızıl cüruf, mineral, oluk)
// Büyük biçim gerçek ölçüm (bikübik ara değer). 20 m'den küçük ayrıntı (kaya basamağı, oluk, döküntü konisi; en çok ±2,5 m, dipte ±0,3 m) temsilîdir.
import fs from 'node:fs';
import path from 'node:path';
import { registerHooks } from 'node:module';
import { pathToFileURL } from 'node:url';
import { KRATER, TENDUREK_KUTU, gurultu, smo } from '../ornek/tendurek-yer.js';
const KOK = path.join(import.meta.dirname, '..'), lib = pathToFileURL(path.join(KOK, 'ornek/lib/')).href; registerHooks({ resolve: (ad, b, devam) => devam(ad === 'three' ? lib + 'three.module.js' : ad.startsWith('three/addons/') ? lib + 'jsm/' + ad.slice(13) : ad, b) });
const { BACALAR, KOT, krater_n: N, krater_d: D } = await import('../ornek/tendurek-krater.js');
const oku = (d) => { const b = fs.readFileSync(path.join(KOK, d)); return new Float32Array(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength)); };
const ince = oku('ciktilar/tendurek/ince20.bin'), kabaH = oku('ornek/veri/tendurek.bin'), K = TENDUREK_KUTU, M = 611, kis = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const kaba = (x, z) => { const fx = kis((x - K.x0) / 40, 0, K.nx - 1.000001), fz = kis((z - K.z0) / 40, 0, K.nz - 1.000001), i = Math.floor(fx), j = Math.floor(fz), u = fx - i, v = fz - j, o = j * K.nx + i, a = kabaH[o], b = kabaH[o + 1], c = kabaH[o + K.nx], d = kabaH[o + K.nx + 1]; return u + v <= 1 ? a + (b - a) * u + (c - a) * v : d + (c - d) * (1 - u) + (b - d) * (1 - v); };
const cr = (a, b, c, d, t) => b + 0.5 * t * (c - a + t * (2 * a - 5 * b + 4 * c - d + t * (3 * (b - c) + d - a)));
const bik = (x, z) => { const fx = (x - K.x0) / 20, fz = (z - K.z0) / 20, i = Math.floor(fx), j = Math.floor(fz), u = fx - i, s = []; for (let q = -1; q < 3; q++) { const o = kis(j + q, 0, M - 1) * M; s.push(cr(ince[o + i - 1], ince[o + i], ince[o + i + 1], ince[o + i + 2], u)); } return cr(...s, fz - j); };
const t0 = Date.now(), T0 = new Float64Array(N * N), xz = (k) => [KRATER.x0 + (k % N) * D, KRATER.z0 + Math.floor(k / N) * D], kom = (k) => { const i = k % N, j = (k - i) / N, r = []; for (let b = -1; b < 2; b++) for (let a = -1; a < 2; a++) if ((a || b) && i + a >= 0 && i + a < N && j + b >= 0 && j + b < N) r.push(k + b * N + a); return r; };
for (let k = 0; k < N * N; k++) T0[k] = bik(...xz(k));
// kraterin içi: ağız kotunun altında dibe bağlı çukur + en dik inişi oraya varan yamaç (kenar çizgisine kadar)
const ic = new Uint8Array(N * N), dipK = Math.round((KRATER.dip.z - KRATER.z0) / D) * N + Math.round((KRATER.dip.x - KRATER.x0) / D); { const y = [dipK]; ic[dipK] = 1; while (y.length) for (const q of kom(y.pop())) if (!ic[q] && T0[q] < KRATER.agizY - 1) { ic[q] = 1; y.push(q); } }
for (let k = 0; k < N * N; k++) { if (ic[k]) continue; const iz = [k]; let c = k, son = 0; for (let s = 0; s < 400; s++) { if (ic[c]) { son = 1; break; } let en = c; for (const q of kom(c)) if (T0[q] < T0[en]) en = q; if (en === c) break; iz.push(c = en); } if (son) for (const q of iz) ic[q] = 1; }
const yay = (A, tur) => { let a = Float64Array.from(A); for (let t = 0; t < tur; t++) { const b = a.slice(); for (let k = 0; k < N * N; k++) { const q = kom(k); let s = a[k] * 2; for (const v of q) s += a[v]; b[k] = s / (q.length + 2); } a = b; } return a; };
const icY = yay(ic, 2), TY = yay(T0, 1), egim = new Float64Array(N * N); for (let k = 0; k < N * N; k++) { const i = k % N, j = (k - i) / N, a = Math.max(0, i - 1), b = Math.min(N - 1, i + 1), c = Math.max(0, j - 1), d = Math.min(N - 1, j + 1); egim[k] = Math.hypot((TY[j * N + b] - TY[j * N + a]) / ((b - a) * D), (TY[d * N + i] - TY[c * N + i]) / ((d - c) * D)); }
const H = new Float64Array(N * N), A = new Uint8Array(N * N * 4), B = new Uint8Array(N * N * 4), MX = KRATER.x + 20, MZ = KRATER.z + 20; let enC = 0, enDip = 0;
for (let k = 0; k < N * N; k++) {
  const [x, z] = xz(k), i = k % N, j = (k - i) / N, y0 = T0[k], t = egim[k], I = icY[k], r = Math.hypot(x - MX, z - MZ), a = Math.atan2(z - MZ, x - MX), ux = Math.cos(a) * 9, uz = Math.sin(a) * 9; // yön birim çemberde: gürültüde ek yeri olmaz
  const oluk = (1 - Math.abs(gurultu(ux * 1.25 + r / 420, uz * 1.25 + 7.3)) * 1.7) * 0.65 + (1 - Math.abs(gurultu(ux * 3.1 - r / 260 + 40, uz * 3.1)) * 1.8) * 0.35, olukK = smo(0.45, 0.95, oluk); // yamaç aşağı oluklar (0 sırt, 1 oluk dibi)
  const dikG = gurultu(x / 47 + 3.1, z / 47) * 0.1 + gurultu(x / 21, z / 21 + 9) * 0.06, alt = smo(3190, 3330, y0);
  let duvar = I * smo(0.66, 0.92, t + dikG - olukK * 0.16 * (1 - alt * 0.6)); const dip = I * (1 - smo(0.1, 0.26, t)), dok = kis(I - duvar - dip * 0.85);
  // kaya basamakları: ~30 m'lik lav paketleri, kotu yön boyunca kayar
  const kat = (y0 + gurultu(ux * 0.7, uz * 0.7) * 16 + gurultu(x / 90, z / 90) * 5) / 30, f = kat - Math.floor(kat), basamak = (smo(0.25, 0.8, f) - f) * 9;
  const koni = gurultu(ux * 1.9 + 11, uz * 1.9 - 5) * 1.6 + gurultu(ux * 4.2, uz * 4.2 + 3) * 0.7; // döküntü yelpazeleri: yönde değişen kabarıklık
  let ek = duvar * (basamak - (olukK - 0.35) * 2.6 + gurultu(x / 17, z / 17) * 0.9) + dok * smo(0.2, 0.45, t) * (koni - olukK * 0.9) + dip * (gurultu(x / 38, z / 38) * 0.2 + gurultu(x / 14, z / 14) * 0.1) + (1 - I) * (gurultu(x / 55, z / 55) * 0.9 + gurultu(x / 23, z / 23) * 0.5);
  ek = kis(ek, -2.5, 2.5); if (dip > 0.9) ek = kis(ek, -0.3, 0.3);
  const kenar = Math.min(i, j, N - 1 - i, N - 1 - j) * D, w = smo(0, 110, kenar); H[k] = kaba(x, z) * (1 - w) + (y0 + ek) * w; if (w === 1) { enC = Math.max(enC, Math.abs(ek)); if (dip > 0.9) enDip = Math.max(enDip, Math.abs(ek)); }
  const kizilF = (yy) => smo(0.12, 0.5, gurultu(ux * 0.55 + 21, uz * 0.55 + yy / 46) * 0.7 + gurultu(ux * 2.2, uz * 2.2 + yy / 17) * 0.4); // oksitlenmiş cüruf: yatay mercekler; altındaki döküntü de kızarır
  const kizil = kizilF(y0) * duvar + dok * 0.55 * Math.max(kizilF(3315), kizilF(3345)) * smo(3150, 3290, y0) + (1 - I) * 0.35 * smo(0.35, 0.7, gurultu(x / 130, z / 130 + 4));
  let min = 0; for (const b of BACALAR) { const d = Math.hypot(x - b.x, z - b.z) / (b.r * 3 + 6); min = Math.max(min, Math.exp(-d * d) * (0.45 + 0.55 * b.guc)); } min = Math.max(min, dip * 0.35 * smo(0.45, 0.8, gurultu(x / 33 + 8, z / 33)));
  A.set([I, duvar, dok, dip].map((v) => Math.round(kis(v) * 255)), k * 4); B.set([255, kis(kizil) * 255, kis(min) * 255, kis(olukK * (duvar + dok)) * 255].map(Math.round), k * 4);
}
// gök açıklığı (0..1): 16 yönde ufuk açısı; kutunun dışında gerçek arazi
const yuk = (x, z) => { const i = Math.round((x - KRATER.x0) / D), j = Math.round((z - KRATER.z0) / D); return i >= 0 && j >= 0 && i < N && j < N ? H[j * N + i] : ince[kis(Math.round((z - K.z0) / 20), 0, M - 1) * M + kis(Math.round((x - K.x0) / 20), 0, M - 1)]; };
for (let k = 0; k < N * N; k++) { const [x, z] = xz(k); let s = 0; for (let q = 0; q < 16; q++) { const c = Math.cos(q * Math.PI / 8), n = Math.sin(q * Math.PI / 8); let e = 0; for (const u of [14, 28, 50, 90, 150, 240, 360, 500, 700]) e = Math.max(e, (yuk(x + c * u, z + n * u) - H[k]) / u); s += 1 / (1 + e * e); } B[k * 4] = Math.round((s / 16) * 255); }
const cm = new Int16Array(N * N); for (let k = 0; k < N * N; k++) cm[k] = Math.round((H[k] - KOT) * 100);
const cik = path.join(KOK, 'ornek/veri/tendurek-krater.bin'); fs.writeFileSync(cik, Buffer.concat([Buffer.from(cm.buffer), Buffer.from(A.buffer), Buffer.from(B.buffer)]));
let en = 1e9, ek = 0; for (let k = 0; k < N * N; k++) if (H[k] < en) { en = H[k]; ek = k; } const ort = (X, c) => { let s = 0; for (let k = 0; k < N * N; k++) s += X[k * 4 + c]; return ((s / N / N / 255) * 100).toFixed(1); };
console.log(`dip ${en.toFixed(1)} m (${xz(ek)}) · en çok ayrıntı ${enC.toFixed(2)} m, dipte ${enDip.toFixed(2)} m · alan % içeride ${ort(A, 0)} duvar ${ort(A, 1)} döküntü ${ort(A, 2)} dip ${ort(A, 3)} · kızıl ${ort(B, 1)} mineral ${ort(B, 2)} · ${(fs.statSync(cik).size / 1024).toFixed(0)} KB · ${Date.now() - t0} ms`);
for (const b of BACALAR) { const k = Math.round((b.z - KRATER.z0) / D) * N + Math.round((b.x - KRATER.x0) / D); console.log(`baca ${b.x} ${b.z} kot ${H[k].toFixed(0)} eğim ${egim[k].toFixed(2)} içeride ${ic[k]}`); }
