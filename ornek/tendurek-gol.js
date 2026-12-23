// Küçük Tendürek kraterindeki göl: su yüzeyi, ıslak ve kuru çakıllı kıyı, kıyı kayaları ve kısa otlar. 3 çizim (kıyı, su, eşya).
// Kıyı çizgisi = OSM çokgeni ∩ su düzeyinin altında kalan arazi: 30 m'lik yükselti verisi uydu çokgeninden 10–25 m kayık olduğundan
// su yamaca tırmanmasın, arazi de suyun içinden çıkmasın diye. zemin.y değişmez. Derinlik ölçülmemiştir: renk yalnız kıyıya uzaklıktan.
import * as THREE from './lib/three.module.js';
import { doku } from './varlik.js';
import { AYAR } from './sahne.js';
import { dokuEkle, HAVA_U, KAR_FOTO, KAR_RENK_GLSL } from './stiller/ortak.js';
import { TENDUREK_KUTU, gurultu, smo, rastgele } from './tendurek-yer.js';

// Göl çokgeni (© OpenStreetMap katkıcıları, ODbL; veri/koyler.json sular, 1 m'ye yuvarlanıp sadeleştirildi)
export const GOL_SINIR = [[-18323, 17342], [-18348, 17313], [-18351, 17297], [-18346, 17278], [-18319, 17271], [-18286, 17247], [-18278, 17236], [-18221, 17199], [-18186, 17184], [-18079, 17184], [-18054, 17191], [-18036, 17199], [-18019, 17215],
  [-17990, 17283], [-17987, 17307], [-18001, 17334], [-18026, 17366], [-18026, 17376], [-18072, 17406], [-18115, 17403], [-18121, 17382], [-18132, 17374], [-18152, 17369], [-18170, 17385], [-18197, 17393], [-18215, 17409], [-18245, 17417], [-18258, 17412], [-18261, 17395]];
export const GOL_SU = 3180.2; // su yüzeyi (m): krater tabanı veride 3.178,9–3.180; çizilen suyun altındaki arazinin hepsi bunun altında
const MX = -18165, MZ = 17300, KENAR = 36, RY = 270; // yerel merkez; kıyı uzaklığının sınırı; yansıyan krater duvarının yarıçapı (m)
const cokgende = (x, z, p = GOL_SINIR) => { let ic = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) { const [xi, zi] = p[i], [xj, zj] = p[j]; if ((zi > z) !== (zj > z) && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) ic = !ic; } return ic; };
const parcaUz = (x, z, ax, az, bx, bz) => { const ex = bx - ax, ez = bz - az, t = Math.min(1, Math.max(0, ((x - ax) * ex + (z - az) * ez) / (ex * ex + ez * ez || 1))); return Math.hypot(ax + ex * t - x, az + ez * t - z); };

// Kıyı alanı: arazi ızgarasıyla hizalı ince ızgara (40 m / N; köşegen Izgara.yukseklik ile aynı, kıyı şeridi araziyle birebir düzlemdeş). s: kıyıya uzaklık, + su
function* alanAdimlari(y, N) {
  const b = TENDUREK_KUTU, d = b.dx / N, x0 = -18480, z0 = 17120, nx = 15 * N + 1, nz = 10 * N + 1, n = nx * nz, t = new Float32Array(n), f = new Float32Array(n), s = new Float32Array(n).fill(KENAR), g = new Float32Array(n);
  for (let j = 0, k = 0; j < nz; j++) for (let i = 0; i < nx; i++, k++) t[k] = y(x0 + i * d, z0 + j * d);
  yield;
  // yumuşatılmış arazi: 40 m'lik üçgenlerin köşeli eş yükselti çizgisi kıyıya geçmesin
  const r = Math.max(1, Math.round(8 / d)), A = Float32Array.from(t), B = Float32Array.from(t);
  for (let tur = 0; tur < 2; tur++) { for (let j = 0; j < nz; j++) for (let i = r; i < nx - r; i++) { const k = j * nx + i; let a = 0; for (let q = -r; q <= r; q++) a += A[k + q]; B[k] = a / (2 * r + 1); } for (let j = r; j < nz - r; j++) for (let i = r; i < nx - r; i++) { const k = j * nx + i; let a = 0; for (let q = -r; q <= r; q++) a += B[k + q * nx]; A[k] = a / (2 * r + 1); } }
  for (let j = 0, k = 0; j < nz; j++) for (let i = 0; i < nx; i++, k++) {
    const x = x0 + i * d, z = z0 + j * d, h = GOL_SU - 0.05 - A[k] + 0.09 * gurultu(x / 21, z / 21) + 0.05 * gurultu(x / 8.5 + 40, z / 8.5); if (h <= 0) { f[k] = h; continue; }
    let en = 1e9; for (let q = 0, p = GOL_SINIR.length - 1; q < GOL_SINIR.length; p = q++) en = Math.min(en, parcaUz(x, z, ...GOL_SINIR[p], ...GOL_SINIR[q]));
    f[k] = Math.min(h, ((cokgende(x, z) ? en : -en) + 5 + 2.5 * gurultu(x / 17 + 9, z / 17)) * 0.08); // çokgenden en çok 5–7 m taşar (veri kayması kadar değil)
  }
  yield;
  // yalnız en büyük su parçası göl olur; içindeki küçük kuru adacık suya katılır
  const et = new Int32Array(n).fill(-1), boy = [], yigin = new Int32Array(n);
  for (let k0 = 0; k0 < n; k0++) { if (et[k0] >= 0) continue; const m = boy.length, su = f[k0] > 0; let u = 0, c = 0; const bak = (q) => { if (et[q] < 0 && f[q] > 0 === su) { et[q] = m; yigin[u++] = q; } }; bak(k0); while (u) { const k = yigin[--u], i = k % nx; c++; if (i) bak(k - 1); if (i < nx - 1) bak(k + 1); if (k >= nx) bak(k - nx); if (k < n - nx) bak(k + nx); } boy.push({ su, c }); }
  const buyuk = (su) => boy.reduce((a, q, i) => (q.su === su && (a < 0 || q.c > boy[a].c) ? i : a), -1), gB = buyuk(true), kB = buyuk(false); for (let k = 0; k < n; k++) { if (f[k] > 0 && et[k] !== gB) f[k] = -0.02; else if (f[k] <= 0 && et[k] !== kB) f[k] = 0.02; }
  yield;
  // kıyı çizgisi (sıfır eğrisi) parçaları ve ona gerçek uzaklık
  const P = [], R = Math.ceil(KENAR / d); let boyu = 0, alan = 0;
  for (let j = 0; j < nz - 1; j++) for (let i = 0; i < nx - 1; i++) { const k = j * nx + i, a = f[k], b2 = f[k + 1], c = f[k + nx], e = f[k + nx + 1]; if (a > 0 && b2 > 0 && c > 0 && e > 0) { alan += d * d; continue; } if (a <= 0 && b2 <= 0 && c <= 0 && e <= 0) continue; alan += d * d / 2;
    const ucgen = (q) => { const L = []; for (let m = 0; m < 3; m++) { const [ia, ja, fa] = q[m], [ib, jb, fb] = q[(m + 1) % 3]; if (fa > 0 !== fb > 0) { const u = fa / (fa - fb); L.push(x0 + (ia + (ib - ia) * u) * d, z0 + (ja + (jb - ja) * u) * d); } } if (L.length === 4) { P.push(L); boyu += Math.hypot(L[2] - L[0], L[3] - L[1]); } };
    ucgen([[i, j, a], [i + 1, j, b2], [i, j + 1, c]]); ucgen([[i + 1, j, b2], [i, j + 1, c], [i + 1, j + 1, e]]); }
  yield; const R2 = new Float32Array(n).fill(KENAR * KENAR); let sayac = 0;
  for (const [ax, az, bx, bz] of P) { // karesi üzerinden, yalnız çevredeki düğümler
    if (++sayac % 150 === 0) yield; const ex = bx - ax, ez = bz - az, L2 = ex * ex + ez * ez || 1, ci = Math.round(((ax + bx) / 2 - x0) / d), cj = Math.round(((az + bz) / 2 - z0) / d), i0 = Math.max(0, ci - R), i1 = Math.min(nx - 1, ci + R);
    for (let j = Math.max(0, cj - R), j1 = Math.min(nz - 1, cj + R); j <= j1; j++) { const pz = z0 + j * d - az; for (let i = i0, k = j * nx + i0; i <= i1; i++, k++) { const px = x0 + i * d - ax, u = Math.min(1, Math.max(0, (px * ex + pz * ez) / L2)), qx = px - ex * u, qz = pz - ez * u, q = qx * qx + qz * qz; if (q < R2[k]) R2[k] = q; } } }
  for (let k = 0; k < n; k++) s[k] = Math.sqrt(R2[k]);
  for (let k = 0; k < n; k++) { if (f[k] <= 0) s[k] = -s[k]; const v = s[k] > 0 ? t[k] + 0.05 + (GOL_SU - t[k] - 0.05) * smo(0, 7, s[k]) : t[k] + 0.05; g[k] = Math.max(v, t[k] + 0.05); } // su kıyıda araziye iner, içeride düz
  const oku = (D, x, z) => { const fx = Math.min(nx - 1.001, Math.max(0, (x - x0) / d)), fz = Math.min(nz - 1.001, Math.max(0, (z - z0) / d)), i = Math.floor(fx), j = Math.floor(fz), u = fx - i, v = fz - j, k = j * nx + i; return u + v <= 1 ? D[k] + (D[k + 1] - D[k]) * u + (D[k + nx] - D[k]) * v : D[k + nx + 1] + (D[k + nx] - D[k + nx + 1]) * (1 - u) + (D[k + 1] - D[k + nx + 1]) * (1 - v); };
  return { N, d, x0, z0, nx, nz, t, s, su: g, parca: P, kiyiBoyu: boyu, alan, kiyi: (x, z) => oku(s, x, z), suY: (x, z) => oku(g, x, z) };
}
// ızgaradan ağ: secim(en küçük s, en büyük s) → hücre çizilsin mi; duz: iç kısımda 20 m'lik bloklar (kenarları ince hücrelerle paylaşılan köşelerle dikilir: çatlak yok)
function agKur(G, Y, dy, secim, duz) {
  const { nx, nz, d, x0, z0, s, t } = G, no = new Int32Array(nx * nz).fill(-1), P = [], S = [], Nr = [], I = [], M = G.N / 2, bx = (nx - 1) / M, bz = (nz - 1) / M, blok = new Uint8Array(bx * bz);
  const kose = (k) => { if (no[k] < 0) { const i = k % nx, j = (k - i) / nx; no[k] = P.length / 3; P.push(x0 + i * d - MX, Y[k] + dy - GOL_SU, z0 + j * d - MZ); S.push(s[k]); if (duz) Nr.push(0, 1, 0); else { const a = Math.max(0, i - 1), b = Math.min(nx - 1, i + 1), c = Math.max(0, j - 1), e = Math.min(nz - 1, j + 1), gx = (t[j * nx + b] - t[j * nx + a]) / ((b - a) * d), gz = (t[e * nx + i] - t[c * nx + i]) / ((e - c) * d), L = Math.hypot(gx, 1, gz); Nr.push(-gx / L, 1 / L, -gz / L); } } return no[k]; };
  if (duz) for (let j = 0; j < bz; j++) for (let i = 0; i < bx; i++) { let en = 99; for (let v = 0; v <= M; v++) for (let u = 0; u <= M; u++) en = Math.min(en, s[(j * M + v) * nx + i * M + u]); blok[j * bx + i] = en >= 9 ? 1 : 0; }
  for (let j = 0; j < bz; j++) for (let i = 0; i < bx; i++) {
    const k0 = j * M * nx + i * M; if (blok[j * bx + i]) { const H = [], komsu = (a, c) => a >= 0 && c >= 0 && a < bx && c < bz && blok[c * bx + a], kenar = (k, adim, bos) => { H.push(k); if (!bos) for (let q = 1; q < M; q++) H.push(k + adim * q); };
      kenar(k0, nx, komsu(i - 1, j)); kenar(k0 + M * nx, 1, komsu(i, j + 1)); kenar(k0 + M * nx + M, -nx, komsu(i + 1, j)); kenar(k0 + M, -1, komsu(i, j - 1)); const V = H.map(kose); if (V.length === 4) I.push(V[0], V[1], V[2], V[0], V[2], V[3]); else { const o = kose(k0 + (M >> 1) * nx + (M >> 1)); V.forEach((v, q) => I.push(o, v, V[(q + 1) % V.length])); } continue; }
    for (let v = 0; v < M; v++) for (let u = 0; u < M; u++) { const k = k0 + v * nx + u, L = [s[k], s[k + 1], s[k + nx], s[k + nx + 1]]; if (!secim(Math.min(...L), Math.max(...L))) continue; const a = kose(k), b = kose(k + 1), c = kose(k + nx), e = kose(k + nx + 1); I.push(a, c, b, b, c, e); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(Nr, 3)); g.setAttribute('aS', new THREE.Float32BufferAttribute(S, 1)); g.setIndex(I); g.computeBoundingSphere(); return g;
}
export const suAgi = (G) => agKur(G, G.su, 0, (a, b) => b > -1.8, true);
export const kiyiAgi = (G, mobil) => agKur(G, G.t, 0.025, (a, b) => b > (mobil ? -17 : -20) && a < 13, false);

// Kıyı eşyası (tek ağ): bazalt kayalar ve öbek öbek kısa sazımsı ot. Yerleri rastgele serpilir, türü iddia edilmez
function* esyaAdimlari(G, y, mobil, yolUzak = () => 60) {
  const r = rastgele(7319), P = [], Nr = [], C = [], I = [], yer = (sA, sB) => { for (let q = 0; q < 60; q++) { const [ax, az, bx, bz] = G.parca[Math.floor(r() * G.parca.length)], a = r() * 7, o = sA + (sB - sA) * r(), x = (ax + bx) / 2 + Math.cos(a) * Math.abs(o) * 1.3, z = (az + bz) / 2 + Math.sin(a) * Math.abs(o) * 1.3, s = G.kiyi(x, z); if (s >= sA && s <= sB && yolUzak(x, z) > 3) return [x, z, s]; } return null; };
  const kaya = (x, z, R, ay) => { const ic = new THREE.IcosahedronGeometry(1, ay), p = ic.attributes.position, m = new Map(), kim = [], V = [], tz = y(x, z), don = r() * 7, ex = 0.75 + r() * 0.5, ey = 0.5 + r() * 0.35, ez = 0.75 + r() * 0.5, u = r() * 90, c = Math.cos(don), s = Math.sin(don), ton = 0.8 + r() * 0.35, oy = tz + R * ey * (0.12 + 0.3 * r()), D = Array.from({ length: 9 }, () => { const a = r() * 6.28, b = r() * 1.5 - 0.25; return [Math.cos(a) * Math.cos(b), Math.sin(b), Math.sin(a) * Math.cos(b), 0.5 + r() * 0.3]; });
    for (let i = 0; i < p.count; i++) { const k = [p.getX(i), p.getY(i), p.getZ(i)].map((q) => q.toFixed(3)).join(); if (!m.has(k)) { let q = [p.getX(i), p.getY(i), p.getZ(i)]; for (const [a, b, e, h] of D) { const v = q[0] * a + q[1] * b + q[2] * e - h; if (v > 0) q = [q[0] - a * v, q[1] - b * v, q[2] - e * v]; } const g = 1.12 + 0.07 * gurultu(q[0] * 2.3 + u, q[1] * 2.3 + q[2] * 1.9) + 0.03 * gurultu(q[0] * 6 + u, q[2] * 6 + q[1] * 5); m.set(k, V.length); V.push([q[0] * ex * R * g, q[1] * ey * R * g, q[2] * ez * R * g]); } kim[i] = m.get(k); }
    const kul = V.map(([a, b, e]) => { const X = x + a * c - e * s, Z = z + a * s + e * c; return [X, oy + b, Z, y(X, Z)]; }), F = [], N = V.map(() => [0, 0, 0]); for (let i = 0; i < p.count; i += 3) { const f = [kim[i], kim[i + 1], kim[i + 2]], [A, B, E] = f.map((q) => kul[q]); if ([A, B, E].every((q) => q[1] < q[3] - 0.05)) continue; const a = [B[0] - A[0], B[1] - A[1], B[2] - A[2]], b = [E[0] - A[0], E[1] - A[1], E[2] - A[2]], n = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]; for (const q of f) for (let w = 0; w < 3; w++) N[q][w] += n[w]; F.push(f); }
    for (const f of F) { const [A, B, E] = f.map((q) => kul[q]), a = [B[0] - A[0], B[1] - A[1], B[2] - A[2]], b = [E[0] - A[0], E[1] - A[1], E[2] - A[2]], n = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], nL = Math.hypot(...n) || 1; // kırık yüzler: köşe normali yüzünkine yakın
      for (const q of f) { const v = kul[q], L = Math.hypot(...N[q]) || 1, m = N[q].map((w, e) => w / L * 0.3 + n[e] / nL * 0.7), mL = Math.hypot(...m) || 1, dip = smo(0.35, 0, v[1] - Math.max(v[3], G.suY(v[0], v[2]))), k = ton * (1 - 0.5 * dip); I.push(P.length / 3); P.push(v[0] - MX, v[1] - GOL_SU, v[2] - MZ); Nr.push(...m.map((w) => w / mL)); C.push(0.098 * k, 0.089 * k, 0.079 * k); } } ic.dispose(); };
  const say = mobil ? [6, 18, 30] : [13, 66, 150], yigin = Array.from({ length: 8 }, () => yer(-5, 1.5)).filter(Boolean), dagit = (i, c) => { const o = yigin[i % yigin.length]; for (let q = 0; q < 12; q++) { const a = r() * 6.28, u = c * (0.25 + 0.75 * r()), x = o[0] + Math.cos(a) * u, z = o[1] + Math.sin(a) * u, s = G.kiyi(x, z); if (s < 4.5 && s > -11 && yolUzak(x, z) > 3) return [x, z]; } return null; }; // kayalar 8 öbekte, arada tek tük
  for (let i = 0; i < say[0]; i++) { const q = i % 3 === 2 ? yer(-8, 4) : dagit(i, 4); if (q) kaya(q[0], q[1], 0.6 + 0.8 * r() ** 2, mobil ? 1 : 2); if (i % 4 === 3) yield; }
  for (let i = 0; i < say[1]; i++) { const q = i % 4 === 3 ? yer(-10, 3) : dagit(i, 6.5); if (q) kaya(q[0], q[1], 0.14 + 0.32 * r() ** 2, mobil ? 0 : 1); if (i % 20 === 19) yield; }
  // otlar: 7 öbekte, su kenarında; her yaprak ortasından kırık iki parça, uca doğru incelir
  const obek = Array.from({ length: 7 }, () => yer(-3, 0.5)).filter(Boolean); for (let i = 0; i < say[2]; i++) { const o = obek[i % obek.length], a = r() * 6.28, u = 3.8 * r() ** 0.7, x = o[0] + Math.cos(a) * u, z = o[1] + Math.sin(a) * u, s = G.kiyi(x, z); if (s > 1.6 || s < -5) continue; const ty = y(x, z), H = (0.38 + 0.36 * r()) * (s < -3 ? 0.65 : 1), kuru = r();
    for (let e = 0, m = mobil ? 7 : 11; e < m; e++) { const b = (e / m) * 6.28 + r(), yat = 0.12 + 0.4 * r(), h = H * (0.65 + 0.45 * r()), X = x + Math.cos(b) * 0.13 * r() - MX, Z = z + Math.sin(b) * 0.13 * r() - MZ, Y0 = ty - 0.03 - GOL_SU, w = 0.011 + 0.008 * r(), sx = -Math.sin(b) * w, sz = Math.cos(b) * w, n0 = P.length / 3, k = 0.75 + 0.5 * r(), R1 = kuru < 0.35 ? [0.215, 0.178, 0.095] : [0.080, 0.098, 0.040];
      const nok = (v, g) => { const yy = h * v * (1 - 0.25 * yat * v), o2 = h * yat * v * v; P.push(X + Math.cos(b) * o2 + sx * g, Y0 + yy, Z + Math.sin(b) * o2 + sz * g); Nr.push(Math.cos(b) * 0.35, 0.93, Math.sin(b) * 0.35); const q = k * (0.45 + 0.75 * v); C.push(R1[0] * q, R1[1] * q, R1[2] * q); }; nok(0, -1); nok(0, 1); nok(0.55, -0.85); nok(0.55, 0.85); nok(1, 0); I.push(n0, n0 + 1, n0 + 2, n0 + 2, n0 + 1, n0 + 3, n0 + 2, n0 + 3, n0 + 4); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(Nr, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setIndex(I); g.computeBoundingSphere(); return g;
}

const hepsi = (a) => { let r; do r = a.next(); while (!r.done); return r.value; }; // adımları tek seferde koş (deneme betikleri)
export const golAlani = (y, N) => hepsi(alanAdimlari(y, N)), esyaAgi = (...a) => hepsi(esyaAdimlari(...a));

// Döşenebilir dalga dokusu: rg = eğim, b = yükseklik (tam sayı frekanslı sinüsler; yönler rüzgâr çevresinde dağınık)
function dalgaDokusu() {
  const n = 128, r = rastgele(41), H = new Float32Array(n * n), X = new Float32Array(n * n), Z = new Float32Array(n * n), T = Math.PI * 2 / n; let e2 = 0, h2 = 0;
  for (let q = 0; q < 26; q++) { const a = 0.5 + (r() + r() + r() - 1.5) * 1.5, k = 2 + 13 * r() ** 1.4, kx = Math.round(Math.cos(a) * k), kz = Math.round(Math.sin(a) * k); if (!kx && !kz) continue; const K = Math.hypot(kx, kz), g = 1 / K ** 1.35, f = r() * 6.28, sx = [], cx = [], sz = [], cz = []; for (let i = 0; i < n; i++) { sx.push(Math.sin(kx * i * T + f)); cx.push(Math.cos(kx * i * T + f)); sz.push(Math.sin(kz * i * T)); cz.push(Math.cos(kz * i * T)); }
    for (let j = 0, m = 0; j < n; j++) for (let i = 0; i < n; i++, m++) { const s = sx[i] * cz[j] + cx[i] * sz[j], c = cx[i] * cz[j] - sx[i] * sz[j]; H[m] += g * s; X[m] += g * kx * c; Z[m] += g * kz * c; } }
  for (let m = 0; m < n * n; m++) { e2 += X[m] ** 2 + Z[m] ** 2; h2 += H[m] ** 2; } const e = 42 / Math.sqrt(e2 / (2 * n * n)), h = 46 / Math.sqrt(h2 / (n * n)), D = new Uint8Array(n * n * 4), k = (v) => Math.min(255, Math.max(0, Math.round(127.5 + v))); for (let m = 0; m < n * n; m++) { D[m * 4] = k(X[m] * e); D[m * 4 + 1] = k(Z[m] * e); D[m * 4 + 2] = k(H[m] * h); D[m * 4 + 3] = 255; }
  const t = new THREE.DataTexture(D, n, n); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return t;
}
// Suya yansıyan krater duvarı: her yönde ufkun RY uzaklığındaki yüksekliği (r: 0..150 m) ve lav payı (g)
export function ufukTablosu(y, lav, n = 96) { const D = new Uint8Array(n * 4); for (let i = 0; i < n; i++) { const a = (i + 0.5) / n * Math.PI * 2, c = Math.cos(a), s = Math.sin(a); let en = 0, l = 0, m = 0; for (let r = 180; r <= 900; r += 30) { const x = MX + c * r, z = MZ + s * r, e = (y(x, z) - GOL_SU) / r; if (e > en) en = e; if (r < 500) { l += lav(x, z); m++; } } D[i * 4] = Math.min(255, en * RY / 150 * 255); D[i * 4 + 1] = Math.min(255, l / m * 255); D[i * 4 + 3] = 255; } const t = new THREE.DataTexture(D, n, 1); t.wrapS = THREE.RepeatWrapping; t.magFilter = t.minFilter = THREE.LinearFilter; t.needsUpdate = true; return t; }

const GURULTU = `float gH(vec2 p) { vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
  float gN(vec2 p) { vec2 i = floor(p), u = fract(p); u = u * u * (3.0 - 2.0 * u); return mix(mix(gH(i), gH(i + vec2(1.0, 0.0)), u.x), mix(gH(i + vec2(0.0, 1.0)), gH(i + vec2(1.0, 1.0)), u.x), u.y); }`;
const KIYI_COZ = 'float sK = vS + (gN(vYer / 2.6) - 0.5) * 1.5 + (gN(vYer / 0.55 + 9.0) - 0.5) * 0.45;'; // kıyı çizgisinin ince girintisi (su ve çakılda aynı)
const KOSE = (s) => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float aS; varying float vS; varying vec2 vYer;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvS = aS; vYer = position.xz;'); };

function suMalzemesi(U, karFoto, mobil) {
  const m = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.1, metalness: 0, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -6 });
  m.onBeforeCompile = (s) => { KOSE(s); Object.assign(s.uniforms, U, { uKar: HAVA_U.kar, tKarFoto: KAR_FOTO.renk, uKarFotoVar: KAR_FOTO.var });
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      varying float vS; varying vec2 vYer; uniform float uKar, uYans; uniform vec2 uK1, uK2, uK3, uK4; uniform sampler2D tDalga, tUfuk, tKarFoto; uniform float uKarFotoVar;
      ${GURULTU}
      ${karFoto ? KAR_RENK_GLSL : ''}
      float gYuz, gBuz, gKarM, gSu;`)
    .replace('#include <color_fragment>', `${KIYI_COZ}
      float dW = max(sK, 0.0), uz = length(vViewPosition);
      // buz kıyıdan içeri doğru tutar (kar 0,4 → 0,75)
      float nB = gN(vYer / 31.0 + 3.0); gBuz = smoothstep(0.0, 0.2, uKar - 0.36 - 0.0035 * min(vS, 36.0) + 0.12 * (nB - 0.5));
      // su: kıyıda sığ ve açık, içeride koyu yeşil (Sentinel-2 yaz sonu yansıması 0,006 / 0,017 / 0,009); lacivert payı gök yansımasından gelir
      float derin = 1.0 - exp(-dW * 0.105); vec3 suR = mix(vec3(0.075, 0.120, 0.078), vec3(0.0058, 0.0225, 0.0185), smoothstep(0.05, 0.90, derin)) * (0.9 + 0.2 * nB);
      gSu = mix((1.0 - exp(-dW * 0.34)) * 0.985, 1.0, smoothstep(9.0, 12.0, vS)); gYuz = smoothstep(0.0, 0.3, sK);
      gKarM = 0.0;
      if (gBuz > 0.001) {
        vec2 rz = vec2(vYer.x * 0.85 + vYer.y * 0.53, vYer.y * 0.85 - vYer.x * 0.53); // rüzgâr yönünde uzamış kar lekeleri
        float kL = gN(rz / vec2(34.0, 13.0)) * 0.55 + gN(rz / vec2(11.0, 4.2) + 5.0) * 0.3 + gN(rz / vec2(2.6, 1.1) + 11.0) * 0.15;
        gKarM = smoothstep(0.47, 0.60, kL + 0.22 * smoothstep(7.0, 0.0, sK) + 0.16 * (uKar - 0.8));
        // çatlaklar: iki ölçekte sırt gürültüsü, uzakta söner
        vec2 cB = vYer + (vec2(gN(vYer / 6.0), gN(vYer / 6.0 + 8.0)) - 0.5) * 5.0; float ca = abs(gN(cB / 15.0) - 0.5), cb = abs(gN(cB / 5.2 + 21.0) - 0.5);
        float cat = (smoothstep(0.014, 0.0, ca) + 0.45 * smoothstep(0.018, 0.0, cb)) * (1.0 - smoothstep(25.0, 130.0, uz));
        vec3 buzR = mix(vec3(0.20, 0.265, 0.285), vec3(0.085, 0.130, 0.150), derin) * (0.8 + 0.4 * gN(vYer / 4.3 + 2.0)); buzR = mix(buzR, vec3(0.5, 0.56, 0.6), cat * 0.6);
        vec3 karR = ${karFoto ? 'kisKarRengi(vYer)' : 'vec3(0.94, 0.945, 0.96)'};
        suR = mix(suR, mix(buzR, karR, gKarM), gBuz); gSu = mix(gSu, 1.0, gBuz); gYuz = mix(gYuz, smoothstep(-0.6, 0.6, sK), gBuz);
      }
      if (gYuz < 0.004) discard;
      diffuseColor.rgb = suR;`)
    .replace('#include <roughnessmap_fragment>', `float esinti = smoothstep(0.30, 0.72, texture2D(tDalga, vYer / 190.0 + uK4).b * 0.6 + texture2D(tDalga, vYer / 83.0 - uK4 * 1.7).b * 0.4); // esinti lekeleri: dalgalı ve durgun yerler
      float roughnessFactor = mix(mix(0.07, 0.20, smoothstep(8.0, 220.0, uz)) * (0.75 + 0.5 * esinti), mix(0.24, 0.92, gKarM), gBuz);`)
    .replace('#include <normal_fragment_maps>', `vec2 eg = (texture2D(tDalga, vYer / 13.0 + uK1).rg - 0.5) * 0.42 + (texture2D(tDalga, vec2(vYer.y, -vYer.x) / 4.7 + uK2).rg - 0.5).yx * vec2(-1.0, 1.0) * 0.40 ${mobil ? '' : '+ (texture2D(tDalga, vYer / 1.45 + uK3).rg - 0.5) * 0.30'};
      eg *= (0.16 + 0.42 * esinti) * (0.35 + 0.65 * smoothstep(0.0, 6.0, sK)) * (1.0 - gBuz) * mix(1.0, 0.5, smoothstep(30.0, 260.0, uz));
      if (gBuz > 0.001) eg += (vec2(gN(vYer / 1.7), gN(vYer / 1.7 + 6.0)) - 0.5) * mix(0.02, 0.16, gKarM) * gBuz;
      vec3 kD = normalize((vec4(-vViewPosition, 0.0) * viewMatrix).xyz); // kameradan yüzeye (dünya)
      eg += kD.xz * (0.012 + 0.038 * esinti) * smoothstep(10.0, 160.0, uz) * (1.0 - gBuz); // yatık bakışta görünen dalga yüzleri bize dönüktür: yansıma ufuktan yukarı kayar
      vec3 nD = normalize(vec3(-eg.x, 1.0, -eg.y)); normal = normalize((viewMatrix * vec4(nD, 0.0)).xyz);`)
    .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>\n totalEmissiveRadiance += vec3(0.14, 0.16, 0.19) * gKarM * gBuz * ${karFoto ? '0.3' : '1.0'};`)
    .replace('#include <lights_physical_fragment>', '#include <lights_physical_fragment>\n material.specularColor = material.specularColorBlended = vec3(0.021); material.specularF90 = 0.54; // dalgalı suda yatık bakış yansıması aynadaki kadar güçlü değil')
    .replace('#include <lights_fragment_maps>', `#include <lights_fragment_maps>
      { // yansıma: gök (ortam haritası) ve altında krater duvarı
        vec3 yR = reflect(kD, nD); vec2 yY = normalize(yR.xz + 1e-5); float bb = dot(vYer, yY), kk = -bb + sqrt(max(bb * bb - dot(vYer, vYer) + ${(RY * RY).toFixed(1)}, 0.0)); vec2 vz = (vYer + yY * kk) / ${RY.toFixed(1)};
        float yuk = max(yR.y, 0.0) / max(length(yR.xz), 0.02) * kk; vec4 uf = texture2D(tUfuk, vec2(atan(vz.y, vz.x) * 0.15915494 + 1.0, 0.5)); float ufY = uf.r * 150.0;
        float dv = 1.0 - smoothstep(ufY * 0.45 - 4.0, ufY * 1.35 + 7.0, yuk + (gN(vz * 21.0) - 0.5) * 6.0); // geniş geçiş: dalga yüzleri göğü ve yamacı karıştırır
        vec3 dR = mix(vec3(0.095, 0.093, 0.062), vec3(0.078, 0.065, 0.053), clamp(uf.g + (gN(vec2(yuk / 9.0, vz.x * 14.0)) - 0.5) * 0.7, 0.0, 1.0)); dR = mix(dR, vec3(0.80, 0.81, 0.83), uKar * 0.85);
        vec3 dA = irradiance + iblIrradiance;
        #if NUM_DIR_LIGHTS > 0
          vec3 dN = normalize((viewMatrix * vec4(-vz.x * 0.4, 1.0, -vz.y * 0.4, 0.0)).xyz); dA += directionalLights[0].color * max(0.0, dot(dN, directionalLights[0].direction));
        #endif
        vec3 gR = radiance * uYans; gR = mix(gR, vec3(dot(gR, vec3(0.3, 0.59, 0.11))) * vec3(0.90, 1.0, 1.06), 0.45 + 0.35 * gBuz) * (1.0 - 0.45 * gBuz);
        radiance = mix(gR, dR * dA * RECIPROCAL_PI, dv * (1.0 - 0.6 * gBuz));
      }`)
    // sığ suda parıltı saydamlıkla sönmesin: saydamlık yalnız suyun rengine uygulanır, yansıma üstüne biner
    .replace('#include <opaque_fragment>', `float fr = clamp(dot(reflectedLight.indirectSpecular + reflectedLight.directSpecular, vec3(0.333)) * 1.4 + 0.02, 0.0, 1.0), aS = gSu + (1.0 - gSu) * fr;
      outgoingLight = ((totalDiffuse + totalEmissiveRadiance) * gSu + totalSpecular) / max(aS, 0.02); diffuseColor.a = aS * gYuz;
      #include <opaque_fragment>`); };
  m.customProgramCacheKey = () => 'tendurekSu4' + (karFoto ? 'k' : '') + (mobil ? 'm' : ''); return m;
}

function kiyiMalzemesi(U, karFoto, mobil) {
  const m = dokuEkle(new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.96, metalness: 0, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -3 }), [[1.9, 0.07], [17, 0.09]], { karFoto }), eski = m.onBeforeCompile, anahtar = m.customProgramCacheKey();
  m.onBeforeCompile = (s, r) => { eski(s, r); KOSE(s); Object.assign(s.uniforms, { tCakil: U.tCakil, tCakilN: U.tCakilN, tOt: U.tOt, uFoto: U.uFoto });
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      varying float vS; varying vec2 vYer; uniform sampler2D tCakil, tCakilN, tOt; uniform float uFoto; ${GURULTU} float kIslak = 0.0, kCakil = 1.0, kKaba = 1.0;`)
    .replace('diffuseColor.rgb *= dkT;', `diffuseColor.rgb *= dkT;
      ${KIYI_COZ}
      { float dd = -sK, nA = gN(vYer / 9.0 + 4.0), nC = gN(vYer / 3.3 + 7.0), px = length(fwidth(vYer));
        vec3 c1 = texture2D(tCakil, vYer / 2.3).rgb, c2 = texture2D(tCakil, vec2(vYer.y, -vYer.x) / 7.1 + 0.37).rgb; float cl = mix(0.62, dot(c1 * 0.6 + c2 * 0.4, vec3(0.3, 0.59, 0.11)), uFoto);
        vec3 cak = mix(vec3(0.138, 0.127, 0.094), vec3(0.232, 0.214, 0.160), clamp(nA * 0.7 + nC * 0.5 - 0.1, 0.0, 1.0)) * mix(0.95, 0.30 + 1.12 * cl, 0.9) * mix(vec3(1.0), c1 / max(dot(c1, vec3(0.333)), 0.05), 0.35 * uFoto);
        float yk = 1.0 - smoothstep(0.012, 0.05, px); if (yk > 0.01) { // tek tek iri taşlar (yalnız yakında), açık ve koyu
          vec2 tp = vYer / 0.155 + (vec2(nC, nA) - 0.5) * 3.0, ti = floor(tp), tk = vec2(gH(ti), gH(ti + 7.3)); vec2 tf = fract(tp) - 0.5 - (tk - 0.5) * 0.5; float th = gH(ti + 3.1), tr = 0.10 + 0.20 * tk.x * th, ta = tk.y * 3.1, td = length(vec2(tf.x * cos(ta) + tf.y * sin(ta), (tf.y * cos(ta) - tf.x * sin(ta)) * (1.1 + 0.8 * tk.x)));
          float tv = step(0.52, gH(ti + 1.7)) * yk; cak *= mix(1.0, (th < 0.45 ? 0.55 + 0.3 * th : 1.05 + 0.75 * th) * (1.10 - 0.30 * td / tr), tv * smoothstep(tr, tr - 0.06, td)); }
        kKaba = smoothstep(0.30, 0.62, gN(vYer / 5.3 + 13.0) * 0.6 + nC * 0.4); cak = mix(dot(cak, vec3(0.333)) * vec3(1.10, 1.02, 0.80) * 0.94, cak, 0.35 + 0.65 * kKaba); kKaba = 0.35 + 0.65 * kKaba; // yer yer ince kum
        // otlu toprak: kıyıdan 4–9 m içeride başlar, düzensiz; aralarında uyduda da görünen, suyu çepeçevre dolanan açık renk çıplak şerit
        float otM = smoothstep(3.2, 8.5, dd + (nA - 0.5) * 8.0 + (nC - 0.5) * 3.0); vec3 ot = mix(vec3(0.064, 0.074, 0.036), vec3(0.104, 0.097, 0.056), clamp(nC * 1.2 - 0.1 + smoothstep(6.0, 16.0, dd) * 0.35, 0.0, 1.0));
        ot *= mix(1.0, dot(texture2D(tOt, vYer / 5.9).rgb, vec3(0.3, 0.59, 0.11)) * 4.2, 0.85 * uFoto); otM *= 1.0 - 0.6 * smoothstep(2.6, 0.3, abs(dd - 8.0 - (nA - 0.5) * 3.0)) * smoothstep(0.1, 0.6, nC); kCakil = 1.0 - otM;
        diffuseColor.rgb = mix(cak, ot, otM) * dkT;
        // ıslak bant ve su altı: koyu, suya doğru yosunlu
        kIslak = smoothstep(1.9 + nC, 0.5, dd); diffuseColor.rgb *= 1.0 - 0.52 * kIslak; diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.030, 0.042, 0.022) * (0.6 + 0.9 * cl), 0.75 * smoothstep(0.2, 6.0, sK + (nC - 0.5) * 2.0));
        diffuseColor.a = 1.0 - smoothstep(5.0, 16.0, dd + (nA - 0.5) * 9.0 + (nC - 0.5) * 4.0); diffuseColor.a *= smoothstep(${mobil ? '16.5, 13.5' : '19.5, 15.5'}, -vS); if (diffuseColor.a < 0.01) discard; }`)
    .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n roughnessFactor = mix(roughnessFactor, 0.70, kIslak);')
    .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
      ${mobil ? '' : `if (uFoto > 0.5) { vec3 cn = texture2D(tCakilN, vYer / 2.3).xyz * 2.0 - 1.0; cn.xy *= 0.48 * kCakil * kKaba * (1.0 - dkKarM); vec3 kT = normalize((viewMatrix * vec4(1.0, 0.0, 0.0, 0.0)).xyz); kT = normalize(kT - normal * dot(normal, kT)); vec3 kB = -cross(normal, kT); normal = normalize(kT * cn.x + kB * cn.y + normal * max(0.3, cn.z)); }`}`); };
  m.customProgramCacheKey = () => anahtar + 'tendurekKiyi5' + (mobil ? 'm' : ''); return m;
}

function esyaMalzemesi(U, karFoto) {
  const m = dokuEkle(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.93, metalness: 0, side: THREE.DoubleSide }), [[0.35, 0.16], [1.7, 0.12]], { karFoto }), eski = m.onBeforeCompile, anahtar = m.customProgramCacheKey();
  m.onBeforeCompile = (s, r) => { eski(s, r); s.uniforms.tKaya = U.tKaya; s.uniforms.uFoto = U.uFoto; s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D tKaya; uniform float uFoto;')
    .replace('diffuseColor.rgb *= dkT;', `diffuseColor.rgb *= dkT; if (uFoto > 0.5 && vColor.b > vColor.r * 0.6) { vec3 an = abs(vDkN); vec2 ku = (an.y > max(an.x, an.z) ? vDk.xz : an.x > an.z ? vDk.zy : vDk.xy) / 1.7; diffuseColor.rgb *= mix(vec3(1.0), texture2D(tKaya, ku).rgb / vec3(0.045, 0.036, 0.026), 0.75); }`)
    .replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\n normal = normalize(vNormal);') // ot yaprağının arkası kararmasın
    .replace('diffuseColor.rgb = mix(diffuseColor.rgb, karRenk, dkKarM);', 'dkKarM *= 1.0 - 0.72 * step(vColor.b, vColor.r * 0.6);\n diffuseColor.rgb = mix(diffuseColor.rgb, karRenk, dkKarM);'); }; // ot (mavisi az) karın içinden görünür
  m.customProgramCacheKey = () => anahtar + 'tendurekGolEsya2'; return m;
}

export async function kur(T) {
  const { zemin, mobil, sahne } = T, y = (x, z) => zemin.y(x, z), nefes = () => new Promise((r) => setTimeout(r, 0)), grup = new THREE.Group(); grup.name = 'tendurek_gol';
  const yay = async (a) => { for (;;) { const r = a.next(); await nefes(); if (r.done) return r.value; } }, G = await yay(alanAdimlari(y, mobil ? 6 : 12)); // kareler arasında, adım adım
  const gSu = suAgi(G); await nefes(); const gKiyi = kiyiAgi(G, mobil); await nefes();
  const gEsya = await yay(esyaAdimlari(G, y, mobil, T.yolUzak)), bos = new THREE.DataTexture(new Uint8Array([160, 155, 148, 255]), 1, 1); bos.needsUpdate = true;
  let karFoto = false; try { const d = AYAR.malzeme?.('arazi', {}, THREE); karFoto = !!d?.customProgramCacheKey?.().includes('kf2'); d?.dispose(); } catch {} // kar rengi arazininkiyle aynı yoldan
  const U = { uYans: { value: 7 }, uK1: { value: new THREE.Vector2() }, uK2: { value: new THREE.Vector2() }, uK3: { value: new THREE.Vector2() }, uK4: { value: new THREE.Vector2() }, tDalga: { value: dalgaDokusu() }, tUfuk: { value: ufukTablosu(y, T.lav) }, tCakil: { value: bos }, tCakilN: { value: bos }, tOt: { value: bos }, tKaya: { value: bos }, uFoto: { value: 0 } };
  const ekle = (g, m, ad, sira) => { const o = new THREE.Mesh(g, m); o.name = 'tendurek_gol_' + ad; o.position.set(MX, GOL_SU, MZ); o.receiveShadow = true; o.renderOrder = sira; o.updateMatrixWorld(); grup.add(o); return o; };
  const mKiyi = kiyiMalzemesi(U, karFoto, mobil), mSu = suMalzemesi(U, karFoto, mobil), mEsya = esyaMalzemesi(U, karFoto);
  const kiyi = ekle(gKiyi, mKiyi, 'kiyi', 1), su = ekle(gSu, mSu, 'su', 2), esya = ekle(gEsya, mEsya, 'esya', 0); esya.castShadow = !mobil;
  let silindi = false; const foto = Promise.all([doku('cakil_renk'), mobil ? null : doku('cakil_normal', { renk: false }), doku('cayir_renk'), doku('kaya_renk')]).then(([a, b, c, k]) => { if (silindi || !a || !c || !k || (!mobil && !b)) return; U.tKaya.value = k; U.tCakil.value = a; U.tCakilN.value = b ?? bos; U.tOt.value = c; U.uFoto.value = 1; }).catch(() => {});
  await Promise.race([foto, new Promise((r) => setTimeout(r, 1500))]);
  const kay = (v, t, a, b) => v.set((t * a) % 1, (t * b) % 1);
  return { grup, suY: GOL_SU, kiyi: G.kiyi, // kiyi(x, z): kıyı çizgisine metre (+ su içi, en çok ±36)
    guncelle(dt, D) {
      const uz = Math.hypot(D.kx - MX, D.kz - MZ); esya.visible = uz < 900; kiyi.visible = uz < 4000; if (uz > 6000) return;
      const t = D.t, e = sahne.environmentIntensity ?? 1; kay(U.uK1.value, t, -0.034, -0.021); kay(U.uK2.value, t, 0.052, -0.071); kay(U.uK3.value, t, -0.21, -0.16); kay(U.uK4.value, t, -0.0055, -0.0032);
      U.uYans.value = Math.min(0.7, Math.max(0.03, e * 4.6)) / Math.max(e, 0.004) * (1 - 0.45 * (D.gece ?? 0)); // yansıma gök kadar parlak (ortam ışığı kısık tutulur; araçlardaki ×7'nin altı: göl koyu kalsın)
    },
    birak() { silindi = true; for (const g of [gSu, gKiyi, gEsya]) g.dispose(); for (const m of [mSu, mKiyi, mEsya]) m.dispose(); U.tDalga.value.dispose(); U.tUfuk.value.dispose(); bos.dispose(); } }; // fotoğraf dokuları ortak (varlik.js): bırakılmaz
}
