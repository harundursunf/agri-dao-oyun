// Ağrı Dağı kayaları: koyu gri andezit/bazalt bloklar (yer yer kızıl-kahve oksitli). Lav akıntısı kenarında blok yığını, sırtta ana kaya çıkması, dik yamacın dibinde döküntü konisi, ev iriliğinde tek kayalar, aralarında çakıl.
// Yoğunluk veriden: yükselti kuşağı, kabartma (45 m'lik yükseltinin çevre ortalamasından farkı: akıntı üstü ve kenarı), uydu rengi (koyu = lav), WorldCover, buz. Buzda kaya yok, yalnız kardan çıkan sırtlar.
// Yerleşim dünya ızgarasına bağlı ve belirlenimci (aynı hücrede hep aynı kaya). Kamera çevresindeki hücreler kare başına süre sınırıyla üretilip saklanır; görünenler örnek havuzuna yazılır.
// Çarpışma: yarıçapı 0,9 m'den iri kaya, yığın ve sırt zemin.engelMi (araç) ve ctx.engelIt (yaya) zincirine girer; at ve katır bu zincire bakmaz (kipler/binek.js), takılmaz. Öbür parçalar için: engeller(x, z, r), temizle(x, z, r).
// Biçim, malzeme ve dizme düzeni tendurek-kaya.js'ten uyarlandı. Eski kayalar (dag_kaya, dag_volkanik_kayalar) burada gizlenir, birak() edince geri açılır.
import * as THREE from './lib/three.module.js';
import { AGRIDAGI_KUTU, KORU, KAZI, korunan, kutuda, smo, rastgele, gurultu, yolUzaklikKur } from './agridagi-yer.js';
import { dokuEkle, HAVA_U } from './stiller/ortak.js';
import { doku } from './varlik.js';

const TAU = Math.PI * 2, YOL_PAY = 1.5, IRI = 0.9;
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
const BICIM = [[5113, [0.96, 0.8, 0.84], 7], [6420, [1.05, 0.55, 0.86], 6], [7219, [0.78, 0.94, 0.72], 7]];
function blokGeometrisi(hedef) {
  return bicimBirlestir(BICIM.map(([s, en, k]) => { const y = blokYuzleri(rastgele(s), en, k), o = boyla(kabart(y, 0, 0, s)), b = kabart(y, hedef, hedef ? 0.08 : 0.05, s); for (let i = 0; i < b.P.length; i++) b.P[i] *= o; return b; }));
}
function bicimBirlestir(L) { // en çok üç biçim tek geometride; örnek hangisini çizeceğini aKoz.w'nin tam kısmıyla seçer
  const n = Math.max(...L.map((b) => b.T.length)), g = new THREE.BufferGeometry();
  const doldur = (d, k) => { const a = new Float32Array(n * k); a.set(d); return a; }; // kısa biçimin artan üçgenleri tek noktada (çizilmez)
  g.setAttribute('position', new THREE.BufferAttribute(doldur(L[0].P, 3), 3)); g.setAttribute('normal', new THREE.BufferAttribute(doldur(L[0].N, 3), 3)); g.setAttribute('aTon', new THREE.BufferAttribute(doldur(L[0].T, 1), 1));
  for (const q of [1, 2]) { const p = new Float32Array(n * 4); if (!L[q]) L[q] = { P: [], N: [], T: [] }; for (let i = 0; i < L[q].T.length; i++) p.set([L[q].P[i * 3], L[q].P[i * 3 + 1], L[q].P[i * 3 + 2], L[q].T[i]], i * 4); g.setAttribute('aKp' + (q + 1), new THREE.BufferAttribute(p, 4)); g.setAttribute('aKn' + (q + 1), new THREE.BufferAttribute(doldur(L[q].N, 3), 3)); }
  g.userData.bicim = L; g.userData.kose = L.map((b) => { const m = new Map(); for (let i = 0; i < b.P.length; i += 3) m.set(b.P.slice(i, i + 3).map((v) => v.toFixed(3)).join(), b.P.slice(i, i + 3)); return [...m.values()].flat(); }); return g;
}
// birleşik küme: taşlar alttaki yüzeye oturtulur (alt yüzünün "gomulu" payı toprağa ya da alttaki taşa girer: asılı taş kalmaz). taban(x, z): toprak/dolgu yüzeyi; onun altında kalan üçgen atılır
function kume(taban, [x0, x1, z0, z1], adim = 0.2) {
  const P = [], N = [], T = [], w = Math.ceil((x1 - x0) / adim), l = Math.ceil((z1 - z0) / adim), H = new Float32Array(w * l), m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), v = new THREE.Vector3(), nm = new THREE.Matrix3(), O = new THREE.Vector3();
  for (let j = 0; j < l; j++) for (let i = 0; i < w; i++) H[j * w + i] = taban(x0 + (i + 0.5) * adim, z0 + (j + 0.5) * adim);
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
      for (let t = 0; t < n; t += 3) { let alt = 0; for (let k = t; k < t + 3; k++) if (X[k * 3 + 1] + y < taban(X[k * 3], X[k * 3 + 2]) - 0.02) alt++; if (alt === 3) continue; for (let k = t; k < t + 3; k++) { v.fromArray(b.N, k * 3).applyMatrix3(nm).normalize(); P.push(X[k * 3], X[k * 3 + 1] + y, X[k * 3 + 2]); N.push(v.x, v.y, v.z); T.push(b.T[k] * tonu); } }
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
    if (i < nI + nU) k.ekle((iri ? H : U)[i % 5], [r * (0.9 + 0.45 * R()), r * (0.6 + 0.4 * R()), r], x, z, [(R() - 0.5) * 1.2, R() * TAU, (R() - 0.5) * 1.2], 0.92);
    else { const a = R() * TAU, A = [0, 2.1 + 0.5 * R(), 4 + 0.6 * R()].map((b) => [x + Math.cos(a - b) * r * 1.2, -0.02, z + Math.sin(a - b) * r * 1.2]), T = [x + (R() - 0.5) * r, r * (0.7 + 0.5 * R()), z + (R() - 0.5) * r]; for (let e = 0; e < 3; e++) k.ucgen(A[e], A[(e + 1) % 3], T, 0.85 + 0.3 * R()); } // çakıl: üç yüzlü kırık
  }
  return k;
}
function yiginGeometrisi(mobil) { // lav akıntısının kenarı: 12 m boyunda, ~3,3 m yüksek blok yığını; dik yüzü −z (dışarı), +z akıntının üstüne alçalır
  const R = rastgele(1808), B = tasHavuzu(1311, 6, 3, mobil ? 0 : 84), O = tasHavuzu(1420, 5, mobil ? 2 : 3), U = tasHavuzu(1530, 4, 2), KUTU = [-7, 7, -5.2, 5];
  const h = (x, z) => 3.3 * smo(-3.6, -1.3, z) * (1 - 0.95 * smo(-0.6, 4.2, z)) * (0.74 + 0.42 * gurultu(x * 0.45 + 3, 1.7)) * smo(6.7, 3.9, Math.abs(x)), k = kume((x, z) => h(x, z) - 0.62 * smo(0.1, 1.4, h(x, z)) - 0.06, KUTU);
  k.dolgu(mobil ? 6 : 10, mobil ? 5 : 8, 0.34); const onde = (n) => (i) => { const on = i < n * 0.62; return [(R() - 0.5) * 12.4, on ? -3.3 + 2.9 * R() : -0.6 + 4.6 * R()]; }, az = (x, z) => 0.55 + 0.45 * smo(0.1, 1.6, h(x, z));
  for (const [x, z, r] of serp(R, mobil ? 13 : 20, onde(mobil ? 13 : 20), (x, z) => (mobil ? 1.12 : 0.86 + 0.5 * R()) * az(x, z), 0.66)) k.ekle(B[Math.floor(R() * 6)], [r * (0.95 + 0.25 * R()), r * (0.8 + 0.3 * R()), r * (0.85 + 0.2 * R())], x, z, [(R() - 0.5) * 0.8, R() * TAU, (R() - 0.5) * 0.8], 0.76, 0.9 + 0.2 * R());
  for (const [x, z, r] of serp(R, mobil ? 9 : 26, onde(mobil ? 9 : 26), (x, z) => (0.42 + 0.34 * R()) * az(x, z), 0.9)) k.ekle(O[Math.floor(R() * 5)], [r * 1.1, r * (0.75 + 0.3 * R()), r], x, z, [(R() - 0.5) * 1.1, R() * TAU, (R() - 0.5) * 1.1], 0.78, 0.85 + 0.25 * R());
  if (!mobil) for (const [x, z, r] of serp(R, 18, () => [(R() - 0.5) * 13, -3.4 - 1.5 * R()], () => 0.16 + 0.22 * R(), 1)) k.ekle(U[Math.floor(R() * 4)], [r * 1.2, r * 0.8, r], x, z, [R(), R() * TAU, R()], 0.9); // dibe yuvarlanmışlar
  return k.bitir();
}
function sirtGeometrisi(mobil) { // sırt çıkması: 15 m boyunca yerinde duran, aynı yöne çatlamış ana kaya; tepesi dişli, iki yanında dökülmüş bloklar
  const R = rastgele(4949), n = mobil ? 7 : 11, B = Array.from({ length: n }, (_, i) => { const Q = rastgele(2100 + i * 31); return kabart(blokYuzleri(Q, [0.8 + 0.4 * Q(), 1.25 + 0.5 * Q(), 0.85 + 0.35 * Q()], 3, 0.34), mobil ? 0 : 74, 0.055, i, 0.16); }), O = tasHavuzu(2420, 5, mobil ? 2 : 3);
  const orta = (x) => 0.7 * gurultu(x * 0.21, 4.4), h = (x, z) => 3.1 * smo(7.8, 3.2, Math.abs(x)) * smo(2.7, 0.5, Math.abs(z - orta(x))) * (0.72 + 0.5 * gurultu(x * 0.5 + 9, 2.3)), k = kume((x, z) => h(x, z) - 0.75 * smo(0.1, 1.2, h(x, z)) - 0.06, [-9, 9, -4.6, 4.6]);
  k.dolgu(mobil ? 6 : 10, mobil ? 4 : 6, 0.36); const eg = 0.2 + 0.1 * R(); // ortak yatım: çatlaklar koşut
  for (let i = 0; i < n; i++) { const x = -6.6 + 13.2 * (i + 0.5 + (R() - 0.5) * 0.4) / n, u = smo(8.4, 3, Math.abs(x)), s = (0.62 + 0.5 * u) * (0.85 + 0.3 * R()) * (mobil ? 1.15 : 1); k.ekle(B[i], [s, s * (0.7 + 0.35 * R()), s], x, orta(x) + (i % 2 ? 0.62 : -0.62) * u + (R() - 0.5) * 0.3, [eg + (R() - 0.5) * 0.16, 0.25 + (R() - 0.5) * 0.34, (R() - 0.5) * 0.2], 0.8, 0.92 + 0.16 * R()); }
  for (const [x, z, r] of serp(R, mobil ? 7 : 24, () => [(R() - 0.5) * 16, (R() < 0.5 ? -1 : 1) * (1.5 + 2.6 * R() ** 1.4)], (x, z) => (0.26 + 0.55 * R() ** 1.7) * smo(5.6, 2, Math.abs(z)) + 0.12, 0.9)) k.ekle(O[Math.floor(R() * 5)], [r * 1.15, r * (0.7 + 0.3 * R()), r], x, z, [(R() - 0.5) * 1.2, R() * TAU, (R() - 0.5) * 1.2], 0.82, 0.85 + 0.25 * R());
  return k.bitir();
}
function koniGeometrisi() { // döküntü konisi: −z tepesi (yukarı yamaç), +z yelpazenin ucu; ufaklar yukarıda kalır, iriler dibe yuvarlanır
  const R = rastgele(6363), B = tasHavuzu(3311, 6, 3, 56), O = tasHavuzu(3420, 6, 2), gen = (z) => 0.9 + 4.6 * smo(-8, 6.5, z), ic = (x, z) => smo(1.06, 0.7, Math.abs(x) / gen(z)) * smo(-8, -6, z) * smo(8.2, 5.6, z), k = kume((x, z) => 0.75 * ic(x, z) * (0.75 + 0.35 * gurultu(x * 0.5, z * 0.5)) - 0.14, [-6.6, 6.6, -9, 9]);
  k.dolgu(6, 9, 0.62); const yer = (us) => () => { const z = -7.6 + 15.6 * R() ** us; return [(R() + R() - 1) * gen(z) * 1.15, z]; };
  for (const [x, z, r] of serp(R, 13, yer(0.42), (x, z) => 0.5 + 0.55 * smo(-2, 7, z) * R(), 0.8)) k.ekle(B[Math.floor(R() * 6)], [r * 1.12, r * (0.72 + 0.3 * R()), r], x, z, [(R() - 0.5) * 0.9, R() * TAU, (R() - 0.5) * 0.9], 0.8, 0.9 + 0.2 * R());
  for (const [x, z, r] of serp(R, 46, yer(0.8), (x, z) => 0.17 + 0.1 * smo(-7, 6, z) + 0.26 * R() ** 2, 0.86)) k.ekle(O[Math.floor(R() * 6)], [r * 1.15, r * (0.7 + 0.35 * R()), r], x, z, [(R() - 0.5) * 1.2, R() * TAU, (R() - 0.5) * 1.2], 0.82, 0.88 + 0.22 * R());
  return k.bitir();
}
