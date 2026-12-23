// Ağrı Dağı kayaları: koyu gri andezit/bazalt bloklar (yer yer kızıl-kahve oksitli). Lav akıntısı kenarında blok yığını, sırtta ana kaya çıkması, dik yamacın dibinde döküntü konisi, ev iriliğinde tek kayalar, aralarında çakıl.
// Yoğunluk veriden: yükselti kuşağı, kabartma (45 m'lik yükseltinin çevre ortalamasından farkı: akıntı üstü ve kenarı), uydu rengi (koyu = lav), WorldCover, buz. Buzda kaya yok, yalnız kardan çıkan sırtlar.
// Yerleşim dünya ızgarasına bağlı ve belirlenimci (aynı hücrede hep aynı kaya). Kamera çevresindeki hücreler kare başına süre sınırıyla üretilip saklanır; görünenler örnek havuzuna yazılır.
// Çarpışma: yarıçapı 0,9 m'den iri kaya, yığın ve sırt zemin.engelMi (araç) zincirine; 0,5 m'den iriler ctx.engelIt (yaya, at, katır, kayakçı) zincirine girer. Uçurum ve Küçük Ağrı kayaları (agridagi-ucurum.js carp) da buradan bağlanır. Öbür parçalar için: engeller(x, z, r), temizle(x, z, r).
// Biçim, malzeme ve dizme düzeni tendurek-kaya.js'ten uyarlandı. Eski kayalar (dag_kaya, dag_volkanik_kayalar) burada gizlenir, birak() edince geri açılır.
import * as THREE from './lib/three.module.js';
import { AGRIDAGI_KUTU, KUCUK, KORU, KAZI, MEVSIM_KAR, korunan, kutuda, smo, rastgele, gurultu, yolUzaklikKur } from './agridagi-yer.js';
import { dokuEkle, HAVA_U } from './stiller/ortak.js';
import { mevsimKarGLSL } from './agridagi-uzak.js';
import { doku } from './varlik.js';

const TAU = Math.PI * 2, YOL_PAY = 1.5, IRI = 0.9, CANLI = 0.5; // IRI, CANLI: aracı ve canlıyı durduran en küçük kaya yarıçapı (m)
const tohum = (i, j, k) => { let h = Math.imul(i, 374761393) ^ Math.imul(j, 668265263) ^ Math.imul(k + 29, 1540483477); h = Math.imul(h ^ (h >>> 13), 1274126177); return (h ^ (h >>> 16)) >>> 0; };
const kare3 = (x, y, z) => gurultu(x + y * 0.71 + 31.4, z - y * 0.63 - 12.7); // ucuz 3B gürültü (iki eğik kesit)

// ---------- biçim ----------
// dışbükey çokyüzlü: büyük küp, düzlemlerle [nx, ny, nz, d] kesilir → yüz çokgenleri (dışarıdan saat yönü tersine)
function kesme(D) {
  const B = 4, K = [[-B, -B, -B], [B, -B, -B], [B, B, -B], [-B, B, -B], [-B, -B, B], [B, -B, B], [B, B, B], [-B, B, B]];
  let Y = [[0, 3, 2, 1], [4, 5, 6, 7], [0, 1, 5, 4], [3, 7, 6, 2], [0, 4, 7, 3], [1, 2, 6, 5]].map((f) => f.map((i) => K[i]));
  for (const [nx, ny, nz, d] of D) {
    const yeni = [], kapak = [], u = (p) => p[0] * nx + p[1] * ny + p[2] * nz - d;
    for (const f of Y) {
      const c = []; for (let i = 0; i < f.length; i++) { const a = f[i], b = f[(i + 1) % f.length], ua = u(a), ub = u(b); if (ua <= 0) c.push(a); if ((ua < 0 && ub > 0) || (ua > 0 && ub < 0)) { const t = ua / (ua - ub), p = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]; c.push(p); if (!kapak.some((q) => Math.hypot(q[0] - p[0], q[1] - p[1], q[2] - p[2]) < 1e-6)) kapak.push(p); } }
      if (c.length > 2) yeni.push(c);
    }
    if (kapak.length > 2) {
      const m = [0, 1, 2].map((e) => kapak.reduce((t, p) => t + p[e], 0) / kapak.length), a = Math.abs(ny) < 0.9 ? [nz, 0, -nx] : [0, -nz, ny], L = Math.hypot(...a), A = a.map((v) => v / L), C = [ny * A[2] - nz * A[1], nz * A[0] - nx * A[2], nx * A[1] - ny * A[0]];
      const aci = (p) => Math.atan2((p[0] - m[0]) * C[0] + (p[1] - m[1]) * C[1] + (p[2] - m[2]) * C[2], (p[0] - m[0]) * A[0] + (p[1] - m[1]) * A[1] + (p[2] - m[2]) * A[2]);
      yeni.push(kapak.sort((p, q) => aci(p) - aci(q)));
    }
    Y = yeni;
  }
  return Y;
}
// blok: altı eklem yüzü + köşe ve kenar kırıkları. en: [x, y, z] yarı ölçü, egri: yüzlerin küpten sapması
function blokYuzleri(R, en, kirik, egri = 0.62) {
  const D = [], birim = (v) => { const L = Math.hypot(...v); return v.map((q) => q / L); };
  for (let e = 0; e < 3; e++) for (const s of [-1, 1]) { const n = birim([0, 1, 2].map((q) => (q === e ? s : (R() - 0.5) * egri))); D.push([...n, en[e] * (0.84 + 0.3 * R())]); }
  for (let k = 0; k < kirik; k++) { const n = birim([0, 1, 2].map(() => (R() < 0.5 ? -1 : 1) * (0.18 + R()))); D.push([...n, (Math.abs(n[0]) * en[0] + Math.abs(n[1]) * en[1] + Math.abs(n[2]) * en[2]) * (0.66 + 0.2 * R())]); }
  return kesme(D);
}
// yüzler → üçgen ağı; hedef üçgen sayısına dek en uzun kenar bölünür, köşeler pürüzlenir. Döner: { P, N, T } (dizinsiz: konum, normal, ton)
function kabart(Y, hedef, genlik, tohumu, yumusat = 0.3) {
  const V = [], U = [], kose = (p) => { const i = V.findIndex((q) => (q[0] - p[0]) ** 2 + (q[1] - p[1]) ** 2 + (q[2] - p[2]) ** 2 < 0.0036); if (i >= 0) return i; return V.push([...p]) - 1; }; // 6 cm'den yakın köşeler kaynar (iğne üçgen kalmasın)
  Y.forEach((f, yz) => { const c = f.map(kose).filter((v, i, a) => v !== a[(i + 1) % a.length]); for (let i = 1; i < c.length - 1; i++) if (c[0] !== c[i + 1] && c[0] !== c[i]) U.push([c[0], c[i], c[i + 1], yz]); });
  const uz = (a, b) => (V[a][0] - V[b][0]) ** 2 + (V[a][1] - V[b][1]) ** 2 + (V[a][2] - V[b][2]) ** 2;
  while (U.length < hedef) {
    let en = -1, ea = 0, eb = 0; for (const t of U) for (let e = 0; e < 3; e++) { const a = t[e], b = t[(e + 1) % 3]; if (a < b) { const d = uz(a, b); if (d > en) { en = d; ea = a; eb = b; } } } if (en <= 0) break;
    const m = V.length; V.push([0, 1, 2].map((q) => (V[ea][q] + V[eb][q]) / 2));
    for (let i = U.length - 1; i >= 0; i--) { const t = U[i]; for (let e = 0; e < 3; e++) { const a = t[e], b = t[(e + 1) % 3], c = t[(e + 2) % 3]; if ((a === ea && b === eb) || (a === eb && b === ea)) { U[i] = [a, m, c, t[3]]; U.push([m, b, c, t[3]]); break; } } }
  }
  const yn = Y.map((f) => { let x = 0, y = 0, z = 0; for (let i = 0; i < f.length; i++) { const a = f[i], b = f[(i + 1) % f.length]; x += (a[1] - b[1]) * (a[2] + b[2]); y += (a[2] - b[2]) * (a[0] + b[0]); z += (a[0] - b[0]) * (a[1] + b[1]); } const L = Math.hypot(x, y, z) || 1; return [x / L, y / L, z / L]; });
  const yz = V.map(() => new Set()); for (const t of U) for (let e = 0; e < 3; e++) yz[t[e]].add(t[3]);
  const ton = V.map((p, i) => { // kenar köşeleri içeri kırılır (aşınmış, açık renk), yüz içi hafif dalgalı
    const s = tohumu * 7.31, a = kare3(p[0] * 2.3 + s, p[1] * 2.3, p[2] * 2.3), b = kare3(p[0] * 5.7 + s + 9, p[1] * 5.7, p[2] * 5.7 + 3); let n = [0, 0, 0]; for (const q of yz[i]) n = n.map((v, e) => v + yn[q][e]); const L = Math.hypot(...n) || 1, kenar = yz[i].size > 1, basamak = kare3(p[0] * 1.5 + s + 20, p[1] * 3.1, p[2] * 1.5) > 0.12 ? 0.8 : 0, k = -genlik * basamak + (kenar ? -genlik * (0.3 + 1.7 * Math.max(0, a) + 0.8 * Math.max(0, b)) : genlik * (0.8 * a + 0.6 * b)); // basamak: kopmuş kabuk
    for (let e = 0; e < 3; e++) p[e] += (n[e] / L) * k; return kenar ? 1.1 + 0.12 * b : 0.96 + 0.22 * a; });
  const tn = U.map(([a, b, c]) => { const A = V[a], B = V[b], C = V[c], u = [B[0] - A[0], B[1] - A[1], B[2] - A[2]], v = [C[0] - A[0], C[1] - A[1], C[2] - A[2]]; return [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]; });
  const top = V.map(() => [0, 0, 0]), yuz = new Map(); U.forEach((t, i) => { for (let e = 0; e < 3; e++) { const k = t[e] * 64 + t[3]; let y = yuz.get(k); if (!y) yuz.set(k, (y = [0, 0, 0])); for (let q = 0; q < 3; q++) { y[q] += tn[i][q]; top[t[e]][q] += tn[i][q]; } } });
  const P = [], N = [], T = [], br = (v) => { const L = Math.hypot(...v) || 1; return [v[0] / L, v[1] / L, v[2] / L]; };
  for (const t of U) for (let e = 0; e < 3; e++) { const y = br(yuz.get(t[e] * 64 + t[3])), o = br(top[t[e]]); P.push(...V[t[e]]); N.push(...br([0, 1, 2].map((q) => y[q] * (1 - yumusat) + o[q] * yumusat))); T.push(ton[t[e]]); }
  return { P, N, T };
}
const boyla = (b, en = 1.1) => { let m = 0; for (let i = 0; i < b.P.length; i += 3) m = Math.max(m, Math.hypot(b.P[i], b.P[i + 1], b.P[i + 2])); return en / m; }; // en uzak köşe "en" olsun
// tek kaya biçimleri: iri küt blok, yassı levha, dik kama. Uzak hâl aynı çokyüzlünün bölünmemişi: geçişte siluet değişmez
const BICIM = [[524, [0.96, 0.8, 0.84], 7], [628, [1.05, 0.55, 0.86], 6], [540, [0.78, 0.94, 0.72], 7]];
async function blokGeometrisi(hedef, nefes) {
  const L = []; for (const [s, en, k] of BICIM) { const y = blokYuzleri(rastgele(s), en, k), o = boyla(kabart(y, 0, 0, s)), b = kabart(y, hedef, hedef ? 0.08 : 0.05, s); for (let i = 0; i < b.P.length; i++) b.P[i] *= o; L.push(b); await nefes(); }
  const g = bicimBirlestir(L); g.userData.kose = L.map((b) => { const m = new Map(); for (let i = 0; i < b.P.length; i += 3) m.set(b.P.slice(i, i + 3).map((v) => v.toFixed(3)).join(), b.P.slice(i, i + 3)); return [...m.values()].flat(); }); return g; // kose: tek tek köşeler (kayayı toprağa oturtmak için)
}
function bicimBirlestir(L) { // en çok üç biçim tek geometride; örnek hangisini çizeceğini aKoz.w'nin tam kısmıyla seçer
  const n = Math.max(...L.map((b) => b.T.length)), g = new THREE.BufferGeometry();
  const doldur = (d, k) => { const a = new Float32Array(n * k); a.set(d); return a; }; // kısa biçimin artan üçgenleri tek noktada (çizilmez)
  g.setAttribute('position', new THREE.BufferAttribute(doldur(L[0].P, 3), 3)); g.setAttribute('normal', new THREE.BufferAttribute(doldur(L[0].N, 3), 3)); g.setAttribute('aTon', new THREE.BufferAttribute(doldur(L[0].T, 1), 1));
  for (const q of [1, 2]) { const p = new Float32Array(n * 4); if (!L[q]) L[q] = { P: [], N: [], T: [] }; for (let i = 0; i < L[q].T.length; i++) p.set([L[q].P[i * 3], L[q].P[i * 3 + 1], L[q].P[i * 3 + 2], L[q].T[i]], i * 4); g.setAttribute('aKp' + (q + 1), new THREE.BufferAttribute(p, 4)); g.setAttribute('aKn' + (q + 1), new THREE.BufferAttribute(doldur(L[q].N, 3), 3)); }
  g.userData.bicim = L; return g;
}
// birleşik küme: taşlar alttaki yüzeye oturtulur (alt yüzünün "gomulu" payı toprağa ya da alttaki taşa girer: asılı taş kalmaz). taban(x, z): toprak/dolgu yüzeyi; onun altında kalan üçgen atılır
function kume(taban, [x0, x1, z0, z1], adim = 0.2) {
  const P = [], N = [], T = [], w = Math.ceil((x1 - x0) / adim), l = Math.ceil((z1 - z0) / adim), H = new Float32Array(w * l), m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), v = new THREE.Vector3(), nm = new THREE.Matrix3(), O = new THREE.Vector3();
  for (let j = 0; j < l; j++) for (let i = 0; i < w; i++) H[j * w + i] = Math.max(-0.04, taban(x0 + (i + 0.5) * adim, z0 + (j + 0.5) * adim)); // taşlar toprağa (y 0) ya da dolguya oturur
  const oku = (x, z) => H[Math.min(l - 1, Math.max(0, Math.floor((z - z0) / adim))) * w + Math.min(w - 1, Math.max(0, Math.floor((x - x0) / adim)))];
  const K = { P, N, T, oku,
    ekle(b, s, x, z, [a, c, d], gomulu = 0.72, tonu = 1) {
      m.compose(O, q.setFromEuler(e.set(a, c, d, 'YXZ')), v.set(...s)); nm.getNormalMatrix(m); const M = m.elements, n = b.T.length, X = new Float32Array(n * 3); for (let i = 0; i < n; i++) { const p = b.P, k = i * 3; X[k] = x + M[0] * p[k] + M[4] * p[k + 1] + M[8] * p[k + 2]; X[k + 1] = M[1] * p[k] + M[5] * p[k + 1] + M[9] * p[k + 2]; X[k + 2] = z + M[2] * p[k] + M[6] * p[k + 1] + M[10] * p[k + 2]; }
      const G = new Map(); for (let t = 0; t < n * 3; t += 9) { // taşın alt ve üst yüzü, kareler üstünde
        const ax = X[t], az = X[t + 2], bx = X[t + 3], bz = X[t + 5], cx = X[t + 6], cz = X[t + 8], D = (bz - cz) * (ax - cx) + (cx - bx) * (az - cz); if (Math.abs(D) < 1e-7) continue;
        for (let j = Math.max(0, Math.floor((Math.min(az, bz, cz) - z0) / adim)); j <= Math.min(l - 1, Math.floor((Math.max(az, bz, cz) - z0) / adim)); j++) for (let i = Math.max(0, Math.floor((Math.min(ax, bx, cx) - x0) / adim)); i <= Math.min(w - 1, Math.floor((Math.max(ax, bx, cx) - x0) / adim)); i++) {
          const px = x0 + (i + 0.5) * adim, pz = z0 + (j + 0.5) * adim, u = ((bz - cz) * (px - cx) + (cx - bx) * (pz - cz)) / D, r = ((cz - az) * (px - cx) + (ax - cx) * (pz - cz)) / D; if (u < 0 || r < 0 || u + r > 1) continue; const y = u * X[t + 1] + r * X[t + 4] + (1 - u - r) * X[t + 7], k = j * w + i, g = G.get(k); if (!g) G.set(k, [y, y]); else { if (y < g[0]) g[0] = y; if (y > g[1]) g[1] = y; } } }
      const B = [...G].map(([k, g]) => H[k] - g[0]).sort((p, r) => p - r), y = B.length ? B[Math.floor((B.length - 1) * (1 - gomulu))] : oku(x, z) - s[1] * 0.3;
      for (const [k, g] of G) H[k] = Math.max(H[k], g[1] + y);
      for (let t = 0; t < n; t += 3) { let alt = 0; for (let k = t; k < t + 3; k++) if (X[k * 3 + 1] + y < Math.max(-0.4, taban(X[k * 3], X[k * 3 + 2])) - 0.02) alt++; if (alt === 3) continue; for (let k = t; k < t + 3; k++) { v.fromArray(b.N, k * 3).applyMatrix3(nm).normalize(); P.push(X[k * 3], X[k * 3 + 1] + y, X[k * 3 + 2]); N.push(v.x, v.y, v.z); T.push(b.T[k] * tonu); } }
      return y;
    },
    ucgen(a, b, c, ton) { v.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]).cross(new THREE.Vector3(c[0] - a[0], c[1] - a[1], c[2] - a[2])).normalize(); for (const p of [a, b, c]) { P.push(...p); N.push(v.x, v.y, v.z); T.push(ton); } },
    dolgu(nx, nz, ton) { // bloklar arasından koyu görünen ufak kırık; kenarı toprağın altında biter
      const Q = rastgele(nx * 131 + nz), J = Array.from({ length: (nx + 1) * (nz + 1) }, (_, k) => { const i = k % (nx + 1), j = Math.floor(k / (nx + 1)), ic = i && j && i < nx && j < nz ? 1 : 0, x = x0 + (x1 - x0) * (i + ic * (Q() - 0.5) * 0.8) / nx, z = z0 + (z1 - z0) * (j + ic * (Q() - 0.5) * 0.8) / nz; return [x, taban(x, z) - (ic ? 0.18 * Q() : 0.6), z]; }), K2 = (i, j) => J[j * (nx + 1) + i];
      for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const a = K2(i, j), b = K2(i + 1, j), c = K2(i, j + 1), d = K2(i + 1, j + 1); for (const t of [[a, c, b], [b, c, d]]) if (t.some((p) => p[1] > -0.35)) this.ucgen(...t, ton); }
    },
    bitir() { // taş aralarının koyuluğu: yığının üst yüzüne göre derinlik
      for (let i = 0; i < T.length; i++) { const x = P[i * 3], y = P[i * 3 + 1], z = P[i * 3 + 2]; let ort = 0; for (const [a, b] of [[0, 0], [0.45, 0], [-0.45, 0], [0, 0.45], [0, -0.45]]) ort += Math.max(oku(x + a, z + b), y); T[i] *= 1 - 0.55 * smo(0.12, 1.1, ort / 5 - y); }
      return { P, N, T }; },
    ag() { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('aTon', new THREE.Float32BufferAttribute(T, 1)); return g; } };
  return K;
}
const tasHavuzu = (s, n, kirik, bol = 0, egri = 0.6) => Array.from({ length: n }, (_, i) => { const R = rastgele(s + i * 97), y = blokYuzleri(R, [0.78 + 0.32 * R(), 0.5 + 0.35 * R(), 0.62 + 0.3 * R()], kirik, egri), o = boyla(kabart(y, 0, 0, i)), b = kabart(y, bol, 0.05, s + i, 0.2); b.P = b.P.map((v) => v * o); return b; });
const serp = (R, n, yer, boyu, kural) => { const L = []; for (let i = 0; i < n; i++) for (let d = 0; d < 24; d++) { const [x, z] = yer(i, n), r = boyu(x, z, i, n); if (L.every((q) => Math.hypot(q[0] - x, q[1] - z) > (q[2] + r) * kural)) { L.push([x, z, r]); break; } } return L; }; // üst üste binmeyen rastgele noktalar
function molozGeometrisi(mobil) { // 2,4 m yarıçaplı döküntü: köşeleri kırık taşlar, diplerinde ufak parçalar ve çakıl; yarısı toprakta
  const R = rastgele(1551), H = tasHavuzu(1077, 5, mobil ? 4 : 5), U = tasHavuzu(1190, 5, mobil ? 1 : 2), k = kume(() => 0, [-3.2, 3.2, -3.2, 3.2], 0.08), nI = 7, nU = 11, nC = mobil ? 24 : 30, yer = [];
  for (let i = 0; i < nI + nU + nC; i++) {
    const iri = i < nI, r = iri ? 0.2 + 0.32 * R() ** 1.6 : i < nI + nU ? 0.085 + 0.12 * R() : 0.03 + 0.05 * R(); let x, z, d = 0; const es = iri || R() < 0.25 ? null : yer[Math.floor(R() * nI)]; // küçükler irilerin dibine toplanır
    do { const a = R() * TAU, u = es ? es[2] * 1.1 + r + 0.75 * R() ** 2 : R() ** 0.6 * 2.35; x = (es ? es[0] : 0) + Math.cos(a) * u; z = (es ? es[1] : 0) + Math.sin(a) * u; } while (d++ < 14 && yer.some((q) => Math.hypot(q[0] - x, q[1] - z) < (q[2] + r) * 0.8)); yer.push([x, z, r]);
    if (i < nI + nU) k.ekle((iri ? H : U)[i % 5], [r * (0.95 + 0.35 * R()), r * (0.75 + 0.35 * R()), r], x, z, [(R() - 0.5) * 0.8, R() * TAU, (R() - 0.5) * 0.8], 0.84);
    else { const a = R() * TAU, A = [0, 2.1 + 0.5 * R(), 4 + 0.6 * R()].map((b) => [x + Math.cos(a - b) * r * 1.2, -0.02, z + Math.sin(a - b) * r * 1.2]), T = [x + (R() - 0.5) * r, r * (0.7 + 0.5 * R()), z + (R() - 0.5) * r]; for (let e = 0; e < 3; e++) k.ucgen(A[e], A[(e + 1) % 3], T, 0.85 + 0.3 * R()); } // çakıl: üç yüzlü kırık
  }
  return k;
}
// hedef yüzeye dek doldurma: her taş, o ana dek en çok eksik kalan yere konur; tepede tek başına duran ya da asılı taş olmaz
function doldur(k, R, H, hedef, n, yer, boy, olcu, [gomulu, yatik], ton = [0.88, 0.24], on = () => 1) {
  for (let i = 0; i < n; i++) { let en = 0.12, X = null; for (let d = 0; d < 18; d++) { const [x, z] = yer(), h = hedef(x, z); if (h < 0.08) continue; const e = (h - k.oku(x, z)) * (0.8 + 0.4 * R()) * on(z); if (e > en) { en = e; X = [x, z]; } } if (!X) continue;
    const r = boy(...X); k.ekle(H[Math.floor(R() * H.length)], [r * olcu[0] * (0.92 + 0.2 * R()), r * olcu[1] * (0.86 + 0.28 * R()), r * olcu[2] * (0.92 + 0.2 * R())], X[0], X[1], [(R() - 0.5) * yatik, R() * TAU, (R() - 0.5) * yatik], gomulu, ton[0] + ton[1] * R()); }
}
async function yiginGeometrisi(mobil, nefes) { // lav akıntısının kenarı: 12 m boyunda, ~3 m yüksek blok yığını; dik yüzü −z (dışarı), +z akıntının üstüne alçalır
  const R = rastgele(1808), B = tasHavuzu(1311, 6, 3, mobil ? 0 : 50), O = tasHavuzu(1420, 5, mobil ? 2 : 3), U = tasHavuzu(1530, 4, 2);
  const h = (x, z) => 3.1 * smo(-4, -1.5, z) * (1 - 0.95 * smo(-0.8, 4.4, z)) * (0.72 + 0.46 * gurultu(x * 0.42 + 3, 1.7)) * smo(6.8, 3.6, Math.abs(x)), k = kume((x, z) => 0.56 * h(x, z) - 0.07 - 0.7 * smo(1.5, 0.7, h(x, z)), [-7, 7, -5.2, 5]);
  await nefes(); k.dolgu(mobil ? 7 : 12, mobil ? 6 : 10, 0.6); const yer = () => [(R() - 0.5) * 12.6, -3.8 + 7.4 * R() ** 1.25], az = (x, z) => 0.6 + 0.4 * smo(0.2, 1.6, h(x, z));
  doldur(k, R, B, h, mobil ? 11 : 18, yer, (x, z) => (mobil ? 1.32 : 1 + 0.42 * R()) * az(x, z), [1, 0.92, 0.95], [0.78, 0.7], undefined, (z) => (z < -0.8 ? 1.5 : 1)); await nefes(); doldur(k, R, O, h, mobil ? 7 : 14, yer, (x, z) => (0.66 + 0.3 * R()) * az(x, z), [1.05, 0.85, 1], [0.8, 0.9], undefined, (z) => (z < -1.4 ? 1.8 : 1)); // önce dik yüz örtülür
  for (const [x, z, r] of serp(R, mobil ? 5 : 9, () => [(R() - 0.5) * 12.5, -4 + 1.5 * R()], () => 0.42 + 0.4 * R(), 0.95)) k.ekle(O[Math.floor(R() * 5)], [r * 1.1, r * 0.9, r], x, z, [(R() - 0.5) * 0.8, R() * TAU, (R() - 0.5) * 0.8], 0.8, 0.9 + 0.2 * R()); // dik yüzün dibi
  if (!mobil) { doldur(k, R, U, (x, z) => h(x, z) + 0.12, 12, yer, () => 0.3 + 0.22 * R(), [1.1, 0.8, 1], [0.8, 1.2]); for (const [x, z, r] of serp(R, 12, () => [(R() - 0.5) * 13, -3.6 - 1.4 * R()], () => 0.16 + 0.24 * R(), 1)) k.ekle(U[Math.floor(R() * 4)], [r * 1.2, r * 0.85, r], x, z, [(R() - 0.5) * 0.9, R() * TAU, (R() - 0.5) * 0.9], 0.88); } // dibe yuvarlanmışlar
  return k.bitir();
}
async function sirtGeometrisi(mobil, nefes) { // sırt çıkması: 15 m boyunca yerinde duran, aynı yöne çatlamış ana kaya; tepesi dişli, iki yanında dökülmüş bloklar
  const R = rastgele(4949), n = mobil ? 7 : 12, B = Array.from({ length: n }, (_, i) => { const Q = rastgele(2100 + i * 31); return kabart(blokYuzleri(Q, [0.85 + 0.4 * Q(), 1.3 + 0.5 * Q(), 0.9 + 0.35 * Q()], 3, 0.34), mobil ? 0 : 74, 0.055, i, 0.16); }), O = tasHavuzu(2420, 5, mobil ? 2 : 3);
  const orta = (x) => 0.7 * gurultu(x * 0.21, 4.4), h = (x, z) => 3.2 * smo(7.8, 3.2, Math.abs(x)) * smo(2.9, 0.6, Math.abs(z - orta(x))) * (0.72 + 0.5 * gurultu(x * 0.5 + 9, 2.3)), k = kume((x, z) => 0.58 * h(x, z) - 0.07 - 0.7 * smo(1.4, 0.6, h(x, z)), [-9, 9, -4.6, 4.6]);
  await nefes(); k.dolgu(mobil ? 7 : 11, mobil ? 5 : 8, 0.6); const eg = 0.2 + 0.1 * R(); // ortak yatım: çatlaklar koşut
  for (let i = 0; i < n; i++) { const x = -6.4 + 12.8 * (i + 0.5 + (R() - 0.5) * 0.4) / n, u = smo(8.4, 3, Math.abs(x)), s = (0.62 + 0.5 * u) * (0.88 + 0.26 * R()) * (mobil ? 1.15 : 1); k.ekle(B[i], [s, s * (0.6 + 0.52 * R()), s], x, orta(x) + (i % 2 ? 0.66 : -0.66) * u + (R() - 0.5) * 0.3, [eg + (R() - 0.5) * 0.16, 0.25 + (R() - 0.5) * 0.34, (R() - 0.5) * 0.2], 0.82, 0.92 + 0.16 * R()); }
  await nefes(); doldur(k, R, O, (x, z) => h(x, z) * 0.9, mobil ? 4 : 12, () => [(R() - 0.5) * 14, (R() - 0.5) * 5.6], () => 0.55 + 0.35 * R(), [1.05, 0.85, 1], [0.8, 0.8]);
  for (const [x, z, r] of serp(R, mobil ? 5 : 18, () => [(R() - 0.5) * 16, (R() < 0.5 ? -1 : 1) * (1.9 + 2.3 * R() ** 1.4)], (x, z) => (0.24 + 0.5 * R() ** 1.7) * smo(5.6, 2, Math.abs(z)) + 0.12, 0.9)) k.ekle(O[Math.floor(R() * 5)], [r * 1.12, r * (0.78 + 0.3 * R()), r], x, z, [(R() - 0.5) * 0.9, R() * TAU, (R() - 0.5) * 0.9], 0.82, 0.85 + 0.25 * R());
  return k.bitir();
}
function koniGeometrisi() { // döküntü konisi: −z tepesi (yukarı yamaç), +z yelpazenin ucu; ufaklar yukarıda kalır, iriler dibe yuvarlanır
  const R = rastgele(6363), B = tasHavuzu(3311, 6, 3, 50), O = tasHavuzu(3420, 6, 2), gen = (z) => 0.9 + 4.6 * smo(-8, 6.5, z), ic = (x, z) => smo(1.06, 0.7, Math.abs(x) / gen(z)) * smo(-8, -6, z) * smo(8.2, 5.6, z), h = (x, z) => 0.62 * ic(x, z) * (0.8 + 0.5 * gurultu(x * 0.5, z * 0.5)), k = kume(() => -0.06, [-6.6, 6.6, -9, 9]); // dolgusuz: taş taşa ve toprağa oturur
  const yer = (us) => () => { const z = -7.6 + 15.6 * R() ** us; return [(R() + R() - 1) * gen(z) * 1.1, z]; };
  for (const [x, z, r] of serp(R, 12, yer(0.42), (x, z) => 0.5 + 0.55 * smo(-2, 7, z) * R(), 0.8)) k.ekle(B[Math.floor(R() * 6)], [r * 1.1, r * (0.8 + 0.3 * R()), r], x, z, [(R() - 0.5) * 0.8, R() * TAU, (R() - 0.5) * 0.8], 0.8, 0.9 + 0.2 * R());
  doldur(k, R, O, h, 42, yer(0.8), (x, z) => 0.26 + 0.14 * smo(-7, 6, z) + 0.3 * R() ** 2, [1.1, 0.85, 1], [0.8, 1], [0.88, 0.22]);
  for (const [x, z, r] of serp(R, 12, yer(0.6), () => 0.15 + 0.16 * R(), 0.9)) k.ekle(O[Math.floor(R() * 6)], [r * 1.1, r * 0.85, r], x, z, [(R() - 0.5) * 1, R() * TAU, (R() - 0.5) * 1], 0.84, 0.88 + 0.22 * R());
  return k.bitir();
}

// ---------- malzeme ----------
// kodla doku (döşenir): RG ufak gaz boşluğu ve pürüz normali, B boşluk koyuluğu, A liken lekesi (yüksek değer önce boyanır)
function yuzeyVerisi(B = 256) {
  const R = rastgele(8181), O = B / 256, h = new Float32Array(B * B), l = new Float32Array(B * B), d = new Uint8Array(B * B * 4), leke = (n, rf, f) => { for (let k = 0; k < n; k++) { const x = R() * B, y = R() * B, r = rf(), a = R() * TAU, u = 1 + R() * 0.8, c = Math.cos(a), s = Math.sin(a), g = Math.ceil(r * 1.7), q = R(); for (let j = -g; j <= g; j++) for (let i = -g; i <= g; i++) { const X = i * c + j * s, Y = (-i * s + j * c) * u, o = Math.hypot(X, Y) / r; if (o < 1.6) f(((Math.round(y) + j + B) % B) * B + ((Math.round(x) + i + B) % B), o, r, q, i, j); } } };
  leke(330, () => (1.1 + 3.4 * R() ** 3.4) * O, (k, o, r) => { if (o < 1) h[k] = Math.max(h[k], (1 - o * o) * Math.min(1, r / 3.4 / O) * 0.8); }); // andezitte gaz boşluğu bazalttan seyrek ve ufak
  leke(150, () => (4 + 15 * R() ** 2) * O, (k, o, r, q, i, j) => { const w = o + 0.3 * gurultu(i * 0.33 / O + q * 90, j * 0.33 / O) + 0.18 * gurultu(i * 0.8 / O, j * 0.8 / O + q * 50); if (w < 1) l[k] = Math.max(l[k], (0.35 + 0.65 * q) * (1 - 0.25 * w)); });
  for (let j = 0; j < B; j++) for (let i = 0; i < B; i++) { const k = j * B + i, p = gurultu(i * 0.23 / O, j * 0.23 / O) * 0.09, gx = h[j * B + ((i + 1) % B)] - h[j * B + ((i + B - 1) % B)], gy = h[((j + 1) % B) * B + i] - h[((j + B - 1) % B) * B + i]; d[k * 4] = 128 + Math.max(-1, Math.min(1, gx * 1.5 + p)) * 127; d[k * 4 + 1] = 128 + Math.max(-1, Math.min(1, gy * 1.5 - p)) * 127; d[k * 4 + 2] = h[k] * 255; d[k * 4 + 3] = l[k] * 255; }
  return d;
}
const SECIM = 'float kB = floor(aKoz.w); vec3 kPk = kB < 0.5 ? position : kB < 1.5 ? aKp2.xyz : aKp3.xyz;'; // örneğin biçimi
// aKoz: x, y toprak eğimi · z tam kısım: (merkezin topraktan yüksekliği + 2) × 100, kesir: 0–0,79 liken, 0,8–0,98 üstünde kalan kar · w tam kısım: biçim, kesir: rastgele
// mevsim karı (dağın yukarısında duran kar) köşe gölgelendiricisinde, kaya başına bir kez: kayanın bastığı toprağın eğimi ve sırt payıyla, yani yakın arazinin karıyla aynı yerde başlar. Yazın bedava (mkVar kapalı)
const KUTU = AGRIDAGI_KUTU, MEVSIM = `${mevsimKarGLSL}
      uniform sampler2D tKsirt; uniform float uKsirt;
      float kMevsim(vec2 e) { vec3 m = (modelMatrix * vec4(instanceMatrix[3].xyz, 1.0)).xyz; if (!mkVar(m.y)) return 0.0;
        return mevsimKar(m, normalize(vec3(-e.x, 1.0, -e.y)), uKsirt > 0.5 ? texture2D(tKsirt, ((m.xz - vec2(${KUTU.x0.toFixed(1)}, ${KUTU.z0.toFixed(1)})) / vec2(${KUTU.dx.toFixed(5)}, ${KUTU.dz.toFixed(5)}) + 0.5) / vec2(${KUTU.nx.toFixed(1)}, ${KUTU.nz.toFixed(1)})).a : 0.5); }`;
function kayaMalzemesi({ mobil, bicimli, U }) {
  const m = dokuEkle(new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.93, metalness: 0 }), [[7, 0.07]], { havaTur: 'genel', karFoto: true }), eski = m.onBeforeCompile, anahtar = m.customProgramCacheKey;
  m.onBeforeCompile = (s, r) => {
    eski.call(m, s, r); Object.assign(s.uniforms, U);
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>
      attribute float aTon; attribute vec4 aKoz; varying vec3 vKy; flat varying vec4 vKoz; varying float vKton; flat varying float vKb; flat varying float vKmk;${MEVSIM}${bicimli ? 'attribute vec4 aKp2; attribute vec4 aKp3; attribute vec3 aKn2; attribute vec3 aKn3;' : ''}`)
      .replace('#include <beginnormal_vertex>', `#include <beginnormal_vertex>\n${bicimli ? SECIM + ' objectNormal = kB < 0.5 ? normal : kB < 1.5 ? aKn2 : aKn3;' : ''}`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>\n${bicimli ? 'transformed = kPk; vKton = kB < 0.5 ? aTon : kB < 1.5 ? aKp2.w : aKp3.w;' : 'vKton = aTon;'} vKoz = aKoz; vKmk = kMevsim(aKoz.xy);`)
      // örneğin dönüşü normale girsin (kar ve liken gerçekten yukarı bakan yüze)
      .replace('vDkN = normalize(mat3(modelMatrix) * objectNormal);', `mat3 kIm = mat3(instanceMatrix); vKy = kIm * transformed; vKb = ${bicimli ? 'clamp(length(kIm[0]) * 0.2, 0.03, 0.3)' : '0.045'}; vDkN = normalize(kIm * (objectNormal / vec3(dot(kIm[0], kIm[0]), dot(kIm[1], kIm[1]), dot(kIm[2], kIm[2]))));`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      varying vec3 vKy; flat varying vec4 vKoz; varying float vKton; flat varying float vKb; flat varying float vKmk; uniform sampler2D tKayaR, tKabar; uniform float uKayaVar;${mobil ? '' : ' uniform sampler2D tKayaN;'}
      ivec3 kMa, kMe; vec2 kAg; vec3 kDx, kDy; // iki eksenli izdüşüm: en baskın iki yüzey yönü (üçüncü örnek alınmaz)
      void kSec(vec3 n, vec3 p) { n = abs(n); kDx = dFdx(p); kDy = dFdy(p);
        kMa = (n.x > n.y && n.x > n.z) ? ivec3(0, 1, 2) : (n.y > n.z) ? ivec3(1, 2, 0) : ivec3(2, 0, 1);
        ivec3 mi = (n.x < n.y && n.x < n.z) ? ivec3(0, 1, 2) : (n.y < n.z) ? ivec3(1, 2, 0) : ivec3(2, 0, 1); kMe = ivec3(3) - mi - kMa;
        kAg = clamp((vec2(n[kMa.x], n[kMe.x]) - 0.5773) / 0.4227, 0.0, 1.0) + vec2(2e-3, 1e-3); kAg /= kAg.x + kAg.y; }
      vec4 kOku(sampler2D t, vec3 p, float o) { return textureGrad(t, vec2(p[kMa.y], p[kMa.z]) * o, vec2(kDx[kMa.y], kDx[kMa.z]) * o, vec2(kDy[kMa.y], kDy[kMa.z]) * o) * kAg.x + textureGrad(t, vec2(p[kMe.y], p[kMe.z]) * o, vec2(kDx[kMe.y], kDx[kMe.z]) * o, vec2(kDy[kMe.y], kDy[kMe.z]) * o) * kAg.y; }
      vec3 kEgik(sampler2D t, vec3 p, float o) { vec3 e = vec3(0.0); vec2 a = textureGrad(t, vec2(p[kMa.y], p[kMa.z]) * o, vec2(kDx[kMa.y], kDx[kMa.z]) * o, vec2(kDy[kMa.y], kDy[kMa.z]) * o).xy * 2.0 - 1.0, b = textureGrad(t, vec2(p[kMe.y], p[kMe.z]) * o, vec2(kDx[kMe.y], kDx[kMe.z]) * o, vec2(kDy[kMe.y], kDy[kMe.z]) * o).xy * 2.0 - 1.0;
        e[kMa.y] += a.x * kAg.x; e[kMa.z] += a.y * kAg.x; e[kMe.y] += b.x * kAg.y; e[kMe.z] += b.y * kAg.y; return e; }`)
      .replace('// Dinamik hava:', `vec3 kN = normalize(vDkN), kP = vKy + vec3(7.3, 3.1, 5.7) * fract(vKoz.w) * 9.0; kSec(kN, kP);
        float kZ = fract(vKoz.z), kYer = floor(vKoz.z) / 100.0 - 2.0, kLik = kZ < 0.795 ? kZ / 0.79 : 0.0, kKarE = max(0.0, (kZ - 0.8) / 0.18), kH = vKy.y + kYer - dot(vKoz.xy, vKy.xz); // toprağa yükseklik
        vec4 kKab = kOku(tKabar, kP, 0.85); float kG1 = dkN(kP.xz * 1.7 + kP.y * 1.3), kG2 = dkN(kP.xz * 5.1 - kP.y * 4.3);
        if (vKmk > 0.02) kKarE = max(kKarE, smoothstep(0.40, 0.60, vKmk + ((kG1 - 0.5) * 0.9 + (kG2 - 0.5) * 0.5 + (kKab.a - 0.5) * 0.3) * 3.4 * vKmk * (1.0 - vKmk))); // kar sınırında yarı saydam örtü değil, kenarı belli yama
        vec3 kF = mix(vec3(1.0), kOku(tKayaR, kP, 0.42).rgb / vec3(0.0435, 0.0345, 0.0257), uKayaVar); kF = mix(vec3(dot(kF, vec3(0.3, 0.59, 0.11))), kF, 0.25);
        diffuseColor.rgb *= clamp(kF * kF * 0.45 + kF * 0.55, 0.3, 1.75) * (0.84 + 0.32 * kG1) * vKton * (1.0 - ${mobil ? '0.35' : '0.55'} * kKab.b);
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.180, 0.150, 0.118), 0.22 * smoothstep(0.45, 0.95, kN.y) * (0.5 + 0.8 * kG2) * smoothstep(0.4, 0.8, vKton)); // üst yüzde toz
        kLik *= (0.25 + 0.75 * smoothstep(0.22, 0.58, dkN(kP.xz * 0.83 + kP.y * 0.71 + 11.0))) * smoothstep(0.45, 0.8, vKton) * 1.25; // liken öbek öbek
        float kLm = smoothstep(0.0, 0.10, kKab.a * (0.65 + 0.7 * kG2) - (1.0 - kLik * (0.62 + 0.38 * smoothstep(-0.3, 0.6, kN.y)) * (0.7 + 0.6 * kG1)));
        vec3 kLr = mix(vec3(0.215, 0.228, 0.185), vec3(0.285, 0.255, 0.092), smoothstep(0.62, 0.8, dkN(kP.zx * 1.3 + kP.y))); kLr = mix(kLr, vec3(0.33, 0.33, 0.30), smoothstep(0.6, 0.8, dkN(kP.xz * 3.1 + 5.0 - kP.y)));
        diffuseColor.rgb = mix(diffuseColor.rgb, kLr * (0.7 + 0.6 * kG2), kLm * 0.72);
        diffuseColor.rgb = mix(diffuseColor.rgb, mix(vec3(0.080, 0.068, 0.056), vec3(0.150, 0.122, 0.090), smoothstep(0.3, 0.6, kLik)), 0.7 * smoothstep(0.75, 0.0, kH / vKb - 0.7 * kG2)); // dipte toprak
        diffuseColor.rgb *= mix(0.55, 1.0, smoothstep(-0.2, 1.8, kH / vKb));
        float kKar = kN.y + (kG2 - 0.5) * 0.28 - kKab.b * 0.25 + (kF.r - 1.0) * 0.12 + (vKton - 1.0) * 0.6 + 0.95 * smoothstep(0.62, 0.30, kH / vKb * 1.5 - 0.9 * kG1 - 0.6 * (kG2 - 0.5) - 0.7 * (kKab.a - 0.5)); // dipte savrulmuş kar: alçak, kenarı girintili
        // Dinamik hava:`)
      .replace('if (uHavaKar > 0.005) {', 'if (max(uHavaKar, kKarE) > 0.005) {').replace('uHavaKar + (kN2 - 0.5) * 0.32', 'max(uHavaKar, kKarE) + (kN2 - 0.5) * 0.32') // yağan kar 0 iken de: buzulun kıyısındaki kayada kalan kar ve mevsim karı
      .replace('vDkN.y + (kN2 - 0.5) * 0.22', 'kKar + (kN2 - 0.5) * 0.12')
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        { vec3 kE = kEgik(tKabar, kP, 0.85) * ${mobil ? '0.4' : '0.85'}${mobil ? '' : ' + kEgik(tKayaN, kP, 0.42) * 1.15 * uKayaVar'}; kE -= kN * dot(kE, kN); normal = normalize((viewMatrix * vec4(kN + kE * (1.0 - 0.85 * dkKarM), 0.0)).xyz); }`);
  };
  m.customProgramCacheKey = () => anahtar() + 'agridagi-kaya-4' + (mobil ? 'm' : '') + (bicimli ? 'b' : ''); return m;
}

// temas gölgesi: kayanın dibinde toprağa yatık koyu leke (kaya havada durmuyor hissi; telefonda gölge haritası yok)
function lekeMalzemesi(mobil, U) {
  const m = new THREE.MeshBasicMaterial({ color: '#0b0a09', transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 });
  m.onBeforeCompile = (s) => { Object.assign(s.uniforms, { uKk: HAVA_U.kar, uMevsimKar: U.uMevsimKar, tKsirt: U.tKsirt, uKsirt: U.uKsirt }); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 aKoz; varying vec3 vKl; flat varying float vKe;' + MEVSIM).replace('#include <begin_vertex>', '#include <begin_vertex>\nvKl = vec3(position.xz, fract(aKoz.w) * 40.0); vKe = max(kMevsim(aKoz.xy), (fract(aKoz.z) - 0.8) / 0.18);');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vKl; flat varying float vKe; uniform float uKk;').replace('#include <color_fragment>', `#include <color_fragment>\nfloat kq = length(vKl.xy), ka = atan(vKl.y, vKl.x), kk = max(uKk, vKe); kq *= 1.0 + 0.09 * sin(ka * 3.0 + vKl.z) + 0.06 * sin(ka * 7.0 - vKl.z * 1.7); kq = 1.0 - smoothstep(0.38, 0.94, kq); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.10, 0.14, 0.22), kk); diffuseColor.a = kq * kq * mix(${mobil ? '0.55' : '0.44'}, 0.3, kk);`); };
  m.customProgramCacheKey = () => 'agridagi-kaya-leke-2' + (mobil ? 'm' : ''); return m;
}

// ---------- kabartma ----------
// 45 m'lik yükseltinin ~400 m'lik çevre ortalamasından farkı (m): akıntının üstü artı, oluk eksi, kenarı dik geçiş
function kabartmaKur(h, b) {
  const { nx, nz } = b, ort = (K, r) => { const S = new Float64Array((nx + 1) * (nz + 1)), o = new Float32Array(nx * nz); for (let j = 0; j < nz; j++) { let t = 0; for (let i = 0; i < nx; i++) { t += K[j * nx + i]; S[(j + 1) * (nx + 1) + i + 1] = S[j * (nx + 1) + i + 1] + t; } } for (let j = 0; j < nz; j++) { const a = Math.max(0, j - r), c = Math.min(nz, j + r + 1); for (let i = 0; i < nx; i++) { const e = Math.max(0, i - r), f = Math.min(nx, i + r + 1); o[j * nx + i] = (S[c * (nx + 1) + f] - S[a * (nx + 1) + f] - S[c * (nx + 1) + e] + S[a * (nx + 1) + e]) / ((c - a) * (f - e)); } } return o; };
  const o = ort(ort(h, 4), 4); for (let k = 0; k < o.length; k++) o[k] = h[k] - o[k]; return o;
}

// ---------- kuruluş ----------
export async function kur(T) {
  const { zemin, mobil, ctx = {} } = T, B = AGRIDAGI_KUTU, grup = new THREE.Group(); grup.name = 'agridagi_kaya'; if (!T.h) return { grup };
  const nefes = () => new Promise((r) => setTimeout(r, 0));
  // düzey: adım = hücre (m), R = üretim yarıçapı (m). dev: ev iriliğinde tek kayalar
  const DUZEY = { dev: { adim: 58, R: mobil ? 300 : 540 }, iri: { adim: 16, R: mobil ? 130 : 220 }, orta: { adim: 6, R: mobil ? 32 : 70 }, moloz: { adim: mobil ? 6 : 4.4, R: mobil ? 22 : 42 }, yigin: { adim: 13, R: mobil ? 180 : 330 }, sirt: { adim: 46, R: mobil ? 220 : 430 }, ...(mobil ? {} : { koni: { adim: 24, R: 260 } }) };
  // kümeler tek çizimde: biçim 0 yığın, 1 sırt, 2 döküntü konisi (telefonda çakıl döküntüsü). havuzlar: en çok örnek, görünmeye başladığı yarıçap/uzaklık oranı
  const G = { blok: await blokGeometrisi(mobil ? 48 : 320, nefes) }, yalin = await blokGeometrisi(0, nefes), KOSE = yalin.userData.kose; if (!mobil) G.uzak = yalin; else yalin.dispose();
  const kumeler = []; for (const f of [yiginGeometrisi, sirtGeometrisi, mobil ? (m) => { const k = molozGeometrisi(m); return { P: k.P, N: k.N, T: k.T }; } : koniGeometrisi]) { await nefes(); kumeler.push(await f(mobil, nefes)); } await nefes(); G.yigin = bicimBirlestir(kumeler);
  if (!mobil) { await nefes(); G.moloz = molozGeometrisi(false).ag(); }
  const HAVUZ = mobil ? { blok: [186, 0.0165], yigin: [19, 0.021], leke: [120, 0.03] } : { blok: [44, 0.056], uzak: [1000, 0.0098], moloz: [44, 0.07], yigin: [15, 0.0155], leke: [280, 0.018] };
  G.leke = new THREE.PlaneGeometry(2, 2).rotateX(-Math.PI / 2);
  await nefes(); const kb = mobil ? 128 : 256, kab = new THREE.DataTexture(yuzeyVerisi(kb), kb, kb, THREE.RGBAFormat); await nefes(); kab.wrapS = kab.wrapT = THREE.RepeatWrapping; kab.generateMipmaps = true; kab.minFilter = THREE.LinearMipmapLinearFilter; kab.magFilter = THREE.LinearFilter; kab.anisotropy = mobil ? 1 : 4; kab.needsUpdate = true;
  const U = { tKabar: { value: kab }, tKayaR: { value: kab }, tKayaN: { value: kab }, uKayaVar: { value: 0 }, uMevsimKar: MEVSIM_KAR, tKsirt: { value: kab }, uKsirt: { value: 0 } };
  if (T.parca?.arazi) try { const { AGRI_U } = await import('./agridagi-arazi.js'); if (AGRI_U?.tAgK?.value) { U.tKsirt = AGRI_U.tAgK; U.uKsirt.value = 1; } } catch { /* sırt payı bilinmez: 0,5 sayılır */ } // yakın arazinin sırt/vadi dokusu: kar kayada ve toprakta aynı yerde
  if (typeof document !== 'undefined') Promise.all([doku('kaya_renk'), mobil ? null : doku('kaya_normal', { renk: false })]).then(([r, n]) => { if (!r || (!n && !mobil)) return; U.tKayaR.value = r; if (n) U.tKayaN.value = n; U.uKayaVar.value = 1; }).catch(() => {}); // dokular ortak önbellekte: bırakılmaz
  const mB = kayaMalzemesi({ mobil, bicimli: true, U }), mK = mobil ? null : kayaMalzemesi({ mobil, bicimli: false, U }), mL = lekeMalzemesi(mobil, U);
  const golge = mobil ? null : new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking }); // biçim seçimi gölgede de yapılmalı
  if (golge) { golge.onBeforeCompile = (s) => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 aKoz; attribute vec4 aKp2; attribute vec4 aKp3;').replace('#include <begin_vertex>', `#include <begin_vertex>\n${SECIM} transformed = kPk;`); }; golge.customProgramCacheKey = () => 'agridagi-kaya-golge-1'; }
  const AG = {}; for (const ad of Object.keys(HAVUZ)) {
    const [n] = HAVUZ[ad], g = G[ad], l = ad === 'leke', b = !l && ad !== 'moloz', a = new THREE.InstancedMesh(g, l ? mL : b ? mB : mK, n), oz = new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4); g.setAttribute('aKoz', oz); a.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(n * 3), 3);
    for (const q of [a.instanceMatrix, a.instanceColor, oz]) q.setUsage(THREE.DynamicDrawUsage); Object.assign(a, { count: 0, visible: false, frustumCulled: false, castShadow: !mobil && !l, receiveShadow: !l, renderOrder: l ? 1 : 0, name: 'agridagi_kaya_' + ad }); if (b && golge) a.customDepthMaterial = golge; AG[ad] = { a, oz, n, k0: HAVUZ[ad][1], kT: HAVUZ[ad][1], aday: [] }; grup.add(a);
  }
  await nefes(); const F = kabartmaKur(T.h, B), fark = (x, z) => { const u = Math.min(B.nx - 1.001, Math.max(0, (x - B.x0) / B.dx)), v = Math.min(B.nz - 1.001, Math.max(0, (z - B.z0) / B.dz)), i = Math.floor(u), j = Math.floor(v), s = u - i, t = v - j, k = j * B.nx + i; return (F[k] * (1 - s) + F[k + 1] * s) * (1 - t) + (F[k + B.nx] * (1 - s) + F[k + B.nx + 1] * s) * t; };

  // ---------- boş kalacak yerler ----------
  // kamplar, çiftlik (at parkuru içinde), zirve, şantiye: korunan(). Yollar ve patika: T.yolUzak. Ek hatlar: kampları birleştiren düz çizgi (katır ikmali), dag-yerleri.js'in taş babaları, kayak ve slalom inişi
  const araziTas = T.parca?.arazi?.tas, araziKar = T.parca?.arazi?.kar, kar = araziKar ? (x, z) => Math.max(araziKar(x, z), T.buz(x, z)) : T.buz; // yazın da karlı yer: buzul + 3.900 m üstündeki kayak yamacı
  const nokta = Object.fromEntries(KORU.map((k) => [k.ad, k])), bos = [], hat = (n, gen) => ({ n: n.map((p) => (Array.isArray(p) ? p : [p.x, p.z])), gen });
  const inis = (p) => { const L = [[p.x, p.z]]; let { x, z } = p; for (let i = 0; i < 70; i++) { const gx = zemin.y(x + 6, z) - zemin.y(x - 6, z), gz = zemin.y(x, z + 6) - zemin.y(x, z - 6), l = Math.hypot(gx, gz) || 1; x -= (gx / l) * 30; z -= (gz / l) * 30; L.push([x, z]); if (zemin.y(x, z) < 3860) break; } return L; }; // gorevler.js slalomuyla aynı adım: en dik iniş
  const rota = ['eli', 'kamp1', 'kamp2', 'zirve'].map((a) => nokta[a]), babalar = []; for (let s = 0; s < 3; s++) { const a = rota[s], b = rota[s + 1], L = Math.hypot(b.x - a.x, b.z - a.z), n = Math.max(6, Math.floor(L / 82)), dx = (b.x - a.x) / L, dz = (b.z - a.z) / L; for (let k = 1; k < n; k++) { const t = k / n, kv = Math.sin(t * Math.PI * 3 + s) * 18; babalar.push([a.x + (b.x - a.x) * t - dz * kv, a.z + (b.z - a.z) * t + dx * kv]); } }
  const hatUzak = yolUzaklikKur([hat(['eli', 'kamp1', 'kamp2', 'kayak', 'zirveYakin', 'zirve'].map((a) => nokta[a]), 5), hat([rota[0], ...babalar, rota[3]], 2.4), hat(inis(nokta.kayak), 44), hat(inis(nokta.zirveYakin), 30), hat(inis(nokta.zirve), 24), ...(T.parca?.buzul?.yariklar ?? []).filter((q) => q.n?.length > 1).map((q) => hat(q.n, 3 + 2 * (q.w || 1)))]); // son sırada buz yarıkları: ana kaya yarığın üstüne oturmasın
  const uygun = (x, z, pay, buzda = false) => {
    if (!kutuda(B, x, z, pay + 3) || (!buzda && kar(x, z) > 0.5) || korunan(x, z, pay) || T.yolUzak(x, z) < YOL_PAY + pay || hatUzak(x, z) < pay || zemin.yolUstunde?.(x, z)) return false;
    for (const [a, b, r] of bos) if (Math.hypot(a - x, b - z) < r + pay) return false; return true;
  };
  { const k = ctx.kip?.konum?.(); if (k && Number.isFinite(k.x) && kutuda(B, k.x, k.z)) bos.push([k.x, k.z, 6]); } // kuruluşta oyuncu bölgenin içindeyse (kayıttan açılış) üstüne kaya gelmesin
  const korumaUzak = (x, z) => { let e = 200; for (const k of KORU) e = Math.min(e, Math.hypot(x - k.x, z - k.z) - k.r); return Math.min(e, Math.hypot(Math.max(KAZI.x0 - x, 0, x - KAZI.x1), Math.max(KAZI.z0 - z, 0, z - KAZI.z1)) - 30); };

  // ---------- yoğunluk ----------
  // l: taş payı 0..1 · y yükseklik · f kabartma farkı (m) · k akıntı kenarı 0..1 · b buz 0..1 · kz kızıl oksit 0..1 · ac uydu renginin açıklığı (1 = orta)
  const KUSAK = [[1500, 0.03], [2150, 0.07], [2600, 0.2], [3050, 0.38], [3300, 0.62], [3600, 0.8], [4100, 0.86], [4500, 0.7], [5200, 0.45]], kusak = (y) => { for (let i = 1; i < KUSAK.length; i++) if (y < KUSAK[i][0]) { const [a, p] = KUSAK[i - 1], [c, q] = KUSAK[i]; return p + (q - p) * Math.max(0, (y - a) / (c - a)); } return KUSAK.at(-1)[1]; };
  const O = { l: 0, y: 0, f: 0, k: 0, b: 0, kz: 0, ac: 1, gx: 0, gz: 0 }, olc = (x, z) => {
    const d = 22, y = zemin.y(x, z), f = fark(x, z), gx = (fark(x + d, z) - fark(x - d, z)) / (2 * d), gz = (fark(x, z + d) - fark(x, z - d)) / (2 * d), k = smo(0.12, 0.34, Math.hypot(gx, gz)), c = T.renk(x, z), b = kar(x, z); let r = 1, kz = 0, ac = 1;
    if (c) { const L = (c[0] + c[1] + c[2]) / 3; kz = smo(1.11, 1.21, c[0] / Math.max(0.05, c[1])); const cip = Math.max(smo(0.8, 0.855, c[2] / Math.max(0.05, c[0])), kz); ac = L / 0.34; r = 0.5 + (0.55 + 0.45 * smo(0.39, 0.29, L)) * cip * 0.95; } // çıplak taşın mavi/kırmızı oranı ottan yüksek (ciktilar/agridagi/renk.txt)
    const l = kusak(y) * (0.6 + 0.4 * smo(2200, 4200, Math.hypot(x - KUCUK.x, z - KUCUK.z))) * (0.5 + 0.42 * smo(-4, 14, f) + 0.5 * k) * r * (T.ortu(x, z) === 60 ? 1.12 : 0.92) * (araziTas ? 0.78 + 0.5 * Math.min(1, araziTas(x, z)) : 1) + 0.16 * k * r * smo(2100, 2700, y);
    Object.assign(O, { y, f, k, b, kz, ac, gx, gz, l: Math.min(1, Math.max(0, l + gurultu(x / 17, z / 17) * 0.1 + gurultu(x / 6.1 + 40, z / 6.1) * 0.05)) * (1 - smo(0.28, 0.5, b)) * (0.35 + 0.65 * smo(0, 26, korumaUzak(x, z) + gurultu(x / 9, z / 9) * 9)) }); return O; };
  const oba = (x, z) => 0.3 + 1.5 * smo(-0.4, 0.42, gurultu(x / 11 + 3, z / 11) * 0.62 + gurultu(x / 29, z / 29 + 8) * 0.5); // bloklar öbek öbek
  const EG = [0, 0, 0]; const yer = (x, z, r) => { // toprak düzlemi: beş noktadan eğim ve yükseklik (çukurda ortalama, sırtta en alçağa yakın)
    const d = Math.max(0.8, r * 0.8), o = zemin.y(x, z), a = zemin.y(x + d, z), b = zemin.y(x - d, z), c = zemin.y(x, z + d), e = zemin.y(x, z - d); EG[0] = (a - b) / (2 * d); EG[1] = (c - e) / (2 * d); EG[2] = Math.min(o, (a + b + c + e) / 4); return EG; };
  const cokus = (x, z, gx, gz, y, rx, rz, ux, uz) => { let e = 0; for (let k = 0; k < 10; k++) { const a = k * TAU / 10, p = Math.cos(a) * rx, q = Math.sin(a) * rz, dx = ux * p - uz * q, dz = uz * p + ux * q; e = Math.max(e, y + gx * dx + gz * dz - zemin.y(x + dx, z + dz)); } return e; }; // kümenin altında toprağın düzlemden en çok ne kadar alçaldığı (m)
  const RENK = ['#615953', '#575049', '#6b625b', '#524b47', '#70675f', '#5c544e', '#655c55'].map((h) => new THREE.Color(h)), KIZIL = ['#66554a', '#5e4c43', '#6b5d4f'].map((h) => new THREE.Color(h));
  const _c = new THREE.Color(), _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _q2 = new THREE.Quaternion(), _e = new THREE.Euler(), _p = new THREE.Vector3(), _s = new THREE.Vector3(), _n = new THREE.Vector3(), _z = new THREE.Vector3(), _x = new THREE.Vector3(), UST = new THREE.Vector3(0, 1, 0);
  // ort: hücrenin ölçüsü (olc sonucu); liken yükseldikçe azalır, buz kıyısında kayanın üstünde kar kalır
  const kaya = (R, tur, x, y, z, r, c, gx, gz, liken, w, m, o) => {
    const u = R(), v = R(), t = R(), kz = v < 0.03 + 0.5 * o.kz + 0.22 * smo(0.2, 0.6, gurultu(x / 190 + 7, z / 190)); _c.copy(kz ? KIZIL[Math.floor(u * KIZIL.length)] : RENK[Math.floor(u ** 1.3 * RENK.length)]).multiplyScalar((0.86 + 0.32 * t) * (1 + 0.6 * (Math.min(1.35, Math.max(0.75, o.ac)) - 1)));
    const lk = Math.min(0.785, 0.79 * liken * (0.82 + 0.45 * smo(2900, 2250, o.y)) * (1 - 0.85 * smo(3150, 3900, o.y))), kr = smo(0.1, 0.5, o.b); return { tur, x, y, z, r, c, m, renk: [_c.r, _c.g, _c.b], oz: [gx, gz, Math.floor((Math.min(3.9, Math.max(-1.9, c)) + 2) * 100) + (kr > 0.05 ? 0.8 + 0.18 * Math.min(1, kr) : lk), w] }; };
  const DIP = KOSE.map((K) => new Float64Array(K.length / 3));
  const tekKaya = (R, x, z, r, liken, dik, o, gomEk = 0) => { // tek blok: yarısı toprakta, eğime göre yatık
    const [gx, gz, y0] = yer(x, z, r); if (Math.hypot(gx, gz) > 1.05) return null;
    /* toprağın altındaki payı (biçimin o duruştaki gerçek dibinden) */ const gom = gomEk + (dik ? 0.34 + 0.28 * R() : 0.4 + 0.3 * R()), w = Math.floor(R() * 3), a = dik ? 0.95 : 0.45; _n.set(-gx * 0.75, 1, -gz * 0.75).normalize(); _q.setFromUnitVectors(UST, _n); _e.set((R() - 0.5) * a + (R() < 0.35 ? Math.PI : 0), R() * TAU, (R() - 0.5) * a, 'YXZ'); _q.multiply(_q2.setFromEuler(_e));
    _s.set(r * (0.88 + 0.26 * R()), r * (0.8 + 0.3 * R()), r * (0.88 + 0.26 * R())); _m.compose(_p.set(0, 0, 0), _q, _s); const K = KOSE[w], e = _m.elements, A = DIP[w], son = A.length - 1; for (let i = 0; i < K.length; i += 3) A[i / 3] = -(gx * (e[0] * K[i] + e[4] * K[i + 1] + e[8] * K[i + 2]) + gz * (e[2] * K[i] + e[6] * K[i + 1] + e[10] * K[i + 2]) - (e[1] * K[i] + e[5] * K[i + 1] + e[9] * K[i + 2])); A.sort(); // eksilisi küçükten büyüğe: en derin köşe başta
    let c = Math.min(-A[0] * (1 - gom), -A[Math.floor(A.length * (dik ? 0.4 : 0.36))] - 0.03 * r); c = Math.max(c, Math.min(-A[son] + (0.42 + 0.2 * w % 0.3) * r, -A[0] * 0.82, -A[Math.floor(A.length * 0.2)] - 0.03 * r)); /* yassı biçim toprakla bir düzeyde kalmasın: en az 0,4 r görünür */ return kaya(R, 'blok', x, y0 + c, z, r, c, gx, gz, liken, w + 0.02 + 0.95 * R(), new Float32Array(_m.elements), o); };
  const yatir = (x, z, gx, gz, zx, zz, s, sy) => { _n.set(-gx, 1, -gz).normalize(); _z.set(zx, 0, zz); _z.addScaledVector(_n, -_z.dot(_n)).normalize(); _x.crossVectors(_n, _z); _m.makeBasis(_x, _n, _z).scale(_s.set(s, sy, s)); return new Float32Array(_m.elements); };
  // küme: düzleme yatırılır; toprak altından kaçıyorsa o kadar gömülür, çok kaçıyorsa konmaz. en: [x yarı boyu, z yarı boyu]
  const kumeKoy = (R, tur, bicim, x, z, s, sy, zx, zz, en, liken, o, egSin, r0) => { const [ex, ez, y] = yer(x, z, 4 * s); if (Math.hypot(ex, ez) > egSin) return null; const cok = cokus(x, z, ex, ez, y, en[0] * s, en[1] * s, zz, -zx); if (cok > 0.55 * sy) return null; const c = -0.06 * sy - cok * 0.8; return kaya(R, tur, x, y + c, z, r0 * s, c, ex, ez, liken, bicim + 0.02 + 0.95 * R(), yatir(x, z, ex, ez, zx, zz, s, sy), o); };
  const LEKE = { yigin: [8.4, 6], sirt: [9.6, 4.6], koni: [6.4, 9], moloz: [1, 1] };
  const lekeYeri = (k) => { const b = k.tur === 'blok', s = b ? k.r : Math.hypot(k.m[0], k.m[1], k.m[2]), a = k.oz[3] * 40, [lx, lz] = b ? [1.5, 1.4] : LEKE[k.tur]; return yatir(k.x, k.z, k.oz[0], k.oz[1], b ? Math.cos(a) : k.m[8], b ? Math.sin(a) : k.m[10], 1, 1).map((v, i) => v * (i < 3 ? lx * s : i > 7 && i < 11 ? lz * s : 1)); };
  const BOS = [], bol = (R, n) => Math.floor(n) + (R() < n % 1 ? 1 : 0), URET = {
    dev(i, j, R) { // ev iriliğinde tek kaya, dibinde kopmuş bloklar
      const A = DUZEY.dev.adim, x = (i + 0.1 + 0.8 * R()) * A, z = (j + 0.1 + 0.8 * R()) * A, o = olc(x, z), r = 2.1 + 3.1 * R() ** 2.6, u = R(); if (o.l < 0.12 || u > 0.12 + 0.62 * o.l || !uygun(x, z, r * 1.2)) return BOS;
      const L = [], lk = 0.3 + 0.4 * R(), k = tekKaya(R, x, z, r, lk, true, o); if (!k) return BOS; L.push(k); for (let t = 3 + Math.floor(R() * 5); t > 0; t--) { const a = R() * TAU, q = r * (0.14 + 0.26 * R() ** 1.5), d = r * (0.92 + 0.6 * R()), X = x + Math.cos(a) * d, Z = z + Math.sin(a) * d; if (uygun(X, Z, q * 1.2)) { const b = tekKaya(R, X, Z, q, lk, true, o); if (b) L.push(b); } } return L;
    },
    iri(i, j, R) {
      const A = DUZEY.iri.adim, L = [], cx = (i + 0.5) * A, cz = (j + 0.5) * A, o = olc(cx, cz), l0 = o.l, ot = l0 < 0.27; let n; if (o.b > 0.5) return BOS;
      if (ot) n = R() < 0.02 + 0.9 * l0 * smo(-0.35, 0.55, gurultu(cx / 63 + 9, cz / 63)) ? 1 + Math.floor(R() * 2.4) : 0; else n = bol(R, l0 * 5 * oba(cx, cz));
      const kx = (i + R()) * A, kz = (j + R()) * A; // otlakta kayalar küme hâlinde
      for (let q = 0; q < n; q++) {
        const x = ot ? kx + (R() - 0.5) * 5 * Math.min(1, q) : (i + R()) * A, z = ot ? kz + (R() - 0.5) * 5 * Math.min(1, q) : (j + R()) * A, r = ot ? (0.5 + 0.9 * R() ** 2) * (q ? 0.6 : 1) : 0.8 + 1.35 * R() ** 2.5, u1 = R(), u2 = R(), u3 = R(), u4 = R(); if (!uygun(x, z, r * 1.2)) continue;
        const liken = ot ? 0.55 + 0.4 * u1 : 0.2 + 0.5 * u1 * u1, k = tekKaya(R, x, z, r, liken, !ot, o); if (!k) continue; L.push(k);
        if (!ot && r > 0.95 && u2 < 0.55) { const r2 = r * (0.5 + 0.32 * u3), a = u4 * TAU, d = (r + r2) * 0.56, x2 = x + Math.cos(a) * d, z2 = z + Math.sin(a) * d; if (uygun(x2, z2, r2 * 1.2)) { const b = tekKaya(R, x2, z2, r2, liken, true, o); if (b) L.push(b); } } // yaslanmış komşu blok
        const kop = Math.floor(R() * (ot ? 2.2 : 3.2)); for (let t = 0; t < kop; t++) { const a = R() * TAU, r3 = r * (0.16 + 0.22 * R()), d = r * (0.95 + 0.55 * R()), x3 = x + Math.cos(a) * d, z3 = z + Math.sin(a) * d; if (uygun(x3, z3, r3 * 1.2)) { const b = tekKaya(R, x3, z3, r3, liken, !ot, o); if (b) L.push(b); } } // kopmuş parçalar
      }
      return L;
    },
    orta(i, j, R) {
      const A = DUZEY.orta.adim, L = [], cx = (i + 0.5) * A, cz = (j + 0.5) * A, o = olc(cx, cz), l0 = o.l, ot = l0 < 0.27; if (o.b > 0.5) return BOS; const n = ot ? (R() < 0.02 + 0.5 * l0 ? 1 : 0) : bol(R, l0 * 10 * oba(cx, cz)), mx = (i + R()) * A, mz = (j + R()) * A; // küme ortası
      for (let q = 0; q < n; q++) { const k1 = q && R() < 0.65, a1 = R() * TAU, d1 = 0.5 + 1.7 * R(), x = k1 ? mx + Math.cos(a1) * d1 : (i + R()) * A, z = k1 ? mz + Math.sin(a1) * d1 : (j + R()) * A, r = ot ? 0.2 + 0.36 * R() ** 2 : 0.13 + 0.66 * R() ** 2.5, u = R(); if (!uygun(x, z, r * 1.2)) continue; const k = tekKaya(R, x, z, r, ot ? 0.5 + 0.4 * u : 0.16 + 0.45 * u * u, !ot, o); if (k) L.push(k); }
      return L;
    },
    moloz(i, j, R) { // çakıl ve kırık serpintisi; dik yamaçta (çarşak) sıklaşır
      const A = DUZEY.moloz.adim, x = (i + 0.15 + 0.7 * R()) * A, z = (j + 0.15 + 0.7 * R()) * A, o = olc(x, z), e = T.egim(x, z); if (o.b > 0.45 || o.l < 0.14 || R() > smo(0.08, 0.6, o.l + 0.25 * smo(0.3, 0.6, e)) * Math.min(1, 0.4 + 0.75 * oba(x, z))) return BOS;
      const s = 0.8 + 0.45 * R(), a = R() * TAU; if (!uygun(x, z, 2.7 * s)) return BOS; const [gx, gz, y] = yer(x, z, 2 * s); if (Math.hypot(gx, gz) > 0.9) return BOS; // zemin düz değilse (kırık) serpinti havada kalır: köşelerden denetle
      for (let k = 0; k < 6; k++) { const px = Math.cos(k * TAU / 6) * 2.3 * s, pz = Math.sin(k * TAU / 6) * 2.3 * s, f = zemin.y(x + px, z + pz) - (y + gx * px + gz * pz); if (Math.abs(f) > 0.09 * s) return BOS; }
      return [kaya(R, 'moloz', x, y, z, 2.4 * s, 0, gx, gz, 0.1 + 0.3 * R(), (mobil ? 2 : 0) + 0.02 + 0.95 * R(), yatir(x, z, gx, gz, Math.cos(a), Math.sin(a), s, s), o)];
    },
    yigin(i, j, R) { // akıntı kenarı: kabartma farkının sıfır çizgisi üstüne, dik yüzü akıntının dışına
      const A = DUZEY.yigin.adim; let x = (i + 0.3 + 0.4 * R()) * A, z = (j + 0.3 + 0.4 * R()) * A; const f = fark(x, z), d = 20; let gx = (fark(x + d, z) - fark(x - d, z)) / (2 * d), gz = (fark(x, z + d) - fark(x, z - d)) / (2 * d); const g = Math.hypot(gx, gz); if (g < 0.13) return BOS;
      const it = (1.5 - f) / g; if (Math.abs(it) > A * 0.6) return BOS; gx /= g; gz /= g; x += gx * it; z += gz * it; const u = R(), s = 0.66 + 0.55 * R(), sy = s * (0.7 + 0.65 * u * u), o = olc(x, z), p = R();
      if (o.b > 0.4 || o.y < 2050 || o.l < 0.18 || p > smo(0.1, 0.45, o.l) * smo(0.1, 0.24, g) * 1.15 || gurultu(x / 48 + 5, z / 48) < -0.32 || !uygun(x, z, 7.6 * s)) return BOS;
      const k = kumeKoy(R, 'yigin', 0, x, z, s, sy, gx, gz, [6.2, 4.4], 0.3 + 0.35 * R(), o, 0.85, 3.4); return k ? [k] : BOS;
    },
    sirt(i, j, R) { // ana kaya çıkması: akıntı ve sırt üstünde, eğim yönüne uzun; buzda yalnız dik ve yüksek sırttan başını çıkarır
      const A = DUZEY.sirt.adim, x = (i + 0.12 + 0.76 * R()) * A, z = (j + 0.12 + 0.76 * R()) * A, u = R(), s = 0.75 + 0.95 * R() ** 2, sa = (R() - 0.5) * 0.9 + (R() < 0.5 ? Math.PI : 0), sy = s * (0.8 + 0.55 * R()), o = olc(x, z), e = T.egim(x, z, 20); if (o.y < 2350 || o.f < 5) return BOS;
      const buzda = o.b > 0.4; if (u > (buzda ? (o.f > 12 && e > 0.55 ? 0.14 : 0) : smo(5, 20, o.f) * smo(0.2, 0.55, o.l) * (0.35 + 0.6 * smo(0.25, 0.7, e))) || !uygun(x, z, 9.4 * s, true)) return BOS;
      const gx = zemin.y(x + 20, z) - zemin.y(x - 20, z), gz = zemin.y(x, z + 20) - zemin.y(x, z - 20), a = Math.atan2(gz, gx) + Math.PI / 2 + sa, k = kumeKoy(R, 'sirt', 1, x, z, s, sy, Math.cos(a), Math.sin(a), [7.4, 3.4], 0.2 + 0.3 * R(), o, 1.15, 2.8); return k ? [k] : BOS;
    },
    koni(i, j, R) { // döküntü konisi: üstünde daha dik yamaç ya da akıntı kenarı olan 23–42° yamaçta, ucu aşağıda
      const A = DUZEY.koni?.adim ?? 24, x = (i + 0.15 + 0.7 * R()) * A, z = (j + 0.15 + 0.7 * R()) * A, u = R(), s = 0.7 + 0.6 * R(), e = T.egim(x, z, 8); if (e < 0.4 || e > 0.95) return BOS; const o = olc(x, z); if (o.b > 0.4 || o.y < 2300 || o.l < 0.2 || o.f > 12) return BOS;
      const gx = zemin.y(x + 8, z) - zemin.y(x - 8, z), gz = zemin.y(x, z + 8) - zemin.y(x, z - 8), g = Math.hypot(gx, gz) || 1, ust = T.egim(x + gx / g * 32, z + gz / g * 32, 8); if (u > 0.12 + 0.5 * o.k + 1.6 * Math.max(0, ust - e) || !uygun(x, z, 9.4 * s)) return BOS;
      const k = kumeKoy(R, 'koni', 2, x, z, s, s * (0.8 + 0.4 * R()), -gx / g, -gz / g, [5, 7.4], 0.08 + 0.2 * R(), o, 1, 2.3); return k ? [k] : BOS;
    },
  };
  const ADLAR = Object.keys(DUZEY), H = {}; ADLAR.forEach((ad, k) => { H[ad] = { ...DUZEY[ad], ad, k, m: new Map(), L: [], i: NaN, j: NaN }; }); // m: hücre → kayalar · L: yalnız dolu hücreler (dizme bunları gezer)
  const anah = (i, j) => (i + 32768) * 65536 + j + 32768, uret = (d, i, j) => { const an = anah(i, j); let L = d.m.get(an); if (L) return L; try { L = URET[d.ad](i, j, rastgele(tohum(i, j, d.k))); } catch (h) { console.warn('ağrı dağı kaya', h); L = BOS; } if (L.length) { L.x = (i + 0.5) * d.adim; L.z = (j + 0.5) * d.adim; L.y = L[0].y; L.sort((a, b) => b.r - a.r); L.rm = L[0].r; d.L.push(L); } else L = BOS; d.m.set(an, L); return L; };
  let kuyruk = [], kBas = 0, kirli = true, sira = 0;
  const kuyrukla = (kx, kz) => { // kamera yeni hücreye geçince eksik hücreler (yakından uzağa) sıraya girer, uzakta kalan silinir. Karede tek düzey işlenir
    for (let q = 0; q < ADLAR.length; q++) {
      const d = H[ADLAR[(sira + q) % ADLAR.length]], i = Math.floor(kx / d.adim), j = Math.floor(kz / d.adim), b = Math.max(1, Math.round(d.R / d.adim / 12)); if (Math.abs(i - d.i) < b && Math.abs(j - d.j) < b) continue; d.i = i; d.j = j; sira = (sira + q + 1) % ADLAR.length;
      const Y = kuyruk.slice(kBas).filter((k) => k[1] !== d), n = Math.ceil(d.R / d.adim), n2 = (d.R / d.adim + 0.7) ** 2; for (let b2 = -n; b2 <= n; b2++) for (let a = -n; a <= n; a++) { const u = a * a + b2 * b2; if (u <= n2 && !d.m.has(anah(i + a, j + b2))) Y.push([Math.sqrt(u) * d.adim, d, i + a, j + b2]); }
      kuyruk = Y.sort((p, r) => p[0] - r[0]); kBas = 0;
      if (d.m.size > 3.5 * (n + 2) ** 2) { for (const k of d.m.keys()) if (Math.hypot(Math.floor(k / 65536) - 32768 - i, (k % 65536) - 32768 - j) > n + 3) d.m.delete(k); d.L = [...d.m.values()].filter((L) => L !== BOS); }
      return true;
    }
    return false;
  };

  // ---------- örnek yazımı ----------
  const BOLME = 96, say = new Int32Array(BOLME), yazilan = [0, 0, 0, -1]; let ox = 0, oy = 0, oz = 0, fx = 0, fy = 0, fz = 0, kos = -1, kam = ctx.kamera ?? null, bekle = 0; const _y = [0, 0, 0, -1];
  if (!kam) for (const q of Object.values(AG)) q.a.onBeforeRender = (_r, _s2, k) => { if (!kam && k.isPerspectiveCamera) kam = k; }; // stüdyo: kamerayı ilk çizimden öğren
  const bakis = () => { if (!kam?.isPerspectiveCamera) { _y[3] = -1; return _y; } const e = kam.matrixWorld.elements, t = Math.tan(kam.fov * Math.PI / 360); _y[0] = -e[8]; _y[1] = -e[9]; _y[2] = -e[10]; _y[3] = Math.cos(Math.min(Math.PI, Math.atan(t * Math.hypot(1, kam.aspect)) + 0.3)); return _y; }; // görüş konisi + 17° pay
  const YAKIN = mobil ? 8 : 12; // bu kadar yakındaki her yönde kalır (arkadan düşen gölge, hızlı dönüş)
  const hucreTara = (L, pay, ke, kYakin, kUzak, kMol) => {
    const X = L.x - ox, W = L.y - oy, Q = L.z - oz, dh = Math.sqrt(X * X + W * W + Q * Q), enR = ke * (dh - pay - 4); if (L.rm < enR || (dh > YAKIN + pay && X * fx + W * fy + Q * fz < dh * kos - pay - L.rm * 1.6)) return; // hücre bütünüyle görünmez
    for (let i = 0; i < L.length; i++) {
      const k = L[i], r = k.r; if (r < enR) break; const dx = k.x - ox, dy = k.y - oy, dz = k.z - oz, d = Math.sqrt(dx * dx + dy * dy + dz * dz), mo = k.tur === 'moloz'; let o = r / (d + 0.01); if (mo && o < kMol) continue; if (mo && mobil) o *= 0.4; /* telefonda çakıl yığınlarla aynı havuzda: sırasını yığına bırakır */ k.o = o;
      const havuz = k.tur === 'blok' ? (mobil || o > kYakin ? AG.blok : AG.uzak) : mo && !mobil ? AG.moloz : AG.yigin; if (o < (havuz === AG.blok ? kUzak : havuz.k0)) continue;
      if (d > (mo ? 5 : YAKIN + r) && dx * fx + dy * fy + dz * fz < d * kos - r * 1.6) continue; havuz.aday.push(k); if (o > AG.leke.k0 && !mo) AG.leke.aday.push(k);
    } };
  const yaz = (q, A, i0, i1, n, e, ayr, leke) => { // b: eşiğe yaklaşan kaya küçülerek kaybolur; toprağa değdiği nokta çevresinde küçülür (k.c payı), dibi yerden kesilmez
    const M = q.a.instanceMatrix.array, C = q.a.instanceColor.array, Z = q.oz.array;
    for (let t = i0; t < i1 && n < q.n; t++) { const k = A[t]; if (k.o < e) continue; const b = ayr ? 1 : Math.min(1, 0.25 + 0.75 * (k.o / e - 1) / 0.3), m = leke ? (k.lm ??= lekeYeri(k)) : k.m, i = n * 16; M[i] = m[0] * b; M[i + 1] = m[1] * b; M[i + 2] = m[2] * b; M[i + 4] = m[4] * b; M[i + 5] = m[5] * b; M[i + 6] = m[6] * b; M[i + 8] = m[8] * b; M[i + 9] = m[9] * b; M[i + 10] = m[10] * b; M[i + 12] = k.x - ox; M[i + 13] = (leke ? k.y - k.c + 0.03 : k.y - k.c * (1 - b)) - oy; M[i + 14] = k.z - oz; M[i + 15] = 1; const c = k.renk, o = k.oz, i3 = n * 3, i4 = n * 4; C[i3] = c[0]; C[i3 + 1] = c[1]; C[i3 + 2] = c[2]; Z[i4] = o[0]; Z[i4 + 1] = o[1]; Z[i4 + 2] = o[2]; Z[i4 + 3] = o[3]; n++; }
    return n; };
  // üreteç: her "yield"de süre sorulur; örnekler işlemci dizisine yazılır, hepsi bitince tek karede yüklenir (yarım hâl görünmez)
  function* diz(kx, ky, kz, bx, by, bz, bk) {
    ox = kx; oy = ky; oz = kz; fx = bx; fy = by; fz = bz; kos = bk; for (const q of Object.values(AG)) q.aday.length = 0;
    const kYakin = mobil ? 0 : AG.blok.k0, kUzak = (AG.uzak ?? AG.blok).k0, kMol = mobil ? 0.1 : AG.moloz.k0, kEn = { dev: kUzak, iri: kUzak, orta: kUzak, moloz: kMol, yigin: AG.yigin.k0, sirt: AG.yigin.k0, koni: AG.yigin.k0 }, PAY = { yigin: 14, sirt: 12, koni: 12 };
    for (const ad of ADLAR) { const pay = H[ad].adim * 0.75 + (PAY[ad] ?? (ad === 'dev' ? 9 : 3)), ke = kEn[ad], L = H[ad].L; for (let i = 0; i < L.length; i += 48) { yield; for (let q = i, s = Math.min(L.length, i + 48); q < s; q++) hucreTara(L[q], pay, ke, kYakin, kUzak, kMol); } }
    if (!mobil && AG.blok.aday.length > AG.blok.n) { const A = AG.blok.aday.sort((a, b) => b.o - a.o); AG.uzak.aday.push(...A.splice(AG.blok.n)); } // ayrıntılı havuz dolduysa artanı yalın çiz
    for (const ad of Object.keys(AG)) { yield;
      const q = AG[ad], A = q.aday, ayr = ad === 'blok' && !mobil, leke = ad === 'leke'; let esik = q.k0;
      if (!ayr && A.length > q.n) { say.fill(0); const o = (v) => Math.min(BOLME - 1, Math.max(0, Math.floor(Math.log2(v / q.k0) * 12))); for (const k of A) say[o(k.o)]++; let t = 0, b = BOLME; while (b > 0 && t + say[b - 1] <= q.n) t += say[--b]; esik = q.k0 * 2 ** (b / 12); } // sığmazsa ekranda en küçük kalanlar düşer
      q.kT = esik > q.kT ? esik : Math.max(esik, q.kT * 0.985); const e = ayr ? 0 : q.kT; let n = 0;
      for (let i = 0; i < A.length && n < q.n; i += 96) { yield; n = yaz(q, A, i, Math.min(A.length, i + 96), n, e, ayr, leke); }
      q.yeni = n;
    }
    for (const q of Object.values(AG)) { const n = q.yeni; q.a.count = n; q.a.visible = n > 0; if (n) for (const [t, w] of [[q.a.instanceMatrix, 16], [q.a.instanceColor, 3], [q.oz, 4]]) { t.clearUpdateRanges(); t.addUpdateRange(0, n * w); t.needsUpdate = true; } }
    yazilan[0] = fx; yazilan[1] = fy; yazilan[2] = fz; yazilan[3] = kos; grup.position.set(ox, oy, oz); grup.updateMatrixWorld(true); // örnekler kameraya göre yazılır: dünya kökünden 25 km uzakta titremesin
  }

  // ---------- çarpışma ----------
  const icinde = (k, x, z, pay, enAz = IRI) => { // kapsül/daire: taşma derinliği ve itme yönü
    if (k.tur === 'blok') { if (k.r <= enAz) return null; const dx = x - k.x, dz = z - k.z, d = Math.hypot(dx, dz), t = k.r * 0.75 + pay - d; return t > 0 ? [t, d > 1e-3 ? dx / d : 1, d > 1e-3 ? dz / d : 0] : null; }
    if (k.tur === 'moloz' || k.tur === 'koni') return null; const s = Math.hypot(k.m[0], k.m[1], k.m[2]), ux = k.m[0] / s, uz = k.m[2] / s, L = (k.tur === 'yigin' ? 3.6 : 5.4) * s, r = (k.tur === 'yigin' ? 2.7 : 1.8) * s + pay, dx = x - k.x, dz = z - k.z, u = Math.max(-L, Math.min(L, dx * ux + dz * uz)), ex = dx - ux * u, ez = dz - uz * u, d = Math.hypot(ex, ez); return r > d ? [r - d, d > 1e-3 ? ex / d : 1, d > 1e-3 ? ez / d : 0] : null; };
  const ERIM = { dev: 11, iri: 3.4, yigin: 12 + DUZEY.yigin.adim, sirt: 15, orta: 2.9 }, gez = (x, z, pay, f, enAz = IRI) => { if (!kutuda(B, x, z)) return false; for (const ad of Object.keys(ERIM)) { if (ad === 'orta' && enAz > 0.8) continue; /* orta boyun en irisi 0,79 m */ const d = H[ad], e = ERIM[ad] + pay; for (let j = Math.floor((z - e) / d.adim); j <= Math.floor((z + e) / d.adim); j++) for (let i = Math.floor((x - e) / d.adim); i <= Math.floor((x + e) / d.adim); i++) for (const k of d.m.get(anah(i, j)) ?? uret(d, i, j)) { if (k.tur === 'blok' && k.r <= enAz) continue; if (f(k)) return true; } } return false; };
  let aktif = true; const yamac = (x, z, pay) => T.parca?.ucurum?.carp?.(x, z, pay) ?? null, engelMi = (x, z, pay = 0.1) => gez(x, z, pay, (k) => icinde(k, x, z, pay)) || !!yamac(x, z, pay);
  const it = (x, z, r) => { let n = 0; for (let t = 0; t < 3; t++) { let en = yamac(x, z, r); gez(x, z, r, (k) => { const c = icinde(k, x, z, r, CANLI); if (c && (!en || c[0] > en[0])) en = c; return false; }, CANLI); if (!en) break; x += en[1] * (en[0] + 0.005); z += en[2] * (en[0] + 0.005); n++; } return n ? [x, z] : null; };
  const eskiE = zemin.engelMi, benE = (x, z, ...k) => (aktif && engelMi(x, z)) || (eskiE ? eskiE.call(zemin, x, z, ...k) : false); zemin.engelMi = benE; let benI = null, eskiI;
  const yayaBagla = () => { if (ctx.engelIt === benI && benI) return; const onceki = ctx.engelIt; eskiI = onceki; benI = ctx.engelIt = (x, z, r, ...k) => { const a = onceki?.(x, z, r, ...k) ?? null; if (!aktif) return a; return it(a ? a[0] : x, a ? a[1] : z, r) ?? a; }; }; yayaBagla(); // av sahası sonradan kendi işlevini yazarsa yeniden zincirlenir

  // ---------- eski kayalar ----------
  // dag_volkanik_kayalar'ın görünürlüğünü ornek.js de yazar: agridagiGizli işaretine bakar
  const eskiler = new Set(), eskiGizle = () => { T.sahne?.traverse?.((q) => { if (q.name === 'dag_kaya' || q.name === 'dag_volkanik_kayalar') { eskiler.add(q); q.userData.agridagiGizli = true; q.visible = false; } }); }; eskiGizle();

  let is = null, ilk = true, enUzun = 0, sayac = 0, atlama = 4, sx = NaN, sy = 0, sz = 0, gx = 0, gy = 0, gz = 0, donus = 0, maliyet = 1, isT = 0; // atlama: ışınlanınca (ve ilk karede) çevre 4 karede, karede ≤ 6 ms ile dolar; sonrası küçük dilimlerle
  const doldur2 = (t0, sinir, n) => { while (kBas < kuyruk.length && performance.now() - t0 < sinir) for (let q = 0; q < n && kBas < kuyruk.length; q++) { const [, d, i, j] = kuyruk[kBas++]; if (uret(d, i, j).length) kirli = true; } };
  function guncelle(dt, D) {
    const t0 = performance.now(), { kx, ky, kz } = D; if (!kutuda(B, kx, kz, -DUZEY.sirt.R)) { if (grup.visible) grup.visible = false; return; } grup.visible = true; if (!(++sayac % 120)) { yayaBagla(); if (eskiler.size < 2 && sayac < 1300) eskiGizle(); } // eski ağlar sonradan kurulduysa
    if (Math.abs(kx - sx) + Math.abs(ky - sy) + Math.abs(kz - sz) > 60) atlama = 4; sx = kx; sy = ky; sz = kz;
    if (atlama > 0) { atlama--; is = null; ilk = true; while (kuyrukla(kx, kz)); doldur2(t0, 6, 4); enUzun = Math.max(enUzun, performance.now() - t0); return; }
    const [bx, by, bz, bk] = bakis(), yol = Math.hypot(kx - ox, ky - oy, kz - oz), don = bk === -1 ? 1 : bx * fx + by * fy + bz * fz; bekle++;
    const hiz = bk === -1 ? 0 : Math.min(0.3, Math.hypot(bx - gx, by - gy, bz - gz)); donus = Math.max(hiz, donus * 0.8); // bakışın bir karede döndüğü açı (radyan)
    if (!is && (ilk || yol > 3.5 || don < 0.988 || Math.abs(bk - kos) > 0.03 || (kirli && bekle > 30))) { // 3,5 m ya da 9° değişince yeniden dizilir; dönerken bakışın gideceği yöne (en çok 6° ileri) yazılır
      const o = hiz > 1e-4 ? Math.min(8, 0.1 / hiz) : 0, x = bx + (bx - gx) * o, y = by + (by - gy) * o, z = bz + (bz - gz) * o, u = Math.hypot(x, y, z) || 1; is = diz(kx, ky, kz, x / u, y / u, z / u, bk); kirli = ilk = false; bekle = 0; isT = 0; }
    gx = bx; gy = by; gz = bz;
    if (is) { const t1 = performance.now(), sinir = yol > 14 || don < 0.9 ? 1.5 : Math.min(1.5, Math.max(0.22, maliyet * donus / 0.14)); do { if (is.next().done) { is = null; break; } } while (performance.now() - t0 < sinir); isT += performance.now() - t1; if (!is) maliyet += (isT - maliyet) * 0.3; } // karelere bölünür; hızlı dönüşte dilim, 8° dönmeden bitecek kadar uzar
    if (performance.now() - t0 < 0.25) kuyrukla(kx, kz); if (kBas < kuyruk.length) doldur2(t0, kuyruk[kBas][0] < 40 ? 1 : 0.3, 1); // yakında eksik varsa acele
    enUzun = Math.max(enUzun, performance.now() - t0);
  }
  return { grup, guncelle, engelMi, it, kur: { H, AG, URET, uygun, olc, bicim: G, yazilan }, get enUzunKare() { return enUzun; },
    engeller(x, z, r = 20) { const L = []; gez(x, z, r, (k) => { const s = k.tur === 'blok' ? 1 : Math.hypot(k.m[0], k.m[1], k.m[2]); if (Math.hypot(k.x - x, k.z - z) < r + (k.tur === 'blok' ? k.r : 7 * s)) L.push({ x: k.x, z: k.z, r: k.tur === 'blok' ? k.r * 0.75 : 6.5 * s, tur: k.tur }); return false; }); return L; },
    temizle(x, z, r) { bos.push([x, z, r]); for (const ad of ADLAR) { const d = H[ad]; d.m.clear(); d.L = []; d.i = NaN; } kuyruk = []; kBas = 0; kirli = true; }, // buraya kaya konmasın (kamp, eşya)
    birak() { if (!aktif) return; aktif = false; for (const q of eskiler) { q.userData.agridagiGizli = false; q.visible = true; } eskiler.clear(); if (zemin.engelMi === benE) zemin.engelMi = eskiE; if (ctx.engelIt === benI) ctx.engelIt = eskiI; for (const q of Object.values(AG)) { q.a.dispose(); q.a.geometry.dispose(); } mB.dispose(); mK?.dispose(); mL.dispose(); golge?.dispose(); kab.dispose(); for (const ad of ADLAR) H[ad].m.clear(); kuyruk = []; is = null; } };
}
