// Kırık bazalt blokların ortak biçimleri (tendurek-kaya.js ve koy-kaya.js kullanır): düzlemlerle kesilen blok, pürüzlü yüz, birleşik küme, moloz öbeği.
import * as THREE from './lib/three.module.js';
import { smo, rastgele, gurultu } from './tendurek-yer.js';

const TAU = Math.PI * 2;
const kare3 = (x, y, z) => gurultu(x + y * 0.71 + 31.4, z - y * 0.63 - 12.7); // ucuz 3B gürültü (iki eğik kesit)

// ---------- biçim ----------
// dışbükey çokyüzlü: büyük küp, düzlemlerle [nx, ny, nz, d] kesilir → yüz çokgenleri (dışarıdan saat yönü tersine)
export function kesme(D) {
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
export function blokYuzleri(R, en, kirik, egri = 0.8) {
  const D = [], birim = (v) => { const L = Math.hypot(...v); return v.map((q) => q / L); };
  for (let e = 0; e < 3; e++) for (const s of [-1, 1]) { const n = birim([0, 1, 2].map((q) => (q === e ? s : (R() - 0.5) * egri))); D.push([...n, en[e] * (0.84 + 0.3 * R())]); }
  for (let k = 0; k < kirik; k++) { const n = birim([0, 1, 2].map(() => (R() < 0.5 ? -1 : 1) * (0.18 + R()))); D.push([...n, (Math.abs(n[0]) * en[0] + Math.abs(n[1]) * en[1] + Math.abs(n[2]) * en[2]) * (0.66 + 0.2 * R())]); }
  return kesme(D);
}
// yüzler → üçgen ağı; hedef üçgen sayısına dek en uzun kenar bölünür, köşeler pürüzlenir. Döner: { P, N, T } (dizinsiz: konum, normal, ton)
export function kabart(Y, hedef, genlik, tohumu, yumusat = 0.3) {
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
export const boyla = (b, en = 1.1) => { let m = 0; for (let i = 0; i < b.P.length; i += 3) m = Math.max(m, Math.hypot(b.P[i], b.P[i + 1], b.P[i + 2])); return en / m; }; // en uzak köşe "en" olsun
// birleşik kümeler: blok ekle(biçim, ölçü, konum, dönüş); bütünüyle "alt" yüzeyinin altında kalan üçgen atılır
export function kume() {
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
export const tasHavuzu = (s, n, kirik, bol = 0) => Array.from({ length: n }, (_, i) => { const R = rastgele(s + i * 97), y = blokYuzleri(R, [0.75 + 0.35 * R(), 0.5 + 0.35 * R(), 0.6 + 0.35 * R()], kirik), o = boyla(kabart(y, 0, 0, i)), b = kabart(y, bol, 0.045, s + i, 0.18); b.P = b.P.map((v) => v * o); return b; });
export function molozGeometrisi(mobil, [nI, nU, nC] = mobil ? [4, 5, 16] : [7, 11, 30], kirik = mobil ? 3 : 5) { // sayılar: iri, ufak, çakıl. 2,4 m yarıçaplı döküntü: köşeleri kırık taşlar, diplerinde ufak parçalar ve çakıl; yarısı toprakta
  const R = rastgele(551), H = tasHavuzu(77, 5, kirik), U = tasHavuzu(190, 5, mobil ? 1 : 2), k = kume(), yer = [];
  for (let i = 0; i < nI + nU + nC; i++) {
    const iri = i < nI, r = iri ? 0.2 + 0.32 * R() ** 1.6 : i < nI + nU ? 0.085 + 0.12 * R() : 0.03 + 0.05 * R(); let x, z, d = 0; const es = iri || R() < 0.25 ? null : yer[Math.floor(R() * nI)]; // küçükler irilerin dibine toplanır
    do { const a = R() * TAU, u = es ? es[2] * 1.1 + r + 0.75 * R() ** 2 : R() ** 0.6 * 2.35; x = (es ? es[0] : 0) + Math.cos(a) * u; z = (es ? es[1] : 0) + Math.sin(a) * u; } while (d++ < 14 && yer.some((q) => Math.hypot(q[0] - x, q[1] - z) < (q[2] + r) * 0.8)); yer.push([x, z, r]);
    if (i < nI + nU) k.ekle((iri ? H : U)[i % 5], [r * (0.9 + 0.45 * R()), r * (0.6 + 0.4 * R()), r], [x, r * 0.08, z], [(R() - 0.5) * 1.2, R() * TAU, (R() - 0.5) * 1.2], () => -0.015);
    else { const a = R() * TAU, A = [0, 2.1 + 0.5 * R(), 4 + 0.6 * R()].map((b) => [x + Math.cos(a - b) * r * 1.2, -0.02, z + Math.sin(a - b) * r * 1.2]), T = [x + (R() - 0.5) * r, r * (0.7 + 0.5 * R()), z + (R() - 0.5) * r]; for (let e = 0; e < 3; e++) k.ucgen(A[e], A[(e + 1) % 3], T, 0.85 + 0.3 * R()); } // çakıl: üç yüzlü kırık
  }
  return k.bitir();
}
