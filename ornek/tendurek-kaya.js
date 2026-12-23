// Tendürek lav kayaları: köşeli, delikli bazalt bloklar; akıntı kenarında dik blok yığınları, tarlada kalkmış levhalardan basınç sırtları, ot alanında yarı gömülü likenli kayalar.
// Yerleşim dünya ızgarasına bağlı ve belirlenimci (aynı hücrede hep aynı kaya). Kamera çevresindeki hücreler kare başına süre sınırıyla üretilip saklanır; görünenler örnek havuzuna yazılır.
// Biçim: birim küpün düzlemlerle kesilmesi (kırık yüzler), sonra yüzey bölünüp pürüzlenir. Yoğunluk T.lav; yola 1,5 m'den yakın, göle ve krater dibine konmaz.
// Çarpışma: yarıçapı 0,9 m'den iri kaya, yığın ve sırt zemin.engelMi (araç) ve ctx.engelIt (yaya) zincirine girer. Öbür parçalar için: engeller(x, z, r), temizle(x, z, r).
import * as THREE from './lib/three.module.js';
import { TENDUREK_KUTU, KRATER, GOL, NOKTALAR, kutuda, smo, rastgele, gurultu } from './tendurek-yer.js';
import { dokuEkle, HAVA_U } from './stiller/ortak.js';
import { doku } from './varlik.js';

const TAU = Math.PI * 2, YOL_PAY = 1.5, IRI = 0.9;
const tohum = (i, j, k) => { let h = Math.imul(i, 374761393) ^ Math.imul(j, 668265263) ^ Math.imul(k + 11, 1540483477); h = Math.imul(h ^ (h >>> 13), 1274126177); return (h ^ (h >>> 16)) >>> 0; };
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
// bazalt blok: altı eğri büğrü eklem yüzü + köşe ve kenar kırıkları. en: [x, y, z] yarı ölçü
function blokYuzleri(R, en, kirik, egri = 0.8) {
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
// tek kaya biçimleri: iri küt blok, yassı kırık levha, sivri kama. Uzak hâl aynı çokyüzlünün bölünmemişi: geçişte siluet değişmez
const BICIM = [[1971, [0.95, 0.74, 0.86], 8], [2412, [1.05, 0.52, 0.82], 7], [3307, [0.74, 0.92, 0.68], 8]];
function blokGeometrisi(hedef) {
  const L = BICIM.map(([s, en, k]) => { const y = blokYuzleri(rastgele(s), en, k), o = boyla(kabart(y, 0, 0, s)), b = kabart(y, hedef, hedef ? 0.075 : 0.05, s); for (let i = 0; i < b.P.length; i++) b.P[i] *= o; return b; }); return bicimBirlestir(L);
}
function bicimBirlestir(L) { // en çok üç biçim tek geometride; örnek hangisini çizeceğini aKoz.w'nin tam kısmıyla seçer
  const n = Math.max(...L.map((b) => b.T.length)), g = new THREE.BufferGeometry();
  const doldur = (d, k) => { const a = new Float32Array(n * k); a.set(d); return a; }; // kısa biçimin artan üçgenleri tek noktada (çizilmez)
  g.setAttribute('position', new THREE.BufferAttribute(doldur(L[0].P, 3), 3)); g.setAttribute('normal', new THREE.BufferAttribute(doldur(L[0].N, 3), 3)); g.setAttribute('aTon', new THREE.BufferAttribute(doldur(L[0].T, 1), 1));
  for (const q of [1, 2]) { const p = new Float32Array(n * 4); if (!L[q]) L[q] = { P: [], N: [], T: [] }; for (let i = 0; i < L[q].T.length; i++) p.set([L[q].P[i * 3], L[q].P[i * 3 + 1], L[q].P[i * 3 + 2], L[q].T[i]], i * 4); g.setAttribute('aKp' + (q + 1), new THREE.BufferAttribute(p, 4)); g.setAttribute('aKn' + (q + 1), new THREE.BufferAttribute(doldur(L[q].N, 3), 3)); }
  g.userData.bicim = L; g.userData.kose = L.map((b) => { const m = new Map(); for (let i = 0; i < b.P.length; i += 3) m.set(b.P.slice(i, i + 3).map((v) => v.toFixed(3)).join(), b.P.slice(i, i + 3)); return [...m.values()].flat(); }); return g;
}
// birleşik kümeler: blok ekle(biçim, ölçü, konum, dönüş); bütünüyle "alt" yüzeyinin altında kalan üçgen atılır
function kume() {
  const P = [], N = [], T = [], m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), v = new THREE.Vector3(), nm = new THREE.Matrix3();
  return { P, N, T,
    ekle(b, s, [x, y, z], [a, c, d], alt, tonu = () => 1) {
      m.compose(v.set(x, y, z), q.setFromEuler(e.set(a, c, d, 'YXZ')), new THREE.Vector3(...s)); nm.getNormalMatrix(m);
      for (let i = 0; i < b.T.length; i += 3) { const K = [0, 1, 2].map((k) => new THREE.Vector3().fromArray(b.P, (i + k) * 3).applyMatrix4(m)); if (K.every((p) => p.y < alt(p.x, p.z))) continue; K.forEach((p, k) => { v.fromArray(b.N, (i + k) * 3).applyMatrix3(nm).normalize(); P.push(p.x, p.y, p.z); N.push(v.x, v.y, v.z); T.push(b.T[i + k] * tonu(p)); }); }
    },
    ucgen(a, b, c, ton) { v.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]).cross(new THREE.Vector3(c[0] - a[0], c[1] - a[1], c[2] - a[2])).normalize(); for (const p of [a, b, c]) { P.push(...p); N.push(v.x, v.y, v.z); T.push(ton); } },
    yuzey(nx, nz, f, x0, x1, z0, z1, ton) { // altlık: bloklar arasından koyu görünen dolgu
      const Q = rastgele(nx * 131 + nz), J = Array.from({ length: (nx + 1) * (nz + 1) }, (_, k) => { const i = k % (nx + 1), j = Math.floor(k / (nx + 1)), ic = i && j && i < nx && j < nz ? 1 : 0, x = x0 + (x1 - x0) * (i + ic * (Q() - 0.5) * 0.8) / nx, z = z0 + (z1 - z0) * (j + ic * (Q() - 0.5) * 0.8) / nz; return [x, f(x, z) + ic * (Q() - 0.55) * 0.55, z]; }), K = (i, j) => J[j * (nx + 1) + i];
      for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const a = K(i, j), b = K(i + 1, j), c = K(i, j + 1), d = K(i + 1, j + 1); this.ucgen(a, c, b, ton); this.ucgen(b, c, d, ton); }
    },
    ham: () => ({ P, N, T }), bitir() { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('aTon', new THREE.Float32BufferAttribute(T, 1)); return g; } };
}
const tasHavuzu = (s, n, kirik, bol = 0) => Array.from({ length: n }, (_, i) => { const R = rastgele(s + i * 97), y = blokYuzleri(R, [0.75 + 0.35 * R(), 0.5 + 0.35 * R(), 0.6 + 0.35 * R()], kirik), o = boyla(kabart(y, 0, 0, i)), b = kabart(y, bol, 0.045, s + i, 0.18); b.P = b.P.map((v) => v * o); return b; });
function molozGeometrisi(mobil) { // 2,4 m yarıçaplı döküntü: köşeleri kırık taşlar, diplerinde ufak parçalar ve çakıl; yarısı toprakta
  const R = rastgele(551), H = tasHavuzu(77, 5, mobil ? 3 : 5), U = tasHavuzu(190, 5, mobil ? 1 : 2), k = kume(), nI = mobil ? 4 : 7, nU = mobil ? 5 : 11, nC = mobil ? 16 : 30, yer = [];
  for (let i = 0; i < nI + nU + nC; i++) {
    const iri = i < nI, r = iri ? 0.2 + 0.32 * R() ** 1.6 : i < nI + nU ? 0.085 + 0.12 * R() : 0.03 + 0.05 * R(); let x, z, d = 0; const es = iri || R() < 0.25 ? null : yer[Math.floor(R() * nI)]; // küçükler irilerin dibine toplanır
    do { const a = R() * TAU, u = es ? es[2] * 1.1 + r + 0.75 * R() ** 2 : R() ** 0.6 * 2.35; x = (es ? es[0] : 0) + Math.cos(a) * u; z = (es ? es[1] : 0) + Math.sin(a) * u; } while (d++ < 14 && yer.some((q) => Math.hypot(q[0] - x, q[1] - z) < (q[2] + r) * 0.8)); yer.push([x, z, r]);
    if (i < nI + nU) k.ekle((iri ? H : U)[i % 5], [r * (0.9 + 0.45 * R()), r * (0.6 + 0.4 * R()), r], [x, r * 0.08, z], [(R() - 0.5) * 1.2, R() * TAU, (R() - 0.5) * 1.2], () => -0.015);
    else { const a = R() * TAU, A = [0, 2.1 + 0.5 * R(), 4 + 0.6 * R()].map((b) => [x + Math.cos(a - b) * r * 1.2, -0.02, z + Math.sin(a - b) * r * 1.2]), T = [x + (R() - 0.5) * r, r * (0.7 + 0.5 * R()), z + (R() - 0.5) * r]; for (let e = 0; e < 3; e++) k.ucgen(A[e], A[(e + 1) % 3], T, 0.85 + 0.3 * R()); } // çakıl: üç yüzlü kırık
  }
  return k.bitir();
}
function yiginGeometrisi(mobil) { // akıntı kenarı: 12 m boyunda, 3,3 m yüksek blok yığını; dik yüzü −z (dışarı), +z lavın içine alçalır
  const R = rastgele(808), H = tasHavuzu(311, 7, mobil ? 1 : 3), k = kume();
  const h = (x, z) => (smo(-3.5, -1.5, z) * (1 - 0.93 * smo(-0.5, 4.3, z)) * (0.72 + 0.4 * gurultu(x * 0.45 + 3, 1.7))) * 3.3 * smo(6.6, 4.1, Math.abs(x)), alt = (x, z) => h(x, z) - 0.8 - 0.5 * smo(4.8, 6.2, Math.abs(x)) - 0.5 * smo(3.2, 4.4, z) - 0.5 * smo(-3, -3.7, z);
  k.yuzey(mobil ? 6 : 10, mobil ? 4 : 6, alt, -6.4, 6.4, -3.8, 4.6, 0.3);
  const SIRA = mobil ? [-3.1, -2.35, -1.5, 0.4, 2.7] : [-3.25, -2.7, -2.15, -1.4, -0.1, 1.4, 3]; // dik yüzde sıralar sık: altlık görünmesin
  SIRA.forEach((z, sr) => { const on = z < -1, ad = mobil ? (on ? 2.1 : 2.5) : on ? 1.75 : 1.95; for (let x = -5.8 + (sr % 2) * ad * 0.5; x < 6; x += ad) { const px = x + (R() - 0.5) * ad * 0.5, pz = z + (R() - 0.5) * 0.35, bt = 0.82 + 0.36 * R(), r = ad * (0.6 + 0.34 * R()) * (on ? 1 : 0.86), y = h(px, pz) - r * (on ? 0.1 : 0.22); k.ekle(H[Math.floor(R() * 7)], [r, r * (0.8 + 0.35 * R()), r * (0.85 + 0.25 * R())], [px, y, pz], [(R() - 0.5) * 1.1, R() * TAU, (R() - 0.5) * 1.1], (a, b) => alt(a, b) + 0.14, (p) => bt * (0.62 + 0.38 * smo(-0.35, 0.45, p.y - h(p.x, p.z) + 0.1))); } });
  return k.ham();
}
function sirtGeometrisi(mobil) { // basınç sırtı: 15 m boyunca iki yandan kalkmış levhalar, tepede çatlak
  const R = rastgele(4242), k = kume(), H = tasHavuzu(911, 4, mobil ? 1 : 2), n = mobil ? 6 : 7, L = 15 / n, alt = (x, z) => 1.15 * smo(7.6, 5, Math.abs(x)) * smo(2.3, 0.2, Math.abs(z)) - 0.5;
  k.yuzey(mobil ? 4 : 6, 4, alt, -7.8, 7.8, -2.5, 2.5, 0.3);
  for (const yan of [-1, 1]) for (let i = 0; i < n; i++) { // levha: üst kenarı çatlağa, alt kenarı toprağa
    const x = -7.5 + (i + 0.5 + (R() - 0.5) * 0.35 + (yan > 0 ? 0.25 : 0)) * L, w = smo(8.6, 4, Math.abs(x)), eg = (0.55 + 0.42 * R()) * (0.45 + 0.55 * w), by = (mobil ? 1.3 : 1.55) + 0.35 * R(), y = Math.sin(eg) * by * 0.72 - 0.12, z = yan * (0.42 + 0.35 * R() + Math.cos(eg) * by * 0.8);
    const b = kabart(blokYuzleri(R, [L * (0.52 + 0.12 * R()), 0.3 + 0.12 * R(), by], mobil ? 1 : 3), 0, 0.04, i + 3, 0.15); k.ekle(b, [1, 1, 1], [x, y, z], [yan * eg, (R() - 0.5) * 0.45, (R() - 0.5) * 0.24], (a, c) => alt(a, c) - 0.05, (p) => 0.66 + 0.34 * smo(0, 0.7, p.y)); }
  for (let i = 0; i < (mobil ? 6 : 14); i++) { const x = (R() - 0.5) * 15.5, r = 0.28 + 0.36 * R(), ic = i % 3 === 0, z = ic ? (R() - 0.5) * 0.5 : (R() < 0.5 ? -1 : 1) * (2.4 + R() * 1.1); k.ekle(H[i % 4], [r, r, r], [x, (ic ? 0.75 * smo(7.6, 5, Math.abs(x)) : 0) + r * 0.15, z], [R(), R() * TAU, R()], ic ? alt : () => -0.04, () => (ic ? 0.7 : 0.95)); }
  return k.ham();
}

// ---------- malzeme ----------
// kodla doku (döşenir): RG gaz kabarcığı çukurlarının normali, B çukur koyuluğu, A liken lekesi (yüksek değer önce boyanır)
function kabarcikVerisi(B = 256) {
  const R = rastgele(6161), O = B / 256, h = new Float32Array(B * B), l = new Float32Array(B * B), d = new Uint8Array(B * B * 4), leke = (n, rf, f) => { for (let k = 0; k < n; k++) { const x = R() * B, y = R() * B, r = rf(), a = R() * TAU, u = 1 + R() * 0.8, c = Math.cos(a), s = Math.sin(a), g = Math.ceil(r * 1.7), q = R(); for (let j = -g; j <= g; j++) for (let i = -g; i <= g; i++) { const X = i * c + j * s, Y = (-i * s + j * c) * u, o = Math.hypot(X, Y) / r; if (o < 1.6) f(((Math.round(y) + j + B) % B) * B + ((Math.round(x) + i + B) % B), o, r, q, i, j); } } };
  leke(620, () => (1.3 + 5.2 * R() ** 3.2) * O, (k, o, r) => { if (o < 1) h[k] = Math.max(h[k], (1 - o * o) * Math.min(1, r / 3.4 / O)); });
  leke(150, () => (5 + 17 * R() ** 2) * O, (k, o, r, q, i, j) => { const w = o + 0.3 * gurultu(i * 0.33 / O + q * 90, j * 0.33 / O) + 0.18 * gurultu(i * 0.8 / O, j * 0.8 / O + q * 50); if (w < 1) l[k] = Math.max(l[k], (0.35 + 0.65 * q) * (1 - 0.25 * w)); });
  for (let j = 0; j < B; j++) for (let i = 0; i < B; i++) { const k = j * B + i, p = gurultu(i * 0.23 / O, j * 0.23 / O) * 0.06, gx = h[j * B + ((i + 1) % B)] - h[j * B + ((i + B - 1) % B)], gy = h[((j + 1) % B) * B + i] - h[((j + B - 1) % B) * B + i]; d[k * 4] = 128 + Math.max(-1, Math.min(1, gx * 1.5 + p)) * 127; d[k * 4 + 1] = 128 + Math.max(-1, Math.min(1, gy * 1.5 - p)) * 127; d[k * 4 + 2] = h[k] * 255; d[k * 4 + 3] = l[k] * 255; }
  return d;
}
const SECIM = 'float kB = floor(aKoz.w); vec3 kPk = kB < 0.5 ? position : kB < 1.5 ? aKp2.xyz : aKp3.xyz;'; // örneğin biçimi
function kayaMalzemesi({ mobil, bicimli, U }) {
  const m = dokuEkle(new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.93, metalness: 0 }), [[7, 0.07]], { havaTur: 'genel', karFoto: true }), eski = m.onBeforeCompile, anahtar = m.customProgramCacheKey;
  m.onBeforeCompile = (s, r) => {
    eski.call(m, s, r); Object.assign(s.uniforms, U);
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>
      attribute float aTon; attribute vec4 aKoz; varying vec3 vKy; flat varying vec4 vKoz; varying float vKton; flat varying float vKb;${bicimli ? 'attribute vec4 aKp2; attribute vec4 aKp3; attribute vec3 aKn2; attribute vec3 aKn3;' : ''}`)
      .replace('#include <beginnormal_vertex>', `#include <beginnormal_vertex>\n${bicimli ? SECIM + ' objectNormal = kB < 0.5 ? normal : kB < 1.5 ? aKn2 : aKn3;' : ''}`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>\n${bicimli ? 'transformed = kPk; vKton = kB < 0.5 ? aTon : kB < 1.5 ? aKp2.w : aKp3.w;' : 'vKton = aTon;'} vKoz = aKoz;`)
      // örneğin dönüşü normale girsin (kar ve liken gerçekten yukarı bakan yüze)
      .replace('vDkN = normalize(mat3(modelMatrix) * objectNormal);', `mat3 kIm = mat3(instanceMatrix); vKy = kIm * transformed; vKb = ${bicimli ? 'clamp(length(kIm[0]) * 0.2, 0.03, 0.22)' : '0.045'}; vDkN = normalize(kIm * (objectNormal / vec3(dot(kIm[0], kIm[0]), dot(kIm[1], kIm[1]), dot(kIm[2], kIm[2]))));`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      varying vec3 vKy; flat varying vec4 vKoz; varying float vKton; flat varying float vKb; uniform sampler2D tKayaR, tKabar; uniform float uKayaVar;${mobil ? '' : ' uniform sampler2D tKayaN;'}
      ivec3 kMa, kMe; vec2 kAg; vec3 kDx, kDy; // iki eksenli izdüşüm: en baskın iki yüzey yönü (üçüncü örnek alınmaz)
      void kSec(vec3 n, vec3 p) { n = abs(n); kDx = dFdx(p); kDy = dFdy(p);
        kMa = (n.x > n.y && n.x > n.z) ? ivec3(0, 1, 2) : (n.y > n.z) ? ivec3(1, 2, 0) : ivec3(2, 0, 1);
        ivec3 mi = (n.x < n.y && n.x < n.z) ? ivec3(0, 1, 2) : (n.y < n.z) ? ivec3(1, 2, 0) : ivec3(2, 0, 1); kMe = ivec3(3) - mi - kMa;
        kAg = clamp((vec2(n[kMa.x], n[kMe.x]) - 0.5773) / 0.4227, 0.0, 1.0) + vec2(2e-3, 1e-3); kAg /= kAg.x + kAg.y; }
      vec4 kOku(sampler2D t, vec3 p, float o) { return textureGrad(t, vec2(p[kMa.y], p[kMa.z]) * o, vec2(kDx[kMa.y], kDx[kMa.z]) * o, vec2(kDy[kMa.y], kDy[kMa.z]) * o) * kAg.x + textureGrad(t, vec2(p[kMe.y], p[kMe.z]) * o, vec2(kDx[kMe.y], kDx[kMe.z]) * o, vec2(kDy[kMe.y], kDy[kMe.z]) * o) * kAg.y; }
      vec3 kEgik(sampler2D t, vec3 p, float o) { vec3 e = vec3(0.0); vec2 a = textureGrad(t, vec2(p[kMa.y], p[kMa.z]) * o, vec2(kDx[kMa.y], kDx[kMa.z]) * o, vec2(kDy[kMa.y], kDy[kMa.z]) * o).xy * 2.0 - 1.0, b = textureGrad(t, vec2(p[kMe.y], p[kMe.z]) * o, vec2(kDx[kMe.y], kDx[kMe.z]) * o, vec2(kDy[kMe.y], kDy[kMe.z]) * o).xy * 2.0 - 1.0;
        e[kMa.y] += a.x * kAg.x; e[kMa.z] += a.y * kAg.x; e[kMe.y] += b.x * kAg.y; e[kMe.z] += b.y * kAg.y; return e; }`)
      .replace('// Dinamik hava:', `vec3 kN = normalize(vDkN), kP = vKy + vec3(7.3, 3.1, 5.7) * fract(vKoz.w) * 9.0; kSec(kN, kP);
        float kYer = floor(vKoz.z) / 100.0 - 2.0, kLik = fract(vKoz.z) / 0.99, kH = vKy.y + kYer - dot(vKoz.xy, vKy.xz); // toprağa yükseklik
        vec4 kKab = kOku(tKabar, kP, 0.85); float kG1 = dkN(kP.xz * 1.7 + kP.y * 1.3), kG2 = dkN(kP.xz * 5.1 - kP.y * 4.3);
        vec3 kF = mix(vec3(1.0), kOku(tKayaR, kP, 0.42).rgb / vec3(0.0435, 0.0345, 0.0257), uKayaVar); kF = mix(vec3(dot(kF, vec3(0.3, 0.59, 0.11))), kF, 0.3);
        diffuseColor.rgb *= clamp(kF * kF * 0.45 + kF * 0.55, 0.3, 1.75) * (0.84 + 0.32 * kG1) * vKton * (1.0 - 0.62 * kKab.b);
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.185, 0.155, 0.12), 0.24 * smoothstep(0.45, 0.95, kN.y) * (0.5 + 0.8 * kG2) * smoothstep(0.4, 0.8, vKton)); // üst yüzde toz
        kLik *= (0.25 + 0.75 * smoothstep(0.22, 0.58, dkN(kP.xz * 0.83 + kP.y * 0.71 + 11.0))) * smoothstep(0.45, 0.8, vKton) * 1.25; // liken öbek öbek
        float kLm = smoothstep(0.0, 0.10, kKab.a * (0.65 + 0.7 * kG2) - (1.0 - kLik * (0.62 + 0.38 * smoothstep(-0.3, 0.6, kN.y)) * (0.7 + 0.6 * kG1)));
        vec3 kLr = mix(vec3(0.225, 0.238, 0.185), vec3(0.300, 0.262, 0.092), smoothstep(0.58, 0.76, dkN(kP.zx * 1.3 + kP.y))); kLr = mix(kLr, vec3(0.35, 0.35, 0.31), smoothstep(0.62, 0.8, dkN(kP.xz * 3.1 + 5.0 - kP.y)));
        diffuseColor.rgb = mix(diffuseColor.rgb, kLr * (0.7 + 0.6 * kG2), kLm * 0.78);
        diffuseColor.rgb = mix(diffuseColor.rgb, mix(vec3(0.075, 0.062, 0.05), vec3(0.15, 0.122, 0.088), smoothstep(0.3, 0.6, kLik)), 0.75 * smoothstep(0.75, 0.0, kH / vKb - 0.7 * kG2)); // dipte toprak
        diffuseColor.rgb *= mix(0.55, 1.0, smoothstep(-0.2, 1.8, kH / vKb));
        float kKar = kN.y + (kG2 - 0.5) * 0.28 - kKab.b * 0.25 + (kF.r - 1.0) * 0.12 + (vKton - 1.0) * 0.6 + 1.0 * smoothstep(1.0, 0.1, kH / vKb - 0.9 * kG1); // dipte savrulmuş kar
        // Dinamik hava:`)
      .replace('vDkN.y + (kN2 - 0.5) * 0.22', 'kKar + (kN2 - 0.5) * 0.12')
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        { vec3 kE = kEgik(tKabar, kP, 0.85) * 0.85${mobil ? '' : ' + kEgik(tKayaN, kP, 0.42) * 1.15 * uKayaVar'}; kE -= kN * dot(kE, kN); normal = normalize((viewMatrix * vec4(kN + kE * (1.0 - 0.85 * dkKarM), 0.0)).xyz); }`);
  };
  m.customProgramCacheKey = () => anahtar() + 'tendurek-kaya-4' + (mobil ? 'm' : '') + (bicimli ? 'b' : ''); return m;
}

// temas gölgesi: kayanın dibinde toprağa yatık koyu leke (kaya havada durmuyor hissi; telefonda gölge haritası yok)
function lekeMalzemesi(mobil) {
  const m = new THREE.MeshBasicMaterial({ color: '#0b0908', transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 });
  m.onBeforeCompile = (s) => { s.uniforms.uKk = HAVA_U.kar; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 aKoz; varying vec3 vKl;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvKl = vec3(position.xz, fract(aKoz.w) * 40.0);');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vKl; uniform float uKk;').replace('#include <color_fragment>', `#include <color_fragment>\nfloat kq = length(vKl.xy), ka = atan(vKl.y, vKl.x); kq *= 1.0 + 0.09 * sin(ka * 3.0 + vKl.z) + 0.06 * sin(ka * 7.0 - vKl.z * 1.7); kq = 1.0 - smoothstep(0.38, 0.94, kq); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.10, 0.14, 0.22), uKk); diffuseColor.a = kq * kq * mix(${mobil ? '0.55' : '0.44'}, 0.3, uKk);`); };
  m.customProgramCacheKey = () => 'tendurek-kaya-leke-2' + (mobil ? 'm' : ''); return m;
}

// ---------- kuruluş ----------
export async function kur(T) {
  const { zemin, mobil, ctx = {} } = T, grup = new THREE.Group(); grup.name = 'tendurek_kaya';
  const nefes = () => new Promise((r) => setTimeout(r, 0));
  // düzey: adım = hücre (m), R = üretim yarıçapı (m)
  const DUZEY = { iri: { adim: 16, R: mobil ? 130 : 230 }, orta: { adim: 6, R: mobil ? 34 : 74 }, moloz: { adim: mobil ? 5.2 : 4.4, R: mobil ? 24 : 42 }, yigin: { adim: 13, R: mobil ? 190 : 330 }, sirt: { adim: 42, R: mobil ? 170 : 280 } };
  // yığın ile basınç sırtı tek çizimde (biçim 0 ve 1). havuzlar: sinir = en çok örnek, k0 = görünmeye başladığı yarıçap/uzaklık oranı
  const G = { blok: blokGeometrisi(mobil ? 48 : 320) }; await nefes(); const yalin = blokGeometrisi(0); G.moloz = molozGeometrisi(mobil); await nefes(); G.yigin = bicimBirlestir([yiginGeometrisi(mobil), sirtGeometrisi(mobil)]); const KOSE = yalin.userData.kose; if (!mobil) G.uzak = yalin; else yalin.dispose();
  const HAVUZ = mobil ? { blok: [212, 0.0165], moloz: [34, 0.1], yigin: [15, 0.021], leke: [150, 0.03] } : { blok: [54, 0.054], uzak: [1100, 0.0098], moloz: [56, 0.07], yigin: [19, 0.0155], leke: [320, 0.018] };
  G.leke = new THREE.PlaneGeometry(2, 2).rotateX(-Math.PI / 2);
  await nefes(); const kb = mobil ? 128 : 256, kab = new THREE.DataTexture(kabarcikVerisi(kb), kb, kb, THREE.RGBAFormat); await nefes(); kab.wrapS = kab.wrapT = THREE.RepeatWrapping; kab.generateMipmaps = true; kab.minFilter = THREE.LinearMipmapLinearFilter; kab.magFilter = THREE.LinearFilter; kab.anisotropy = mobil ? 1 : 4; kab.needsUpdate = true;
  const U = { tKabar: { value: kab }, tKayaR: { value: kab }, tKayaN: { value: kab }, uKayaVar: { value: 0 } };
  if (typeof document !== 'undefined') Promise.all([doku('kaya_renk'), mobil ? null : doku('kaya_normal', { renk: false })]).then(([r, n]) => { if (!r || (!n && !mobil)) return; U.tKayaR.value = r; if (n) U.tKayaN.value = n; U.uKayaVar.value = 1; }); // dokular ortak önbellekte: bırakılmaz
  const mB = kayaMalzemesi({ mobil, bicimli: true, U }), mK = kayaMalzemesi({ mobil, bicimli: false, U }), mL = lekeMalzemesi(mobil);
  const golge = mobil ? null : new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking }); // biçim seçimi gölgede de yapılmalı
  if (golge) { golge.onBeforeCompile = (s) => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 aKoz; attribute vec4 aKp2; attribute vec4 aKp3;').replace('#include <begin_vertex>', `#include <begin_vertex>\n${SECIM} transformed = kPk;`); }; golge.customProgramCacheKey = () => 'tendurek-kaya-golge-1'; }
  const AG = {}; for (const ad of Object.keys(HAVUZ)) {
    const [n] = HAVUZ[ad], g = G[ad], l = ad === 'leke', b = !l && ad !== 'moloz', a = new THREE.InstancedMesh(g, l ? mL : b ? mB : mK, n), oz = new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4); g.setAttribute('aKoz', oz); a.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(n * 3), 3);
    for (const q of [a.instanceMatrix, a.instanceColor, oz]) q.setUsage(THREE.DynamicDrawUsage); Object.assign(a, { count: 0, visible: false, frustumCulled: false, castShadow: !mobil && !l, receiveShadow: !l, renderOrder: l ? 1 : 0, name: 'tendurek_kaya_' + ad }); if (b && golge) a.customDepthMaterial = golge; AG[ad] = { a, oz, n, k0: HAVUZ[ad][1], kT: HAVUZ[ad][1], aday: [] }; grup.add(a);
  }

  // ---------- yerleşim ----------
  const bos = Object.values(NOKTALAR).map((n) => [n.x, n.z, 15]); for (const b of T.parca?.krater?.bacalar ?? []) bos.push([b.x, b.z, b.r + 3]);
  try { for (const b of (await (await import('./tendurek-kamp.js')).kampYerleri(T)).bos) bos.push([b.x, b.z, b.r + 1]); } catch { /* kamp yoksa yalnız duraklar boş */ }
  const kraterde = (x, z) => kutuda(KRATER, x, z);
  const lav = (x, z) => Math.min(1, Math.max(0, T.lav(x, z) + gurultu(x / 17, z / 17) * 0.14 + gurultu(x / 6.1 + 40, z / 6.1) * 0.06));
  const oba = (x, z) => 0.3 + 1.5 * smo(-0.4, 0.42, gurultu(x / 11 + 3, z / 11) * 0.62 + gurultu(x / 29, z / 29 + 8) * 0.5); // akıntı yüzeyi dalgalıdır: bloklar öbek öbek
  const uygun = (x, z, pay) => {
    if (!kutuda(TENDUREK_KUTU, x, z, pay + 3) || T.yolUzak(x, z) < YOL_PAY + pay || Math.hypot(x - GOL.x, z - GOL.z) < GOL.r + pay || zemin.yolUstunde?.(x, z)) return false;
    for (const [a, b, r] of bos) if (Math.hypot(a - x, b - z) < r + pay) return false; return true;
  };
  const EG = [0, 0, 0]; const yer = (x, z, r) => { // toprak düzlemi: beş noktadan eğim ve yükseklik (çukurda ortalama, sırtta en alçağa yakın)
    const d = Math.max(0.8, r * 0.8), o = zemin.y(x, z), a = zemin.y(x + d, z), b = zemin.y(x - d, z), c = zemin.y(x, z + d), e = zemin.y(x, z - d); EG[0] = (a - b) / (2 * d); EG[1] = (c - e) / (2 * d); EG[2] = Math.min(o, (a + b + c + e) / 4); return EG; };
  const RENK = ['#645b52', '#5a534b', '#6d6459', '#544e47', '#72685d', '#66594f', '#6b5b50'].map((h) => new THREE.Color(h)), _c = new THREE.Color(), _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _q2 = new THREE.Quaternion(), _e = new THREE.Euler(), _p = new THREE.Vector3(), _s = new THREE.Vector3(), _n = new THREE.Vector3(), _z = new THREE.Vector3(), _x = new THREE.Vector3(), UST = new THREE.Vector3(0, 1, 0);
  const kaya = (R, tur, x, y, z, r, c, gx, gz, liken, w, m) => { const k = RENK[Math.floor(R() ** 1.4 * (tur === 'blok' ? RENK.length : 5))]; _c.copy(k).multiplyScalar(0.86 + 0.34 * R()); return { tur, x, y, z, r, c, m, renk: [_c.r, _c.g, _c.b], oz: [gx, gz, Math.floor((Math.min(3.9, Math.max(-1.9, c)) + 2) * 100) + Math.min(0.98, liken * 0.99), w] }; };
  const tekKaya = (R, x, z, r, liken, dik) => { // tek blok: yarısı toprakta, eğime göre yatık
    const [gx, gz, y0] = yer(x, z, r); if (Math.hypot(gx, gz) > 1.05) return null;
    /* toprağın altındaki payı (biçimin o duruştaki gerçek dibinden) */ const gom = dik ? 0.34 + 0.28 * R() : 0.4 + 0.3 * R(), w = Math.floor(R() * 3), a = dik ? 0.95 : 0.45; _n.set(-gx * 0.75, 1, -gz * 0.75).normalize(); _q.setFromUnitVectors(UST, _n); _e.set((R() - 0.5) * a + (R() < 0.35 ? Math.PI : 0), R() * TAU, (R() - 0.5) * a, 'YXZ'); _q.multiply(_q2.setFromEuler(_e));
    _s.set(r * (0.88 + 0.26 * R()), r * (0.8 + 0.3 * R()), r * (0.88 + 0.26 * R())); _m.compose(_p.set(0, 0, 0), _q, _s); const K = KOSE[w], e = _m.elements, A = []; for (let i = 0; i < K.length; i += 3) A.push(gx * (e[0] * K[i] + e[4] * K[i + 1] + e[8] * K[i + 2]) + gz * (e[2] * K[i] + e[6] * K[i + 1] + e[10] * K[i + 2]) - (e[1] * K[i] + e[5] * K[i + 1] + e[9] * K[i + 2])); A.sort((a, b) => b - a); const c = Math.min(A[0] * (1 - gom), A[Math.floor(A.length * (dik ? 0.4 : 0.36))] - 0.03 * r), y = y0 + c; return kaya(R, 'blok', x, y, z, r, c, gx, gz, liken, w + 0.02 + 0.95 * R(), new Float32Array(_m.elements)); };
  const yatir = (x, z, gx, gz, zx, zz, s, sy) => { _n.set(-gx, 1, -gz).normalize(); _z.set(zx, 0, zz); _z.addScaledVector(_n, -_z.dot(_n)).normalize(); _x.crossVectors(_n, _z); _m.makeBasis(_x, _n, _z).scale(_s.set(s, sy, s)); return new Float32Array(_m.elements); };
  const lekeYeri = (k) => { const b = k.tur === 'blok', s = b ? k.r : Math.hypot(k.m[0], k.m[1], k.m[2]), a = k.oz[3] * 40; return yatir(k.x, k.z, k.oz[0], k.oz[1], b ? Math.cos(a) : k.m[8], b ? Math.sin(a) : k.m[10], 1, 1).map((v, i) => v * (i < 3 ? (b ? 1.5 * s : k.tur === 'yigin' ? 8.6 * s : 9.4 * s) : i > 7 && i < 11 ? (b ? 1.4 * s : k.tur === 'yigin' ? 6.2 * s : 4.4 * s) : 1)); };
  const BOS = [], URET = {
    iri(i, j, R) {
      const A = DUZEY.iri.adim, L = [], cx = (i + 0.5) * A, cz = (j + 0.5) * A, l0 = lav(cx, cz), kr = kraterde(cx, cz), ot = l0 < 0.32; let n;
      if (ot) n = R() < 0.05 + 0.2 * smo(0.05, 0.6, gurultu(cx / 63 + 9, cz / 63)) + 0.25 * l0 ? 1 + Math.floor(R() * 2.4) : 0; else { n = l0 * (kr ? 2 : 4.8 * oba(cx, cz)); n = Math.floor(n) + (R() < n % 1 ? 1 : 0); }
      const kx = i * A + R() * A, kz = j * A + R() * A; // ot alanında kayalar küme hâlinde
      for (let q = 0; q < n; q++) {
        const x = ot ? kx + (R() - 0.5) * 5 * Math.min(1, q) : i * A + R() * A, z = ot ? kz + (R() - 0.5) * 5 * Math.min(1, q) : j * A + R() * A, r = ot ? (0.55 + 1.05 * R() ** 2) * (q ? 0.6 : 1) : 0.85 + 1.45 * R() ** 2.3, u1 = R(), u2 = R(), u3 = R(), u4 = R(); if (!uygun(x, z, r * 1.2)) continue;
        if (kr) { const e = T.egim(x, z); if (e < 0.24 || e > 0.8 || (e > 0.6 && r > 1.4)) continue; }
        const liken = ot ? 0.5 + 0.4 * u1 : 0.16 + 0.42 * u1 * u1, k = tekKaya(R, x, z, r, liken, !ot); if (!k) continue; L.push(k);
        if (!ot && r > 0.95 && u2 < 0.6) { const r2 = r * (0.5 + 0.32 * u3), a = u4 * TAU, d = (r + r2) * 0.56, x2 = x + Math.cos(a) * d, z2 = z + Math.sin(a) * d; if (uygun(x2, z2, r2 * 1.2)) { const b = tekKaya(R, x2, z2, r2, liken, true); if (b) L.push(b); } } // yaslanmış komşu blok
        const kop = Math.floor(R() * (ot ? 2.2 : 3.4)); for (let t = 0; t < kop; t++) { const a = R() * TAU, r3 = r * (0.16 + 0.22 * R()), d = r * (0.95 + 0.55 * R()), x3 = x + Math.cos(a) * d, z3 = z + Math.sin(a) * d; if (uygun(x3, z3, r3 * 1.2)) { const b = tekKaya(R, x3, z3, r3, liken, !ot); if (b) L.push(b); } } // kopmuş parçalar
      }
      return L;
    },
    orta(i, j, R) {
      const A = DUZEY.orta.adim, L = [], cx = (i + 0.5) * A, cz = (j + 0.5) * A, l0 = lav(cx, cz), kr = kraterde(cx, cz), ot = l0 < 0.3; let n = ot ? (R() < 0.045 + 0.3 * l0 ? 1 : 0) : l0 * (kr ? 1.6 : 6.4 * oba(cx, cz)); n = Math.floor(n) + (R() < n % 1 ? 1 : 0); const mx = (i + R()) * A, mz = (j + R()) * A; // küme ortası
      for (let q = 0; q < n; q++) { const k1 = q && R() < 0.65, a1 = R() * TAU, d1 = 0.5 + 1.7 * R(), x = k1 ? mx + Math.cos(a1) * d1 : (i + R()) * A, z = k1 ? mz + Math.sin(a1) * d1 : (j + R()) * A, r = ot ? 0.22 + 0.4 * R() ** 2 : 0.2 + 0.65 * R() ** 1.9, u = R(); if (!uygun(x, z, r * 1.2)) continue; if (kr) { const e = T.egim(x, z); if (e < 0.2 || e > 0.8) continue; } const k = tekKaya(R, x, z, r, ot ? 0.45 + 0.4 * u : 0.14 + 0.4 * u * u, !ot); if (k) L.push(k); }
      return L;
    },
    moloz(i, j, R) {
      const A = DUZEY.moloz.adim, x = (i + 0.15 + 0.7 * R()) * A, z = (j + 0.15 + 0.7 * R()) * A, l0 = lav(x, z); if (l0 < 0.3 || R() > smo(0.2, 0.7, l0) * (kraterde(x, z) ? 0.6 : Math.min(1, 0.4 + 0.75 * oba(x, z)))) return BOS;
      const s = 0.8 + 0.45 * R(), a = R() * TAU; if (!uygun(x, z, 2.7 * s)) return BOS; const [gx, gz, y] = yer(x, z, 2 * s); if (Math.hypot(gx, gz) > 0.85) return BOS; // zemin düz değilse (kırık) serpinti havada kalır: köşelerden denetle
      for (let k = 0; k < 6; k++) { const px = Math.cos(k * TAU / 6) * 2.3 * s, pz = Math.sin(k * TAU / 6) * 2.3 * s, f = zemin.y(x + px, z + pz) - (y + gx * px + gz * pz); if (Math.abs(f) > 0.09 * s) return BOS; }
      return [kaya(R, 'moloz', x, y, z, 2.4 * s, 0, gx, gz, 0.1 + 0.25 * R(), 0.02 + 0.95 * R(), yatir(x, z, gx, gz, Math.cos(a), Math.sin(a), s, s))];
    },
    yigin(i, j, R) { // akıntı kenarı: lav payının 0,5 çizgisi üstüne, dik yüzü dışarı
      const A = DUZEY.yigin.adim; let x = (i + 0.3 + 0.4 * R()) * A, z = (j + 0.3 + 0.4 * R()) * A; if (kraterde(x, z)) return BOS; const d = 13; let gx = (T.lav(x + d, z) - T.lav(x - d, z)) / (2 * d), gz = (T.lav(x, z + d) - T.lav(x, z - d)) / (2 * d), g = Math.hypot(gx, gz); if (g < 0.0065) return BOS;
      const it = Math.max(-A, Math.min(A, (0.5 - T.lav(x, z)) / g)); gx /= g; gz /= g; if (Math.abs(it) > A * 0.6) return BOS; x += gx * it; z += gz * it; const u = R(), s = (0.68 + 0.5 * R()), sy = s * (0.72 + 0.7 * u * u);
      if (T.lav(x + gx * 18, z + gz * 18) < 0.62 || gurultu(x / 48 + 5, z / 48) < -0.3 || !uygun(x, z, 6.6 * s) || kraterde(x, z)) return BOS; const [ex, ez, y] = yer(x, z, 4 * s); if (Math.hypot(ex, ez) > 0.7) return BOS;
      return [kaya(R, 'yigin', x, y - 0.12 * s, z, 3.4 * s, -0.12 * s, ex, ez, 0.24 + 0.28 * R(), 0.02 + 0.95 * R(), yatir(x, z, ex, ez, gx, gz, s, sy))];
    },
    sirt(i, j, R) {
      const A = DUZEY.sirt.adim, x = (i + 0.2 + 0.6 * R()) * A, z = (j + 0.2 + 0.6 * R()) * A, a = gurultu(x / 160, z / 160) * 2.4 + (R() - 0.5) * 0.7, s = 0.8 + 0.6 * R(), u = R(); if (u > 0.62 || kraterde(x, z) || T.lav(x, z) < 0.74 || !uygun(x, z, 8.4 * s)) return BOS;
      const [ex, ez, y] = yer(x, z, 5 * s); if (Math.hypot(ex, ez) > 0.6) return BOS; return [kaya(R, 'sirt', x, y - 0.1 * s, z, 2.6 * s, -0.1 * s, ex, ez, 0.16 + 0.26 * R(), 1.02 + 0.95 * R(), yatir(x, z, ex, ez, Math.cos(a), Math.sin(a), s, s * (0.8 + 0.5 * R())))];
    },
  };
  const ADLAR = Object.keys(DUZEY), H = {}; ADLAR.forEach((ad, k) => { H[ad] = { ...DUZEY[ad], ad, k, m: new Map(), i: NaN, j: NaN }; });
  const anah = (i, j) => (i + 32768) * 65536 + j + 32768, uret = (d, i, j) => { let L; try { L = URET[d.ad](i, j, rastgele(tohum(i, j, d.k))); } catch (h) { console.warn('tendürek kaya', h); L = BOS; } if (L.length) { L.x = (i + 0.5) * d.adim; L.z = (j + 0.5) * d.adim; L.y = L[0].y; L.sort((a, b) => b.r - a.r); L.rm = L[0].r; } else L = BOS; d.m.set(anah(i, j), L); return L; };
  let kuyruk = [], kBas = 0, kirli = true, sira = 0;
  const kuyrukla = (kx, kz) => { // kamera yeni hücreye geçince eksik hücreler (yakından uzağa) sıraya girer, uzakta kalan silinir. Karede tek düzey işlenir
    for (let q = 0; q < ADLAR.length; q++) {
      const d = H[ADLAR[(sira + q) % ADLAR.length]], i = Math.floor(kx / d.adim), j = Math.floor(kz / d.adim), b = Math.max(1, Math.round(d.R / d.adim / 12)); if (Math.abs(i - d.i) < b && Math.abs(j - d.j) < b) continue; d.i = i; d.j = j; sira = (sira + q + 1) % ADLAR.length;
      const Y = kuyruk.slice(kBas).filter((k) => k[1] !== d), n = Math.ceil(d.R / d.adim), n2 = (d.R / d.adim + 0.7) ** 2; for (let b2 = -n; b2 <= n; b2++) for (let a = -n; a <= n; a++) { const u = a * a + b2 * b2; if (u <= n2 && !d.m.has(anah(i + a, j + b2))) Y.push([Math.sqrt(u) * d.adim, d, i + a, j + b2]); }
      kuyruk = Y.sort((p, r) => p[0] - r[0]); kBas = 0;
      if (d.m.size > 3.5 * (n + 2) ** 2) for (const k of d.m.keys()) if (Math.hypot(Math.floor(k / 65536) - 32768 - i, (k % 65536) - 32768 - j) > n + 3) d.m.delete(k);
      return;
    }
  };

  // ---------- örnek yazımı ----------
  const BOLME = 96, say = new Int32Array(BOLME); let ox = 0, oy = 0, oz = 0, fx = 0, fy = 0, fz = 0, kos = -1, kam = ctx.kamera ?? null, bekle = 0; const _y = [0, 0, 0, -1];
  if (!kam) grup.children.concat(Object.values(AG).map((q) => q.a)).forEach((a) => { a.onBeforeRender = (_r, _s2, k) => { if (!kam && k.isPerspectiveCamera) kam = k; }; }); // stüdyo: kamerayı ilk çizimden öğren
  const bakis = () => { if (!kam?.isPerspectiveCamera) { _y[3] = -1; return _y; } const e = kam.matrixWorld.elements, t = Math.tan(kam.fov * Math.PI / 360); _y[0] = -e[8]; _y[1] = -e[9]; _y[2] = -e[10]; _y[3] = Math.cos(Math.min(Math.PI, Math.atan(t * Math.hypot(1, kam.aspect)) + 0.24)); return _y; }; // görüş konisi + 14° pay
  const YAKIN = mobil ? 8 : 12; // bu kadar yakındaki her yönde kalır (arkadan düşen gölge, hızlı dönüş)
  // üreteç: her "yield"de süre sorulur; örnekler işlemci dizisine yazılır, hepsi bitince tek karede yüklenir (yarım hâl görünmez)
  function* diz(kx, ky, kz) {
    const [bx, by, bz, bk] = bakis(); ox = kx; oy = ky; oz = kz; fx = bx; fy = by; fz = bz; kos = bk; let sy = 0; for (const q of Object.values(AG)) q.aday.length = 0;
    const kYakin = mobil ? 0 : AG.blok.k0, kEn = { iri: (AG.uzak ?? AG.blok).k0, orta: (AG.uzak ?? AG.blok).k0, moloz: AG.moloz.k0, yigin: AG.yigin.k0, sirt: AG.yigin.k0 };
    for (const ad of ADLAR) { const pay = H[ad].adim * 0.75 + (ad === 'yigin' ? 14 : ad === 'sirt' ? 8 : 3), ke = kEn[ad]; for (const L of H[ad].m.values()) {
      if (L === BOS) continue; if (!(++sy & 63)) yield; const X = L.x - kx, W = L.y - ky, Q = L.z - kz, dh = Math.sqrt(X * X + W * W + Q * Q), enR = ke * (dh - pay - 4); if (L.rm < enR || (dh > YAKIN + pay && X * bx + W * by + Q * bz < dh * bk - pay - L.rm * 1.6)) continue; // hücre bütünüyle görünmez
      for (const k of L) {
        if (k.r < enR) break; const dx = k.x - kx, dy = k.y - ky, dz = k.z - kz, d = Math.sqrt(dx * dx + dy * dy + dz * dz); k.o = k.r / (d + 0.01); const havuz = k.tur === 'blok' ? (mobil || k.o > kYakin ? AG.blok : AG.uzak) : k.tur === 'moloz' ? AG.moloz : AG.yigin; if (k.o < (havuz === AG.blok ? (AG.uzak ?? AG.blok).k0 : havuz.k0)) continue;
        if (d > (k.tur === 'moloz' ? 5 : YAKIN + k.r) && dx * bx + dy * by + dz * bz < d * bk - k.r * 1.6) continue; havuz.aday.push(k); if (k.o > AG.leke.k0 && k.tur !== 'moloz') AG.leke.aday.push(k);
    } } }
    if (!mobil && AG.blok.aday.length > AG.blok.n) { const A = AG.blok.aday.sort((a, b) => b.o - a.o); AG.uzak.aday.push(...A.splice(AG.blok.n)); } // ayrıntılı havuz dolduysa artanı yalın çiz
    for (const ad of Object.keys(AG)) { yield;
      const q = AG[ad], A = q.aday, M = q.a.instanceMatrix.array, C = q.a.instanceColor.array, Z = q.oz.array, ayr = ad === 'blok' && !mobil, leke = ad === 'leke'; let esik = q.k0;
      if (!ayr && A.length > q.n) { say.fill(0); const o = (v) => Math.min(BOLME - 1, Math.floor(Math.log2(v / q.k0) * 12)); for (const k of A) say[o(k.o)]++; let t = 0, b = BOLME; while (b > 0 && t + say[b - 1] <= q.n) t += say[--b]; esik = q.k0 * 2 ** (b / 12); } // sığmazsa ekranda en küçük kalanlar düşer
      q.kT = esik > q.kT ? esik : Math.max(esik, q.kT * 0.985); const e = ayr ? 0 : q.kT; let n = 0;
      for (const k of A) { if (k.o < e || n >= q.n) continue; if (!(++sy & 127)) yield; const b = ayr ? 1 : Math.min(1, 0.25 + 0.75 * (k.o / e - 1) / 0.3), m = leke ? (k.lm ??= lekeYeri(k)) : k.m, i = n * 16; M[i] = m[0] * b; M[i + 1] = m[1] * b; M[i + 2] = m[2] * b; M[i + 4] = m[4] * b; M[i + 5] = m[5] * b; M[i + 6] = m[6] * b; M[i + 8] = m[8] * b; M[i + 9] = m[9] * b; M[i + 10] = m[10] * b; M[i + 12] = k.x - ox; M[i + 13] = (leke ? k.y - k.c + 0.03 : k.y - k.c * (1 - b)) - oy; M[i + 14] = k.z - oz; M[i + 15] = 1; const c = k.renk, o = k.oz, i3 = n * 3, i4 = n * 4; C[i3] = c[0]; C[i3 + 1] = c[1]; C[i3 + 2] = c[2]; Z[i4] = o[0]; Z[i4 + 1] = o[1]; Z[i4 + 2] = o[2]; Z[i4 + 3] = o[3]; n++; }
      q.yeni = n;
    }
    for (const q of Object.values(AG)) { const n = q.yeni; q.a.count = n; q.a.visible = n > 0; if (n) for (const [t, w] of [[q.a.instanceMatrix, 16], [q.a.instanceColor, 3], [q.oz, 4]]) { t.clearUpdateRanges(); t.addUpdateRange(0, n * w); t.needsUpdate = true; }
    }
    grup.position.set(ox, oy, oz); grup.updateMatrixWorld(true); // örnekler kameraya göre yazılır: dünya kökünden 25 km uzakta titremesin
  }

  // ---------- çarpışma ----------
  const icinde = (k, x, z, pay) => { // kapsül/daire: taşma derinliği ve itme yönü
    if (k.tur === 'blok') { if (k.r <= IRI) return null; const dx = x - k.x, dz = z - k.z, d = Math.hypot(dx, dz), t = k.r * 0.8 + pay - d; return t > 0 ? [t, d > 1e-3 ? dx / d : 1, d > 1e-3 ? dz / d : 0] : null; }
    if (k.tur === 'moloz') return null; const s = Math.hypot(k.m[0], k.m[1], k.m[2]), ux = k.m[0] / s, uz = k.m[2] / s, L = (k.tur === 'yigin' ? 3.6 : 5.6) * s, r = (k.tur === 'yigin' ? 2.7 : 1.9) * s + pay, dx = x - k.x, dz = z - k.z, u = Math.max(-L, Math.min(L, dx * ux + dz * uz)), ex = dx - ux * u, ez = dz - uz * u, d = Math.hypot(ex, ez); return r > d ? [r - d, d > 1e-3 ? ex / d : 1, d > 1e-3 ? ez / d : 0] : null; };
  const CARPAN = ['iri', 'yigin', 'sirt'], gez = (x, z, pay, f) => { if (!kutuda(TENDUREK_KUTU, x, z)) return false; for (const ad of CARPAN) { const d = H[ad], e = (ad === 'iri' ? 3.4 : ad === 'yigin' ? 12 + d.adim : 12) + pay; for (let j = Math.floor((z - e) / d.adim); j <= Math.floor((z + e) / d.adim); j++) for (let i = Math.floor((x - e) / d.adim); i <= Math.floor((x + e) / d.adim); i++) for (const k of d.m.get(anah(i, j)) ?? uret(d, i, j)) { if (k.tur === 'blok' && k.r <= IRI) continue; if (f(k)) return true; } } return false; };
  let aktif = true; const engelMi = (x, z, pay = 0.1) => gez(x, z, pay, (k) => icinde(k, x, z, pay));
  const it = (x, z, r) => { let n = 0; for (let t = 0; t < 3; t++) { let en = null; gez(x, z, r, (k) => { const c = icinde(k, x, z, r); if (c && (!en || c[0] > en[0])) en = c; return false; }); if (!en) break; x += en[1] * (en[0] + 0.005); z += en[2] * (en[0] + 0.005); n++; } return n ? [x, z] : null; };
  const eskiE = zemin.engelMi, benE = (x, z, ...k) => (aktif && engelMi(x, z)) || (eskiE ? eskiE.call(zemin, x, z, ...k) : false); zemin.engelMi = benE; let benI = null, eskiI;
  const yayaBagla = () => { if (ctx.engelIt === benI && benI) return; const onceki = ctx.engelIt; eskiI = onceki; benI = ctx.engelIt = (x, z, r, ...k) => { const a = onceki?.(x, z, r, ...k) ?? null; if (!aktif) return a; return it(a ? a[0] : x, a ? a[1] : z, r) ?? a; }; }; yayaBagla(); // av sahası sonradan kendi işlevini yazarsa yeniden zincirlenir

  let is = null, ilk = true, enUzun = 0, sayac = 0;
  function guncelle(dt, D) {
    const t0 = performance.now(), { kx, ky, kz } = D; if (!kutuda(TENDUREK_KUTU, kx, kz, -DUZEY.yigin.R)) { if (grup.visible) grup.visible = false; return; } grup.visible = true; if (!(sayac++ % 120)) yayaBagla();
    const [bx, by, bz, bk] = bakis(), yol = Math.hypot(kx - ox, ky - oy, kz - oz), don = bk === -1 ? 1 : bx * fx + by * fy + bz * fz; bekle++;
    if (!is && (ilk || yol > 2.5 || don < 0.9945 || Math.abs(bk - kos) > 0.03 || (kirli && bekle > (kuyruk.length - kBas > 600 ? 6 : 14)))) { is = diz(kx, ky, kz); kirli = ilk = false; bekle = 0; } // 2,5 m ya da 6° değişince yeniden dizilir
    if (is) { const sinir = yol > 12 || don < 0.96 ? 2 : 1.1; do { if (is.next().done) { is = null; break; } } while (performance.now() - t0 < sinir); } // çok geride kaldıysa (ışınlanma, sert dönüş) biraz daha uzun
    if (performance.now() - t0 < 0.7) kuyrukla(kx, kz); while (kBas < kuyruk.length && performance.now() - t0 < 1.5) for (let q = 0; q < 4 && kBas < kuyruk.length; q++) { const [, d, i, j] = kuyruk[kBas++]; if (uret(d, i, j).length) kirli = true; }
    enUzun = Math.max(enUzun, performance.now() - t0);
  }
  return { grup, guncelle, engelMi, it, kur: { H, AG, URET, uygun, bicim: G }, get enUzunKare() { return enUzun; },
    engeller(x, z, r = 20) { const L = []; gez(x, z, r, (k) => { const s = k.tur === 'blok' ? 1 : Math.hypot(k.m[0], k.m[1], k.m[2]); if (Math.hypot(k.x - x, k.z - z) < r + (k.tur === 'blok' ? k.r : 7 * s)) L.push({ x: k.x, z: k.z, r: k.tur === 'blok' ? k.r * 0.8 : 6.5 * s, tur: k.tur }); return false; }); return L; },
    temizle(x, z, r) { bos.push([x, z, r]); for (const ad of ADLAR) { const d = H[ad]; d.m.clear(); d.i = NaN; } kuyruk = []; kBas = 0; kirli = true; }, // buraya kaya konmasın (kamp, eşya)
    birak() { if (!aktif) return; aktif = false; if (zemin.engelMi === benE) zemin.engelMi = eskiE; if (ctx.engelIt === benI) ctx.engelIt = eskiI; for (const q of Object.values(AG)) { q.a.dispose(); q.a.geometry.dispose(); } G.uzak?.dispose(); mB.dispose(); mK.dispose(); mL.dispose(); golge?.dispose(); kab.dispose(); for (const ad of ADLAR) H[ad].m.clear(); kuyruk = []; } };
}
