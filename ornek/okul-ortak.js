// Okul yapılarının ortak çizim parçaları: 24 derslikli Milli Eğitim tip projesinin gövdesi, taş merdiven, kemer, kampüs teli, kulübe, kapı rampası. Örgü ve cephe: tutak-ortak.js.
//   mebGovde(B, K): Tutak Anadolu Lisesi (tutak-lise.js) ile Ağrı Dağı Anadolu Lisesi (merkez-agridagi.js) aynı tip yapıdır; renkler, zemin kotu ve giriş K'den gelir.
import { cerceve, dunya, yuz, yuzler, pano, duvarlar, kirma, izgara, camKapi, parca, cokgen, tekPencere, uz, ara, TIP, uzakDuvar } from './tutak-ortak.js';

const UST = [0, 1, 0], ALT = [0, -1, 0];
export const terslik = (W) => { const O = W(0, 0); return (x, z) => { const dx = x - O[0], dz = z - O[1]; return [dx * W.U[0] + dz * W.U[1], dx * W.V[0] + dz * W.V[1]]; }; };

// ================= 24 derslikli tip yapı =================
// yapının dış çizgisi (yerel u, v), önden başlayıp dolanır; üçüncü değer o noktadan başlayan kenarın pencere düzeni. Ön yüz +v
export const MEB_CIZGI = [
  [-30.7, 4], [-24, 4], [-24, 5.2, 'cikma'], [-18.4, 5.2, 'donus'], [-18.4, 1.9, 'dar'], [-12.6, 1.9], [-12.6, 3.2, 'orta'], [12, 3.2], [12, 1.4, 'kule'], [18.9, 1.4, 'ic'], [18.9, 11.7, 'cikma'], [24.4, 11.7], [24.4, 10.2],
  [29.7, 10.2, 'uzun'], [29.7, -20.2], [22.5, -20.2], [22.5, -23.2, 'arka'], [15.8, -23.2, 'iki'], [15.8, -15.2], [12.4, -15.2], [12.4, -16.7, 'orta'], [-12.6, -16.7], [-12.6, -14.5], [-16.3, -14.5, 'iki'], [-16.3, -21.7, 'arka'], [-23.2, -21.7], [-23.2, -18.2], [-30.7, -18.2, 'uzun'],
];
export const MEB_H = 16, MEB_KH = 3.17;
// K: { W, P taban (dünya), y0, renk: { duvar, dam, sacak, tas, kat (kulenin rengi), silme }, bant: [[y0, y1, renk]] duvarın renkli kuşakları, silme: [[y0, y1]], sove(h), tasUst taş subasmanın yerden boyu, bodY bodrum penceresinin altı, kanat geniş pencerelerin göz boyu, giris(F, y): ön orta cephenin kapıları, on: [s0, s1] kapıların kapladığı yer (pencere yok) }
export function mebGovde(B, K) {
  const { W, y0, renk: R } = K, H = MEB_H, KH = MEB_KH, y = (h) => y0 + h, L = duvarlar(B, K.P, y0, H, R.duvar, { borusuz: true }), pen = { kat: 5, kh: KH, w: 1.35, h: 1.5, alt: 0.75, stil: 1, sove: R.sove ?? '#efe9df' }, bant = (F, a, b, k, koyu) => camKapi(B, F, a, b, y(k * KH + 0.62), y(k * KH + 2.3), { kanat: K.kanat ?? 0.92, cerceve: koyu ? R.cikma ?? '#5a4a44' : '#eeede8', o: 0.05 });
  L.forEach((F) => { const g = Math.max(...[0, 0.5, 1].map((s) => { const p = F.P(F.L * s, 0); return B.Y(p[0], p[2]); }));
    for (const [a, b, r] of K.bant) pano(B, F, 0, F.L, y(a), y(b), r, 0.012); parca(B, F, 0, F.L, Math.min(y0, g) - 1, Math.max(y(0.6), g + (K.tasUst ?? 0.4)), R.tas, 0.045, K.tasTip);
    if (!B.mobil && F.L > 3) for (const [a, b] of K.silme) parca(B, F, 0, F.L, y(a), y(b), R.silme, 0.03); });
  // pencere düzenleri; 0. sıra bodrumdur: yalnız ön orta bölümde küçük pencere
  const tur = (ad) => L.filter((F, i) => MEB_CIZGI[i][2] === ad); // i. kenar i. noktadan başlar
  tur('orta').forEach((F, on) => { izgara(B, F, { ...pen, n: 10, P: 2.4, pay: (F.L - 24) / 2, atla: (s, k) => !k || (k === 1 && (on ? Math.abs(s - F.L / 2) < 1.5 : s > K.on[0] && s < K.on[1])) }); });
  K.giris(tur('orta')[0], y);
  { const F = tur('orta')[1], s = F.L / 2; camKapi(B, F, s - 0.9, s + 0.9, y(1.35), y(3.6), { cerceve: '#d9d8d2' }); const p = F.P(s, 0, 0.8); B.kutu(p[0], p[2], 1.6, 0.8, y(3.8), y(3.98), R.sacak, { U: F.d, alt: true }); }
  for (const F of tur('ic')) { izgara(B, F, { ...pen, n: 4, P: 2.1, pay: 0.55, atla: (s, k) => !k }); for (let k = 1; k < 5; k++) bant(F, F.L - 0.98, F.L - 0.04, k, k === 1); }
  for (const F of tur('donus')) for (let k = 1; k < 5; k++) bant(F, 0.04, 0.98, k, k === 1);
  for (const F of tur('cikma')) for (let k = 1; k < 5; k++) bant(F, 0.06, F.L - 0.06, k, k === 1); { const F = tur('cikma')[0]; for (const s of [2, 3.6]) tekPencere(B, F, s, y(K.bodY ?? 1.7), 0.5, 0.45, { stil: 1 }); }
  for (const F of tur('arka')) for (let k = 1; k < 5; k++) bant(F, 0.9, F.L - 0.9, k);
  for (const F of tur('uzun')) { const n = Math.round(F.L / 3.35); izgara(B, F, { ...pen, n, P: F.L / n, pay: 0, w: 1.7, atla: (s, k) => !k }); } for (const F of tur('iki')) izgara(B, F, { ...pen, n: 2, P: F.L / 2, pay: 0, atla: (s, k) => !k });
  // merdiven sahanlıklarının dar pencereleri: katların yarı kotunda
  for (const [ad, S, N] of [['dar', [1.2, 2.75, 4.3], [2.1, 5.2, 8.25, 11.2]], ['kule', [0.75, 2.2, 3.65], [2.8, 5.9, 8.95, 11.75, 14.4]]]) for (const F of tur(ad)) for (const h of N) for (const s of S) tekPencere(B, F, s, y(h), 0.55, 1.15, { stil: 1, sove: K.sove(h) });
  { const p = L[13], s = 21; camKapi(B, p, s - 1, s + 1, y(1.1), y(3.4), { cerceve: '#d9d8d2' }); const q = p.P(s, 0, 1.6); B.kutu(q[0], q[2], 3.6, 1.6, B.Y(q[0], q[2]) - 0.6, y(1.1), '#a9a59b', { U: p.d }); B.engel.push([...[p.P(s - 3.6, 0, 1.6), p.P(s + 3.6, 0, 1.6)].flatMap((v) => [v[0], v[2]]), 1.6]); parca(B, yuz(...[p.P(s - 3.6, 0, 3.2), p.P(s + 3.6, 0, 3.2)].map((v) => [v[0], v[2]])), 0, 7.2, y(1.05), y(2), '#ece7dc', 0.02); } // yan giriş
  // kule: çatıdan taşan merdiven bölümü
  { const r = [12, -9, 18.9, 1.4], P = dunya(W, r); yuzler(P).forEach((F) => parca(B, F, 0, F.L, y(H - 0.3), y(H + 2.1), R.kat, 0)); kirma(B, W, r, y(H + 2.1), 0.8, 1.5, R.dam, R.sacak); }
  // çatılar: hepsi aynı eğimde, geniş koyu saçaklı; kol çatıları orta çatıya girer
  [[-24, -14.5, 20, 1.9], [-12.6, -16.7, 12, 3.2], [-30.7, -18.2, -18.4, 4], [-24, -21.7, -16.3, 5.2], [18.9, -20.2, 29.7, 10.2], [18.9, -2, 24.4, 11.7], [15.8, -23.2, 22.5, -8]].forEach((r, i) => kirma(B, W, r, y(H + i * 0.012), 0.9, (Math.min(r[2] - r[0], r[3] - r[1]) / 2 + 0.9) * 0.34, R.dam, R.sacak));
  return { L, tur, y };
}

// yüzün s0 ucundaki dişli köşe taşı şeridi; yon: şeridin yürüdüğü taraf (1 ya da -1)
export function disliKose(B, F, s0, yon, alt, ust, renk, { en = 0.24, dis = 0.16, adim = 0.76, o = 0.035 } = {}) { const k = (a, b, h0, h1) => parca(B, F, Math.min(s0 + yon * a, s0 + yon * b), Math.max(s0 + yon * a, s0 + yon * b), h0, h1, renk, o); k(0, en, alt, ust); if (!B.mobil) for (let h = alt; h < ust - adim / 2; h += adim) k(en, en + dis, h, h + adim / 2); }
export const disKose = (a, b) => a.d[0] * b.d[1] - a.d[1] * b.d[0] < 0; // ardışık iki yüzün köşesi dışa mı dönük
export const boyda = (F, p) => (p[0] - F.a[0]) * F.d[0] + (p[1] - F.a[1]) * F.d[1]; // dünya noktasının yüz boyunca yeri

// ================= merdiven, teras, korkuluk =================
// yürünen yüzey: [u0, v0, u1, v1] alanında sabit kot ya da (u, v) → kot
export function yuruAlan(B, W, [u0, v0, u1, v1], kot) {
  const t = terslik(W), f = (x, z) => { const [u, v] = t(x, z); return u > u0 && u < u1 && v > v0 && v < v1 ? (typeof kot === 'number' ? kot : kot(u, v)) : null; }; f.yer = [];
  for (let u = u0 + Math.min(4, (u1 - u0) / 2); u < u1; u += 8) for (let v = v0 + Math.min(4, (v1 - v0) / 2); v < v1; v += 8) f.yer.push(W(u, v)); B.yuru.push(f);
}
// v0'dan +v'ye inen basamaklar; son alnı 'alt' kotuna oturur. { uc, n } döndürür
export function merdiven(B, W, { u0, u1, v0, ust, alt, bas = 0.3, h = 0.165, renk = ['#8f9494', '#878c8d'], alin = '#6c7274' }) {
  const n = Math.max(1, Math.round((ust - alt) / h)), d = (ust - alt) / n, q = (u, v, y) => { const w = W(u, v); return [w[0], y, w[1]]; }, Vp = [W.V[0], 0, W.V[1]];
  for (let i = 0; i < n; i++) { const a = v0 + i * bas, y1 = ust - d * i, y2 = y1 - d; if (i) B.A.cok([q(u0, a - bas, y1), q(u1, a - bas, y1), q(u1, a, y1), q(u0, a, y1)], renk[i & 1], UST); B.A.cok([q(u0, a, i === n - 1 ? y2 - 0.3 : y2), q(u1, a, i === n - 1 ? y2 - 0.3 : y2), q(u1, a, y1), q(u0, a, y1)], alin, Vp); }
  const uc = v0 + (n - 1) * bas; if (n > 1) yuruAlan(B, W, [u0, v0, u1, uc], (u, v) => ust - d * Math.min(n - 1, Math.ceil((v - v0) / bas))); return { uc, n };
}
// v–y düzlemindeki dışbükey çokgeni u0..u1 boyunca uzatır (merdiven yanı, eğik korkuluk, kalkan)
export function prizma(B, W, N, u0, u1, renk, { tip = TIP.SIVA, ust = renk, alt = false } = {}) {
  const q = (u, [v, y]) => { const w = W(u, v); return [w[0], y, w[1]]; }, m = N.reduce((t, p) => [t[0] + p[0] / N.length, t[1] + p[1] / N.length], [0, 0]);
  cokgen(B, N.map((p) => q(u0, p)), renk, [-W.U[0], 0, -W.U[1]], tip); cokgen(B, N.map((p) => q(u1, p)), renk, [W.U[0], 0, W.U[1]], tip);
  N.forEach((a, i) => { const b = N[(i + 1) % N.length]; let e = [b[1] - a[1], a[0] - b[0]]; const o = [(a[0] + b[0]) / 2 - m[0], (a[1] + b[1]) / 2 - m[1]]; if (e[0] * o[0] + e[1] * o[1] < 0) e = [-e[0], -e[1]]; const l = Math.hypot(...e) || 1; if (e[1] / l < -0.7 && !alt) return; cokgen(B, [q(u0, a), q(u1, a), q(u1, b), q(u0, b)], e[1] / l > 0.5 ? ust : renk, [(W.V[0] * e[0]) / l, e[1] / l, (W.V[1] * e[0]) / l], tip); });
}
// demir korkuluk: P [x, y, z] noktaları (y ayak kotu)
export function korkuluk(B, P, { h = 0.95, renk = '#2f3234', adim = 1.4, bar = [0.5, 0.95], engel = true } = {}) {
  for (let i = 1; i < P.length; i++) { const a = P[i - 1], b = P[i], l = Math.hypot(b[0] - a[0], b[2] - a[2]), n = Math.max(1, Math.round(l / (B.mobil ? adim * 2.5 : adim))), d = [(b[0] - a[0]) / l, (b[2] - a[2]) / l]; if (engel) B.engel.push([a[0], a[2], b[0], b[2], 0.08]);
    for (let k = 0; k <= n; k++) { const p = ara(a, b, k / n); B.kutu(p[0], p[2], 0.025, 0.025, p[1] - 0.02, p[1] + h, renk, { U: d, ust: false }); }
    for (const t of B.mobil ? bar.slice(-1) : bar) for (const s of [-1, 1]) B.A.cok([[a[0], a[1] + t * h - 0.05, a[2]], [b[0], b[1] + t * h - 0.05, b[2]], [b[0], b[1] + t * h, b[2]], [a[0], a[1] + t * h, a[2]]], renk, [-d[1] * s, 0, d[0] * s]); }
}

// ================= kemer =================
// kemerli açıklığın köşeleri [s, y]: sol alt, sağ alt, sağ üzengiden tepeye, sol üzengiye. yk üzengi kotu, r kemerin yüksekliği; sivri: iki merkezli; omuz: yuvarlak omuzdan tepeye düz çıkan basık sivri kemerin omuz yarıçapı
export function kemer(s0, s1, y0, yk, r, { sivri = false, omuz = 0, n = 6 } = {}) {
  if (omuz) { const w = (s1 - s0) / 2, m = (s0 + s1) / 2, c = w - omuz, am = Math.asin(omuz / Math.hypot(r, c)) + Math.atan2(c, r), K = Array.from({ length: n }, (_, i) => { const a = (am * i) / (n - 1); return [c + omuz * Math.cos(a), omuz * Math.sin(a)]; }); K.push([0, r]); return [[s0, y0], [s1, y0], ...K.map(([x, y]) => [m + x, yk + y]), ...K.slice(0, -1).reverse().map(([x, y]) => [m - x, yk + y])]; }
  const w = (s1 - s0) / 2, m = (s0 + s1) / 2, R = (w * w + r * r) / (2 * w), am = Math.asin(Math.min(1, r / R)), K = Array.from({ length: n + 1 }, (_, i) => { const a = sivri ? (am * i) / n : (Math.PI * i) / (2 * n); return sivri ? [w - R + R * Math.cos(a), R * Math.sin(a)] : [w * Math.cos(a), r * Math.sin(a)]; }); K[n] = [0, r];
  return [[s0, y0], [s1, y0], ...K.map(([x, y]) => [m + x, yk + y]), ...K.slice(0, -1).reverse().map(([x, y]) => [m - x, yk + y])];
}
const dokulu = (N, tip) => ({ kod: (i) => [0, N[i][0], tip, 0, N[i][1] - N.y0] }); // taş ve sac dokusu yüz üstünde kaymadan sürsün
export const kemerDolu = (B, F, N, renk, o = 0.05, tip = TIP.SIVA) => { N.y0 = Math.min(...N.map((p) => p[1])) - 0.6; cokgen(B, N.map(([s, y]) => F.P(s, y, o)), renk, F.n, tip, dokulu(N, tip)); };
// S [s0, s1] × [y0, y1] düzleminde kemerli delik bırakan yüz
export function kemerDelik(B, F, [s0, s1], [y0, y1], N, renk, { o = 0, tip = TIP.SIVA } = {}) {
  const E = N.slice(2), a = N[0][0], b = N[1][0]; if (a > s0 + 0.01) parca(B, F, s0, a, y0, y1, renk, o, tip); if (s1 > b + 0.01) parca(B, F, b, s1, y0, y1, renk, o, tip);
  for (let i = 1; i < E.length; i++) { const p = E[i - 1], q = E[i]; if (p[0] - q[0] > 1e-3) { const K = [q, p, [p[0], y1], [q[0], y1]]; K.y0 = y0 - 0.5; cokgen(B, K.map(([a, b]) => F.P(a, b, o)), renk, F.n, tip, dokulu(K, tip)); } }
}
// kemerin iç yüzü (o1'den o0'a derinlik); alt kenar açık
export function kemerIc(B, F, N, o0, o1, renk, tip = TIP.SIVA) { const E = [...N.slice(1), N[0]], m = [(N[0][0] + N[1][0]) / 2, N[2][1]]; for (let i = 1; i < E.length; i++) { const p = E[i - 1], q = E[i], c = [m[0] - (p[0] + q[0]) / 2, m[1] - (p[1] + q[1]) / 2], dik = Math.abs(p[0] - q[0]) < 1e-3; cokgen(B, [F.P(...p, o0), F.P(...p, o1), F.P(...q, o1), F.P(...q, o0)], renk, dik ? [F.d[0] * c[0], 0, F.d[1] * c[0]] : [F.d[0] * c[0], c[1], F.d[1] * c[0]], tip); } }
// kemerin çevresinde en genişliğinde kabarık şerit: N ile aynı kemerin dıştan büyüğü arası
export function kemerSerit(B, F, N, en, renk, o = 0.08, { alt = true, tip = TIP.SIVA } = {}) { const m = (N[0][0] + N[1][0]) / 2, E = N.slice(1).concat([N[0]]), tepe = Math.max(...N.map((p) => p[1])), yk = N[2][1], w = (N[1][0] - N[0][0]) / 2, D = E.map(([s, y], i) => (i === 0 || i === E.length - 1 ? [s + Math.sign(s - m) * en, y] : [m + (s - m) * (1 + en / w), yk + (y - yk) * (1 + (en * 1.15) / Math.max(0.1, tepe - yk))])); for (let i = alt ? 1 : 2; i < E.length - (alt ? 0 : 1); i++) cokgen(B, [E[i - 1], D[i - 1], D[i], E[i]].map(([s, y]) => F.P(s, y, o)), renk, F.n, tip); }

// ================= kampüs çevresi =================
// taş ya da sıvalı alçak duvar üstünde demir parmaklık; P dünya noktaları. ayak: { adim, yari, h, renk } duvar ayakları
export function tel(B, P, { duvar = '#cdc3b2', ust = '#ddd5c7', dh = 0.55, kal = 0.28, h = 1.75, demir = '#3f4a47', ayak = null, adim = 3, ince = true } = {}) {
  for (let i = 1; i < P.length; i++) { const a = P[i - 1], b = P[i], l = uz(a, b), n = Math.max(1, Math.round(l / (B.mobil ? adim * 3 : adim))), d = [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; B.duvar(a, b, dh, kal, duvar, { ust });
    for (let k = 0; k < n; k++) { const p = ara(a, b, k / n), q = ara(a, b, (k + 1) / n), yp = B.Y(...p), yq = B.Y(...q); if (h > dh) { if (ayak) B.kutu(...p, ayak.yari, ayak.yari, yp - 0.2, yp + ayak.h, ayak.renk, { U: d }); else B.kutu(...p, 0.04, 0.04, yp + dh - 0.1, yp + h, demir, { U: d, ust: false });
      for (const t of B.mobil ? [h - 0.15] : [dh + 0.2, (dh + h) / 2, h - 0.1]) for (const s of [-1, 1]) B.A.cok([[p[0], yp + t, p[1]], [q[0], yq + t, q[1]], [q[0], yq + t + 0.05, q[1]], [p[0], yp + t + 0.05, p[1]]], demir, [-d[1] * s, 0, d[0] * s]);
      if (ince && !B.mobil) for (let c = 1; c < 8; c++) { const w = ara(p, q, c / 8), yw = B.Y(...w); for (const s of [-1, 1]) B.A.cok([[w[0] - d[0] * 0.015, yw + dh, w[1] - d[1] * 0.015], [w[0] + d[0] * 0.015, yw + dh, w[1] + d[1] * 0.015], [w[0] + d[0] * 0.015, yw + h, w[1] + d[1] * 0.015], [w[0] - d[0] * 0.015, yw + h, w[1] - d[1] * 0.015]], demir, [-d[1] * s, 0, d[0] * s]); } } }
    if (ayak) B.kutu(...b, ayak.yari, ayak.yari, B.Y(...b) - 0.2, B.Y(...b) + ayak.h, ayak.renk, { U: d }); }
}
// açık duran demir kapı kanadı: a menteşe, b uç
export function kanat(B, a, b, { h = 1.7, demir = '#3f4a47' } = {}) { const M = B.mobil ? B.A : B.M, F = yuz(a, b), y = B.Y(...a), n = Math.max(3, Math.round(F.L / (B.mobil ? 0.9 : 0.3))); for (let i = 0; i <= n; i++) { const p = F.P((F.L * i) / n, 0); B.kutu(p[0], p[2], 0.018, 0.018, y + 0.1, y + h, demir, { U: F.d, ust: false, G: M }); } for (const t of [0.1, h * 0.55, h - 0.06]) { const m = F.P(F.L / 2, 0); B.kutu(m[0], m[2], F.L / 2, 0.028, y + t, y + t + 0.07, demir, { U: F.d, G: M }); } B.engel.push([...a, ...b, 0.1]); }
// giriş kulübesi: r yerel dikdörtgen; pencere: camlı yüzler, kapi: kapının yüzü (tutak-ortak.js yüz sırası)
export function kulube(B, W, r, { duvar = '#e4d7bf', dam = '#9c4d48', sacak = '#573a39', h = 2.7, tasma = 0.55, yuk = 0.9, pencere = [0, 1], kapi = 3 } = {}) {
  const P = dunya(W, r), y0 = Math.max(...P.map((q) => B.Y(...q))) + 0.1, L = duvarlar(B, P, y0, h, duvar, { borusuz: true }); kirma(B, W, r, y0 + h, tasma, yuk, dam, sacak); for (const i of pencere) camKapi(B, L[i], 0.35, L[i].L - 0.35, y0 + 0.95, y0 + 2.15, { cerceve: '#eeede8', kanat: 0.75 }); camKapi(B, L[kapi], L[kapi].L / 2 - 0.45, L[kapi].L / 2 + 0.45, y0, y0 + 2.1); return L;
}
// yolun bittiği yerden avluya inen beton rampa: servis yolu araziden 0,4 m yüksek çizilir (sahne.js YOL_PAY), araba kenara çarpmasın.
//   W: +v dışarıya, yola bakan çerçeve; u0..u1 genişlik, va yolun son noktası, vo yuvarlak ucunun bittiği yer, vb avludaki uç
const EG = 3.3; // yan eğim: 1 m düşü 3,3 m'de
export function rampa(B, W, [u0, u1, va, vo, vb], yuk = 0.4, renk = '#74767a') {
  const n = B.mobil ? 2 : 5, S = [va, ...Array.from({ length: n + 1 }, (_, i) => vo + ((vb - vo) * i) / n)], h = (v) => 0.012 + (yuk - 0.022) * Math.min(1, (v - vb) / (vo - vb)), q = (u, v, e) => { const w = W(u, v); return [w[0], B.Y(...w) + e, w[1]]; }, t = terslik(W);
  for (let i = 0; i <= n; i++) { const a = S[i], b = S[i + 1]; B.A.cok([q(u0, a, h(a)), q(u1, a, h(a)), q(u1, b, h(b)), q(u0, b, h(b))], renk, UST); for (const [u, s] of [[u0, -1], [u1, 1]]) B.A.cok([q(u + s * EG * h(a), a, 0.004), q(u + s * EG * h(b), b, 0.004), q(u, b, h(b)), q(u, a, h(a))], '#77756f', UST); } // yanları da eğimli: araba yandan girip çıkabilsin
  yuruAlan(B, W, [u0 - EG * yuk, vb, u1 + EG * yuk, va], (u, v) => { const w = W(u, v), y = h(v) - Math.max(0, u0 - u, u - u1) / EG; return y > 0 ? B.Y(...w) + y : null; });
}

// küçük ladin fidanı: üst üste üç koni
export function ladin(B, [x, z], h) { const y = B.Y(x, z), m = B.mobil ? 5 : 9; B.boru([x, y - 0.1, z], [x, y + h * 0.3, z], 0.05, '#5b4636', { m: 4 }); for (const [a, b, r, c] of [[0.12, 0.58, 0.3, '#2f4f35'], [0.36, 0.8, 0.22, '#36593b'], [0.6, 1, 0.14, '#3e6442']]) { B.boru([x, y + h * a, z], [x, y + h * b, z], h * r, c, { m, r2: 0 }); } }

// ================= Merkez verisi =================
export const merkezMi = (sehir) => Array.isArray(sehir?.binalar) && !!sehir.yollar?.some((y) => y.ad === 'Hanibaba Bulvarı');
export const doguMi = (sehir) => Array.isArray(sehir?.binalar) && !!sehir.yollar?.some((y) => y.ad === 'Rıfkı Başkaya Cd.'); // Doğubayazıt'ın verisi mi (merkezMi gibi)
export const patnosMi = (sehir) => Array.isArray(sehir?.binalar) && !!sehir.yollar?.some((y) => y.ad === 'Mahmut Sürer Caddesi'); // Patnos'un verisi mi
export const yuvarla = (P) => P.flat().map((v) => Math.round(v * 100) / 100);
// yeni yol; ilk noktası var olan bir yolun üstündeyse o yola aynı düğüm konur (yol tarifi ve trafik yalnız ortak düğümde döner)
// kose: iki yolun arasındaki köşelerin yuvarlatma yarıçapı (araba dönerken yoldan düşmesin); kapı ayağı yakınsa küçük verilir, 0: yok
export function yolEkle(sehir, P, g, s = 'servis', { kose = 4 } = {}) {
  const p = yuvarla(P); let en = null; for (const y of sehir.yollar) for (let i = 2; i < y.p.length; i += 2) { const [a, b, c, d] = y.p.slice(i - 2, i + 2), l = (c - a) ** 2 + (d - b) ** 2, t = l ? Math.max(0, Math.min(1, ((p[0] - a) * (c - a) + (p[1] - b) * (d - b)) / l)) : 0, q = [a + (c - a) * t, b + (d - b) * t], m = Math.hypot(p[0] - q[0], p[1] - q[1]); if (m < (en?.m ?? 2.5)) en = { m, y, i, q, a: [a, b], c: [c, d] }; }
  if (en) { const uc = [en.a, en.c].find((k) => uz(k, en.q) < 1.5), q = uc ?? yuvarla([en.q]); if (!uc) en.y.p.splice(en.i, 0, ...q); p.splice(0, 2, ...q);
    if (kose) { const birim = (x, z) => { const l = Math.hypot(x, z); return [x / l, z / l]; }, e = birim(en.c[0] - en.a[0], en.c[1] - en.a[1]), d = birim(p[2] - p[0], p[3] - p[1]), t = -e[1] * d[0] + e[0] * d[1], n = t < 0 ? [e[1], -e[0]] : [-e[1], e[0]]; // n: var olan yoldan yeni yolun tarafına
      if (Math.abs(t) > 0.45) for (const y of [-1, 1]) { const m = [-d[1] * y, d[0] * y], a = en.y.g / 2 + kose, b = g / 2 + kose, D = n[0] * m[1] - n[1] * m[0], C = [q[0] + (a * m[1] - b * n[1]) / D, q[1] + (b * n[0] - a * m[0]) / D], a0 = Math.atan2(-n[1], -n[0]); let da = Math.atan2(-m[1], -m[0]) - a0; da -= Math.round(da / (2 * Math.PI)) * 2 * Math.PI;
        (sehir.yolDolgu ??= []).push({ s, g: 3, p: yuvarla(Array.from({ length: 9 }, (_, i) => [C[0] + (kose + 1.5) * Math.cos(a0 + (da * i) / 8), C[1] + (kose + 1.5) * Math.sin(a0 + (da * i) / 8)])), dolgu: 1, okul: 1 }); } } }
  sehir.yollar.push({ s, g, k: 0, p, ad: '', kampus: 1 });
}
// kampüsün sokak çitinin dibinde kalan eski mahalle duvarını keser: kampüse 'pay' metreden yakın parça silinir, duvarın gerisi durur (iki duvar üst üste, kapının önü kapalı kalıyordu)
export function duvarKes(sehir, bos, pay = 1.6) {
  const H = Array.from({ length: 16 }, (_, i) => [pay * Math.cos((i * Math.PI) / 8), pay * Math.sin((i * Math.PI) / 8)]), uzakta = uzakDuvar(sehir), yakin = (x, z) => { if (bos(x, z)) return true; for (const [a, b] of H) if (bos(x + a, z + b)) return true; return false; }; let n = 0; if (!sehir.mahalleDuvar) return 0;
  sehir.mahalleDuvar = sehir.mahalleDuvar.flatMap((w) => { if (uzakta(w)) return [w]; const d = w.p ?? w, p = Array.isArray(d[0]) ? d : Array.from({ length: d.length / 2 }, (_, i) => [d[i * 2], d[i * 2 + 1]]), L = [[]]; let kesik = false;
    p.forEach((b, i) => { const a = p[i - 1] ?? b, m = Math.max(1, Math.ceil(uz(a, b))); for (let k = i ? 1 : m; k <= m; k++) { const q = [a[0] + ((b[0] - a[0]) * k) / m, a[1] + ((b[1] - a[1]) * k) / m]; if (yakin(...q)) { kesik = true; if (L.at(-1).length) L.push([]); } else L.at(-1).push([q, k === m]); } });
    if (!kesik) return [w]; n++; return L.filter((q) => q.length > 1).map((q) => { const r = q.filter(([, kose], i) => kose || !i || i === q.length - 1).map(([v]) => v), y = Array.isArray(d[0]) ? r : yuvarla(r); return w.p ? { ...w, p: y } : y; }); });
  return n;
}
// yol çizgisinden zemin boyası çokgeni
export function seritCokgen(P, g) { const n = P.map((q, i) => { const a = P[Math.max(0, i - 1)], b = P[Math.min(P.length - 1, i + 1)], l = uz(a, b); return [-(b[1] - a[1]) / l, (b[0] - a[0]) / l]; }); return [...P.map((q, i) => [q[0] + (n[i][0] * g) / 2, q[1] + (n[i][1] * g) / 2]), ...P.map((q, i) => [q[0] - (n[i][0] * g) / 2, q[1] - (n[i][1] * g) / 2]).reverse()]; }
// iki doğrunun arasına yarıçapı r olan yay: köşe C, gelinen A, gidilen D
export function yay(A, C, D, r, n = 6) { const a = uz(C, A), d = uz(C, D), p = [(A[0] - C[0]) / a, (A[1] - C[1]) / a], q = [(D[0] - C[0]) / d, (D[1] - C[1]) / d], ac = Math.acos(p[0] * q[0] + p[1] * q[1]), t = r / Math.tan(ac / 2), m = [p[0] + q[0], p[1] + q[1]], ml = Math.hypot(...m), O = [C[0] + (m[0] / ml) * (r / Math.sin(ac / 2)), C[1] + (m[1] / ml) * (r / Math.sin(ac / 2))], a0 = Math.atan2(C[1] + p[1] * t - O[1], C[0] + p[0] * t - O[0]); let da = Math.atan2(C[1] + q[1] * t - O[1], C[0] + q[0] * t - O[0]) - a0; da -= Math.round(da / (2 * Math.PI)) * 2 * Math.PI; return Array.from({ length: n + 1 }, (_, i) => [O[0] + r * Math.cos(a0 + (da * i) / n), O[1] + r * Math.sin(a0 + (da * i) / n)]); }
