// Büyük lüks arazi aracının (arac-buyuksuv.js) çizim yardımcıları: yüzey üstünde çizgi ve sac aralığı, eğimli kenarlı kabartma,
// kesit süpürme (dudak, bıçak, spoyler), petek ve zincir desenli ızgara. Üçgen biçimi arac-yuzey.js ile aynı: { p: [a, b, c], n: [...] }.
import * as THREE from './lib/three.module.js';
import { M, K } from './arac-ortak.js';
import { Sac, yaz } from './arac-yuzey.js';
import { normal } from './arac-buyuksuv-yuzey.js';

// Işık görmeyen yerler (çamurluk içi, ızgara dibi; pürüzlülük, metallik): siyah + metal = gök yansıması da yok. AGIZ: hava girişinin duvarı, çok az parlar
export const GOLGE = [0.90, 0.92], AGIZ = [0.34, 0.85];

// Bölge işlevine, onu içine alan kutuyu ekler: [x0, x1, y0, y1, z0, z1] (arac-yuzey.js kes: uzaktaki üçgende hesap yapılmaz)
export const kutulu = (f, kutu) => Object.assign(f, { kutu });
export const birim = (v) => { const l = Math.hypot(v[0], v[1], v[2]) || 1; return [v[0] / l, v[1] / l, v[2] / l]; };
export const capraz = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const fark = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
export const nokta3 = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const kay = (p, n, d) => [p[0] + n[0] * d, p[1] + n[1] * d, p[2] + n[2] * d];
export const ayna = (p) => [-p[0], p[1], p[2]];
export const yonMat = (p, n) => new THREE.Matrix4().compose(new THREE.Vector3(...p), new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), new THREE.Vector3(...n).normalize()), new THREE.Vector3(1, 1, 1));

// Kırık çizgiyi taşmayan yumuşak eğriye çevirir (Hermite, eğimler parça boyuyla ölçekli)
export function yumusakHat(nok, n) {
  if (nok.length < 3) return nok; const c = [], bo = nok[0].length, u = (i) => Math.hypot(...nok[i + 1].map((q, k) => q - nok[i][k])), di = [...Array(bo).keys()];
  const eg = (i) => { const a = nok[Math.max(0, i - 1)], b = nok[Math.min(nok.length - 1, i + 1)], l = (i > 0 ? u(i - 1) : 0) + (i < nok.length - 1 ? u(i) : 0) || 1; return di.map((k) => (b[k] - a[k]) / l); };
  for (let i = 0; i < nok.length - 1; i++) { const p = nok[i], q = nok[i + 1], l = u(i), a = eg(i), b = eg(i + 1), k = l > 0.025 ? n : 2; for (let j = 0; j < k; j++) { const t = j / k, t2 = t * t, t3 = t2 * t, h0 = 2 * t3 - 3 * t2 + 1, h1 = t3 - 2 * t2 + t, h2 = 3 * t2 - 2 * t3, h3 = t3 - t2; c.push(di.map((e) => h0 * p[e] + h1 * a[e] * l + h2 * q[e] + h3 * b[e] * l)); } }
  c.push(nok[nok.length - 1]); return c;
}
// (u, v) kırık çizgisi → yüzey noktaları ve normalleri, düzgün aralıkla örneklenmiş
export function camHat(nok, fn, tur, L, adim = 0.02) {
  const P = [], N = [], ad = L === 2 ? adim : adim * 3.5;
  for (let i = 0; i < nok.length - 1; i++) {
    const [a, b] = nok[i], [c, d] = nok[i + 1], n = Math.max(1, Math.round(Math.hypot(c - a, d - b) / ad));
    for (let k = i ? 1 : 0; k <= n; k++) { const p = fn(a + (c - a) * k / n, b + (d - b) * k / n); P.push(p); N.push(normal([Math.abs(p[0]), p[1], p[2]], tur)); }
  }
  return { P, N };
}
// Yüzey üstünde şerit: çizginin a → b yanal aralığı, d kadar yukarıda; egim: ışık normali yana yatar (kıvrık sac kenarı)
export function seritUc({ P, N }, a, b, d, egim = 0, kapali = false) {
  const n = P.length, uc = []; if (n < 2) return uc; const A = [], B = [], S = [];
  for (let i = 0; i < n; i++) {
    const o = P[kapali ? (i + n - 1) % n : Math.max(0, i - 1)], q = P[kapali ? (i + 1) % n : Math.min(n - 1, i + 1)], s = birim(capraz(fark(q, o), N[i])), m = N[i];
    A.push(P[i].map((v, k) => v + s[k] * a + m[k] * d)); B.push(P[i].map((v, k) => v + s[k] * b + m[k] * d)); S.push(egim ? birim(m.map((v, k) => v + s[k] * egim)) : m);
  }
  for (let i = 0; i < (kapali ? n : n - 1); i++) { const j = (i + 1) % n; uc.push(...dogru([A[i], A[j], B[j]], [S[i], S[j], S[j]]), ...dogru([A[i], B[j], B[i]], [S[i], S[j], S[i]])); }
  return uc;
}
// Üçgenin sarımını normaline uydurur
export function dogru(p, n) {
  const c = capraz(fark(p[1], p[0]), fark(p[2], p[0])); if (Math.hypot(...c) < 1e-12) return [];
  return [c[0] * (n[0][0] + n[1][0] + n[2][0]) + c[1] * (n[0][1] + n[1][1] + n[2][1]) + c[2] * (n[0][2] + n[1][2] + n[2][2]) >= 0 ? { p, n, t: 0 } : { p: [p[0], p[2], p[1]], n: [n[0], n[2], n[1]], t: 0 }];
}
// Sac aralığı: koyu oluk, iki yanında kıvrık sac kenarı (siyah boyada çizgiyi bu kenarın ışığı gösterir)
export function derz(boya, ayr, hat, { L, gen = 0.0034, yan = 0, kenar = '#ffffff', kapali = false, tek = 0 } = {}) {
  if (hat.P.length < 2) return; const g = gen / 2;
  ayr.ayar('#030304', M.SIYAH); yaz(ayr, seritUc(hat, -g, g, L === 2 ? 0.0011 : 0.0024, 0, kapali), { yan });
  if (L < 2) return; boya.ayar(kenar, [0, 0]);
  if (tek <= 0) yaz(boya, seritUc(hat, -g - 0.0017, -g, 0.0009, 0.85, kapali), { yan });
  if (tek >= 0) yaz(boya, seritUc(hat, g, g + 0.0017, 0.0009, -0.85, kapali), { yan });
}

// Eğimli kenarlı kabartma (h > 0) ya da çökertme (h < 0): bölge kenarından w içeride tam yüksekliğe varır. Dönen: { kenar, orta }
export function pahli(parca, F, h, w, ince) {
  const orta = parca.kes((p) => F(p) + w, ince), e = 0.0015; orta.sadele(); parca.sadele();
  const tegetEgim = (p, n) => { const g = [0, 1, 2].map((i) => { const a = [...p], b = [...p]; a[i] += e; b[i] -= e; return F(a) - F(b); }), d = nokta3(g, n), t = g.map((q, i) => q - d * n[i]), l = Math.hypot(...t); return l < 1e-9 ? null : t.map((q) => q / l); };
  const kenar = parca.uc.map((T) => { const n = [], p = T.p.map((q, i) => { const m = T.n[i], t = tegetEgim(q, m); n.push(t ? birim(m.map((v, k) => v + t[k] * h / w)) : m); return kay(q, m, h * Math.min(1, Math.max(0, -F(q) / w))); }); return { p, n, t: T.t }; });
  const duz = orta.kaydir(h);
  return { kenar, orta: duz };
}
// Parçanın ışık normallerini, köşenin fn(p) kadar kaydırılmış yerindeki yüzey normaliyle değiştirir (keskin kırığın iki yanı)
export function normalYenile(sac, fn) { for (const T of sac.uc) for (let i = 0; i < 3; i++) { const q = fn(T.p[i], T.t); if (q) T.n[i] = normal(q, T.t); } return sac; }

// Kesit süpürme: P(i, j) → nokta; i: yol, j: kesit. keskin: köşesi sivri kalacak kesit noktaları. bak: açık yüzeyde dış yön
export function orgu(n, m, P, { kapali = false, keskin = [], bak = null, bas = false, son = false } = {}) {
  const G = []; for (let i = 0; i < n; i++) { const s = []; for (let j = 0; j < m; j++) s.push(P(i, j)); G.push(s); }
  const kk = new Set(keskin === true ? [...Array(m).keys()] : keskin), J = (j) => (kapali ? (j + m) % m : Math.max(0, Math.min(m - 1, j))), I = (i) => Math.max(0, Math.min(n - 1, i)), uc = [], son2 = kapali ? m : m - 1;
  const nor = (i, j, y) => { const u = fark(G[I(i + 1)][J(j)], G[I(i - 1)][J(j)]), k = kk.has(J(j)), v = fark(G[I(i)][J(k && y < 0 ? j : j + 1)], G[I(i)][J(k && y > 0 ? j : j - 1)]); return birim(capraz(u, v)); };
  let yon = 0;
  for (let i = 0; i < n; i++) { const o = [0, 1, 2].map((e) => G[i].reduce((a, p) => a + p[e], 0) / m); for (let j = 0; j < son2; j++) { const a = nor(i, j, 1), b = bak ?? fark([0, 1, 2].map((e) => (G[i][j][e] + G[i][J(j + 1)][e]) / 2), o); yon += nokta3(a, b); } }
  const s = yon < 0 ? -1 : 1, N = (i, j, y) => { const q = nor(i, j, y); return s < 0 ? [-q[0], -q[1], -q[2]] : q; };
  for (let i = 0; i < n - 1; i++) for (let j = 0; j < son2; j++) {
    const k = J(j + 1), a = G[i][j], b = G[i + 1][j], c = G[i + 1][k], d = G[i][k], A = N(i, j, 1), B = N(i + 1, j, 1), C = N(i + 1, k, -1), D = N(i, k, -1);
    uc.push(...dogru([a, b, c], [A, B, C]), ...dogru([a, c, d], [A, C, D]));
  }
  for (const [ac, i, q] of [[bas, 0, 1], [son, n - 1, n - 2]]) if (ac) { // uç kapağı
    const o = [0, 1, 2].map((e) => G[i].reduce((a, p) => a + p[e], 0) / m), w = [0, 1, 2].map((e) => G[q].reduce((a, p) => a + p[e], 0) / m), nn = birim(fark(o, w));
    for (let j = 0; j < son2; j++) uc.push(...dogru([o, G[i][j], G[i][J(j + 1)]], [nn, nn, nn]));
  }
  return uc;
}
// Düz çubuklardan ağ: her parça A → B, yüzey normaline göre üçgen kesitli (üst ve alt yüzü eğik, önü ince)
export function cubuk(uc, A, B, na, nb, w, on, der, L) {
  const s = birim(capraz(fark(B, A), na)), q = (P, n, a, d) => [P[0] + s[0] * a + n[0] * d, P[1] + s[1] * a + n[1] * d, P[2] + s[2] * a + n[2] * d];
  const a1 = q(A, na, on, 0), a2 = q(A, na, -on, 0), b1 = q(B, nb, on, 0), b2 = q(B, nb, -on, 0);
  uc.push(...dogru([a1, b1, b2], [na, nb, nb]), ...dogru([a1, b2, a2], [na, nb, na])); if (L < 2) return;
  for (const k of [1, -1]) { const x = k > 0 ? a1 : a2, y = k > 0 ? b1 : b2, u = q(A, na, k * w, -der), v = q(B, nb, k * w, -der), m = birim(na.map((c, i) => c * (w - on) + s[i] * k * der)); uc.push(...dogru([x, y, v], [m, m, m]), ...dogru([x, v, u], [m, m, m])); }
}
// Bölge içinde kalan kısmı bulur: F(u, v) < pay olan aralık
function kirp(F, a, b, pay) {
  const f = (t) => F(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t) + pay, A = f(0) < 0, B = f(1) < 0; if (!A && !B) return null; if (A && B) return [a, b];
  let lo = 0, hi = 1; for (let i = 0; i < 16; i++) { const m = (lo + hi) / 2; if ((f(m) < 0) === A) lo = m; else hi = m; } const t = (lo + hi) / 2, c = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
  return A ? [a, c] : [c, b];
}
// Yatık altıgen petek. F: bölgenin (u, v) uzaklığı; yer(u, v) → { p, n }; en: göz genişliği (uçtan uca), boy: göz yüksekliği
export function petek(F, yer, { u0, u1, v0, v1, en, boy, w = 0.0026, on = 0.0011, der = 0.008, pay = 0, kay: ky = 0, L }) {
  const uc = [], adim = en * 0.75, yari = en * 0.25, i0 = Math.floor(u0 / adim) - 1, i1 = Math.ceil(u1 / adim) + 1, j0 = Math.floor(v0 / boy) - 1, j1 = Math.ceil(v1 / boy) + 1;
  const ek = (a, b) => { const k = kirp(F, a, b, pay); if (!k) return; const A = yer(...k[0]), B = yer(...k[1]); cubuk(uc, A.p, B.p, A.n, B.n, w, on, der, L); };
  for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) { // gözün üst kenarı ve sağdaki iki eğik kenarı
    const cx = i * adim + ky, cy = (j + (i & 1 ? 0.5 : 0)) * boy, S = [cx + yari, cy + boy / 2], T = [cx + en / 2, cy], A = [cx + yari, cy - boy / 2];
    ek([cx - yari, cy + boy / 2], S); ek(S, T); ek(T, A);
  }
  return uc;
}
// Zincir sırası: bir aşağı bir yukarı kayan yassı altıgenler
export function zincir(F, yer, { u0, u1, v, adim, h, kayma, pah: ph = 0.010, w = 0.0024, on = 0.0010, der = 0.010, pay = 0, L }) {
  const uc = [], n = Math.ceil((u1 - u0) / adim) + 1;
  for (let i = -n; i <= n; i++) {
    const c = i * adim, y = v + (i & 1 ? -kayma : kayma), a = adim / 2 + ph * 0.55, K1 = [[c - a, y], [c - a + ph, y + h], [c + a - ph, y + h], [c + a, y], [c + a - ph, y - h], [c - a + ph, y - h]];
    if (c + a < u0 || c - a > u1) continue;
    for (let k = 0; k < 6; k++) { const q = kirp(F, K1[k], K1[(k + 1) % 6], pay); if (!q) continue; const A = yer(...q[0]), B = yer(...q[1]); cubuk(uc, A.p, B.p, A.n, B.n, w, on, der, L); }
  }
  return uc;
}
export { Sac, yaz, M, K };
