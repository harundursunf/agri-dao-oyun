// Ağrı Caddesi göbeğinin adası, bölme adaları, levhaları ve sokak donatısı; istasyonun videodaki kırmızı beyaz saçak kuşağı, totemi, fiyat tablosu, tüp kafesi (marka yazılmaz).
// Kaynak: v03 (damdan; ada: iki kademeli açık taş bordür, şimşir topları, çalılık, ortada üç kollu direk ve beyaz tel fıskiye süsü), 2022 sürüş videosu (bölme adalarının sarı siyah bordürü, ardıçlar, levhalar, turuncu kapı, taş duvar).
// TAHMİN: levhaların yarım metresi, istasyon köşesindeki donatının tam yeri, fiyat tablosunun yazıları. Yeni ışık yok: lambalar gece paletinden parlar.
import { uz, ara, sirala, yuz, cerceve, dunya, parca, TIP } from './tutak-ortak.js';
import { yazi, dolgu } from './tutak-levha.js';
import { SOGUK, SICAK } from './eleskirt-ortak.js';
import { tel, kanat, rampa } from './okul-ortak.js';
import { C, R, kutup, MEDYAN, BOLME, adaCokgen, RB, ISTASYON, ISTASYON_YUK } from './gobek-veri.js';
import { etekCiz, sahaCiz, UST_KOT, YOL } from './gobek-doseme.js';

const UST = [0, 1, 0], ALT = [0, -1, 0], rast = (i, t = 0) => { const v = Math.sin(i * 127.1 + t * 311.7) * 43758.5453; return v - Math.floor(v); }, sec = (L, i, t = 0) => L[Math.floor(rast(i, t) * L.length) % L.length];
const birim = (a, b) => { const l = uz(a, b) || 1; return [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; };
// p'de duran, n yönüne bakan w enindeki yüz
export const bakan = (p, n, w) => { const l = Math.hypot(...n), d = [n[1] / l, -n[0] / l]; return yuz([p[0] - (d[0] * w) / 2, p[1] - (d[1] * w) / 2], [p[0] + (d[0] * w) / 2, p[1] + (d[1] * w) / 2]); };
// yuvarlak çalı: tabanı düz, yüzü pütürlü yarım küre (yari: yatay yarıçap, h: boy)
export function kume(B, [x, y, z], yari, h, renk, no, { alt = 0.12, duz = false } = {}) { // duz: budanmış top, pürüzsüz ve tek renk
  const m = duz ? (B.mobil ? 7 : 12) : B.mobil ? 6 : 9, k = B.mobil ? 2 : 4, q = (i, j) => { const a = ((i % m) / m) * 2 * Math.PI + no, e = (j / k) * (Math.PI / 2), g = duz || j === k ? 1 : 0.86 + 0.28 * rast((i % m) * 7 + j * 3, no); return [x + Math.cos(a) * Math.cos(e) * yari * g * (j ? 1 : 0.86), y + (j ? Math.sin(e) * h * g : -alt), z + Math.sin(a) * Math.cos(e) * yari * g * (j ? 1 : 0.86)]; }, n = (p) => { const v = [(p[0] - x) / yari, Math.max(0.05, (p[1] - y) / h + 0.15), (p[2] - z) / yari], l = Math.hypot(...v) || 1; return v.map((e) => e / l); };
  for (let j = 0; j < k; j++) for (let i = 0; i < m; i++) { const N = j === k - 1 ? [q(i, j), q(i + 1, j), q(i, k)] : [q(i, j), q(i + 1, j), q(i + 1, j + 1), q(i, j + 1)], o = N.map(n); B.A.cok(N, duz ? sec(renk, no) : sec(renk, i * 5 + j * 11, no), o[0].map((v, e) => v + o[1][e]), { nk: o }); }
}
// kümenin yüzünden çıkan sivri dallar: ardıç, budanmamış çalı
function dal(B, [x, y, z], yari, h, renk, no, n, { boy = 0.42, kal = 0.075, dik = 0.35 } = {}) { for (let i = 0; i < n; i++) { const a = i * 2.39996 + no, e = Math.asin(Math.min(1, 0.08 + 0.92 * ((i + 0.5) / n))), c = Math.cos(e), v = [Math.cos(a) * c, Math.sin(e), Math.sin(a) * c], t = 0.7 + 0.6 * rast(i, no + 3), p = [x + v[0] * yari * 0.78, y + v[1] * h * 0.78, z + v[2] * yari * 0.78], l = Math.hypot(v[0], v[1] + dik, v[2]); B.boru(p, [p[0] + (v[0] / l) * boy * t, p[1] + ((v[1] + dik) / l) * boy * t, p[2] + (v[2] / l) * boy * t], kal * (0.8 + 0.5 * rast(i, no)), sec(renk, i, no + 1), { m: 3, r2: 0 }); } }
// çam: koyu çekirdek, çevresinde kat kat sarkan dallar
export function camAgaci(B, [x, z], h, r, no = 1) {
  const y0 = B.Y(x, z), kat = B.mobil ? 6 : 17, m = B.mobil ? 6 : 12, R = ['#2c4630', '#345036', '#27402b', '#3d5a3c', '#30492f']; B.boru([x, y0 - 0.1, z], [x, y0 + h * 0.3, z], 0.12, '#5b4636', { m: 5 }); B.boru([x, y0 + h * 0.05, z], [x, y0 + h * 0.99, z], r * 0.6, '#1d2f20', { m: B.mobil ? 6 : 9, r2: 0 });
  for (let k = 0; k < kat; k++) { const t = k / kat, y = y0 + h * (0.09 + 0.87 * t), e = r * (1 - t) ** 0.9 * (0.86 + 0.3 * rast(k, no)) + 0.1;
    for (let i = 0; i < m; i++) { const a = ((i + (k % 2) * 0.5 + 0.35 * rast(i, k + no)) / m) * 2 * Math.PI, l = e * (0.78 + 0.4 * rast(i * 3, k + no)), c = Math.cos(a), s = Math.sin(a), w = l * (B.mobil ? 0.42 : 0.25) + 0.04, o = l * 0.55, d = l * (0.3 + 0.22 * rast(i, k * 3 + no)), N = [[x, y + (h * 0.3) / kat, z], [x + c * o - s * w, y - d * 0.32, z + s * o + c * w], [x + c * l, y - d, z + s * l], [x + c * o + s * w, y - d * 0.32, z + s * o - c * w]]; B.A.cok(N, sec(R, i + k * 5, no), UST); if (!B.mobil) B.A.cok(N, '#213624', ALT); } }
  B.engel.push([x, z, x + 0.01, z, 0.25]);
}
const direk = (B, [x, z], y0, h, r = 0.035, renk = '#a4aaad') => B.boru([x, y0 - 0.1, z], [x, y0 + h, z], r, renk, { m: B.mobil ? 4 : 6, uc: !B.mobil });
// yuvarlak, üçgen levha: n yönüne bakar; [açı] köşeleri
const cokLevha = (B, F, y, K, renk, o) => B.A.cok(K.map(([a, b]) => F.P(F.L / 2 + a, y + b, o)), renk, F.n), cember = (r, n) => sirala(n, (i) => [r * Math.cos((i / n) * 2 * Math.PI), r * Math.sin((i / n) * 2 * Math.PI)]);
const arkasi = (B, F, y, K) => B.A.cok(K.map(([a, b]) => F.P(F.L / 2 + a, y + b, 0.02)), '#8b9094', F.n.map((v) => -v));
const yolVer = (B, F, y) => { const u = (r) => [[-0.866 * r, 0.5 * r], [0, -r], [0.866 * r, 0.5 * r]]; cokLevha(B, F, y, u(0.52), '#c22a2a', 0.04); cokLevha(B, F, y, u(0.33), '#efeeea', 0.045); arkasi(B, F, y, u(0.52)); };
const sagdan = (B, F, y) => { const n = B.mobil ? 8 : 16; cokLevha(B, F, y, cember(0.34, n), '#eceeef', 0.04); cokLevha(B, F, y, cember(0.31, n), '#1b56ad', 0.045); const w = (a, b) => [(a - b) * 0.707, (-a - b) * 0.707]; cokLevha(B, F, y, [w(-0.22, -0.045), w(0.04, -0.045), w(0.04, 0.045), w(-0.22, 0.045)], '#f4f5f6', 0.05); cokLevha(B, F, y, [w(0.02, -0.15), w(0.24, 0), w(0.02, 0.15)], '#f4f5f6', 0.05); arkasi(B, F, y, cember(0.34, n)); };

// ================= orta ada =================
function orta(B) {
  const n = B.mobil ? 24 : 56, Y = B.Y(...C) + YOL, p = (r, i, h) => { const a = (i / n) * 2 * Math.PI, x = C[0] + r * Math.cos(a), z = C[1] + r * Math.sin(a); return [x, Math.max(B.Y(x, z) + YOL, Y - 0.2) + h, z]; }, yon = (i, s = 1) => { const a = ((i + 0.5) / n) * 2 * Math.PI; return [s * Math.cos(a), 0, s * Math.sin(a)]; };
  const TAS = ['#d8d0c3', '#cfc6b8', '#ded7cb', '#c9c0b2'], KOYU = ['#b9ae9f', '#c1b7a8', '#b1a797'], TOP = ['#6d5b45', '#75634b', '#655440'];
  for (let i = 0; i < n; i++) { const q = (r0, h0, r1, h1, renk, dis) => B.A.cok([p(r0, i, h0), p(r0, i + 1, h0), p(r1, i + 1, h1), p(r1, i, h1)], renk, dis);
    q(R.ada, -0.1, R.ada - 0.04, 0.25, sec(TAS, i, 1), yon(i)); q(R.ada - 0.04, 0.25, R.yatak + 0.02, 0.27, sec(TAS, i, 2), UST); // alt kademe
    q(R.yatak + 0.02, 0.25, R.yatak, 0.55, sec(KOYU, i, 3), yon(i)); q(R.yatak, 0.55, R.yatak - 0.34, 0.55, sec(TAS, i, 4), UST); q(R.yatak - 0.34, 0.4, R.yatak - 0.34, 0.55, KOYU[0], yon(i, -1)); // üst kademe
    q(R.yatak - 0.34, 0.47, 2.7, 0.72, sec(TOP, i, 5), UST); B.A.cok([p(2.7, i, 0.72), p(2.7, i + 1, 0.72), [C[0], Y + 0.82, C[1]]], sec(TOP, i, 6), UST); }
  B.engel.push([C[0], C[1], C[0] + 0.01, C[1], R.ada - 0.15]);
  // şimşir topları, ortada kahverengi yeşil çalılık (yapraklı ağaççıklar: gobek-veri.js mahalleAgac)
  const T = B.mobil ? 9 : 13; for (let k = 0; k < T; k++) { const a = (k / T) * 360 + 9, q = kutup(a, 4.42); kume(B, [q[0], Y + 0.52, q[1]], 0.34, 0.6, ['#6f7736', '#7a8140', '#666e31', '#83844a'], k + 1, { duz: true }); }
  const L = B.mobil ? [[0, 0, 1.5, 0.95], [2.1, 40, 1.35, 0.8], [2.1, 130, 1.4, 0.85], [2.1, 220, 1.3, 0.8], [2.1, 310, 1.4, 0.85]] : [[0.4, 10, 1.25, 1], [1.5, 60, 1.05, 0.85], [1.6, 130, 1.1, 0.9], [1.5, 205, 1, 0.82], [1.6, 285, 1.1, 0.9], [1.5, 345, 1, 0.8], ...sirala(10, (i) => [2.95 + 0.25 * rast(i, 3), i * 36 + 12 * rast(i, 4), 0.72 + 0.26 * rast(i, 5), 0.5 + 0.28 * rast(i, 6)])];
  const CALI = ['#55552f', '#5f5a35', '#4d5230', '#676039', '#515a31']; L.forEach(([r, a, y, h], k) => { const q = kutup(a, r), p = [q[0], Y + 0.72, q[1]]; kume(B, p, y * 0.92, h * 0.55, ['#4a4b2c', '#4f4d2f', '#45492b'], k + 20); dal(B, p, y * 0.92, h * 0.6, CALI, k + 20, B.mobil ? 8 : 26, { boy: 0.3, kal: 0.03, dik: 1.1 }); });
  const [x, z] = C, G = B.mobil ? B.A : B.M, y = (h) => Y + h, GRI = '#b4babd', d = (a) => [Math.cos(a), Math.sin(a)];
  // direk: üç kollu armatür, tepede kamera, gövdede iki pano
  B.kutu(x, z, 0.32, 0.32, y(0.5), y(1.05), '#bfb9ac'); B.boru([x, y(1), z], [x, y(6.2), z], 0.105, GRI, { G, r2: 0.09 }); B.boru([x, y(6.2), z], [x, y(11.3), z], 0.08, GRI, { G, r2: 0.055 });
  for (const a of [0.45, 0.45 + 2.094, 0.45 + 4.189]) { const [c, s] = d(a), q = (r, h) => [x + c * r, y(h), z + s * r]; B.boru(q(0, 10.75), q(1.75, 11.02), 0.034, GRI, { G, m: 5 }); const [hx, hy, hz] = q(2.02, 11.02); B.kutu(hx, hz, 0.36, 0.13, hy - 0.05, hy + 0.05, '#7d858a', { U: [c, s] }); B.A.cok([[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([u, v]) => [hx + c * u * 0.3 - s * v * 0.1, hy - 0.056, hz + s * u * 0.3 + c * v * 0.1]), '#f2f5f8', ALT, { gece: [SOGUK, 1] }); B.lamba.push([hx, hy, hz]); }
  B.boru([x, y(11.3), z], [x, y(11.55), z], 0.13, '#dfe3e5', { m: 6, r2: 0.09, uc: true }); B.kutu(x + 0.18, z, 0.13, 0.17, y(7.4), y(8.05), '#d9dcdc'); B.kutu(x - 0.17, z + 0.02, 0.1, 0.15, y(6.5), y(6.95), '#cfd3d4'); if (!B.mobil) { B.boru([x, y(7), z], [x + 0.5, y(7.12), z + 0.35], 0.022, GRI, { m: 4 }); B.boru([x + 0.5, y(6.92), z + 0.35], [x + 0.5, y(7.14), z + 0.35], 0.08, '#e6e8e9', { m: 6, uc: true }); }
  // beyaz tel fıskiye: çan biçimli dikey teller, üstünde içe kıvrılan yaylar; gece soğuk beyaz ışık zinciri
  const m = B.mobil ? 8 : 14, W = { m: 3, gece: [SOGUK, 0.85] }, TEL = '#eef0f0', yer = (a, P) => P.map(([r, h]) => [x + Math.cos(a) * r, y(h), z + Math.sin(a) * r]), ciz = (Q, r) => { for (let i = 1; i < Q.length; i++) B.boru(Q[i - 1], Q[i], r, TEL, W); };
  for (let k = 0; k < m; k++) { const a = (k / m) * 2 * Math.PI; ciz(yer(a, B.mobil ? [[0.1, 4.5], [0.75, 5], [1.18, 4.2], [1.24, 2.2]] : [[0.1, 4.45], [0.42, 4.86], [0.82, 4.92], [1.1, 4.55], [1.22, 3.8], [1.25, 2.2]]), 0.016); if (!B.mobil && k % 2) ciz(yer(a, [[0.09, 4.7], [0.3, 5.3], [0.62, 5.5], [0.86, 5.25], [0.84, 5]]), 0.014); }
  for (const [h, r] of [[2.2, 1.25], [3.8, 1.22]]) { const e = B.mobil ? 8 : 16; for (let k = 0; k < e; k++) ciz([yer((k / e) * 2 * Math.PI, [[r, h]])[0], yer(((k + 1) / e) * 2 * Math.PI, [[r, h]])[0]], 0.014); }
}

// ================= bölme adaları =================
function bolme(B, K, { ust = '#8f8779', blok = B.mobil ? 2.4 : 0.95, no = 1 }) {
  const D = adaCokgen(K, 0), I = adaCokgen(K, -0.19), N = []; for (let i = 0; i < D.length; i++) { const j = (i + 1) % D.length, n = Math.max(1, Math.round(uz(D[i], D[j]) / blok)); for (let k = 0; k < n; k++) N.push([ara(D[i], D[j], k / n), ara(I[i], I[j], k / n)]); }
  const kot = ([x, z], h) => [x, B.Y(x, z) + YOL + h, z], m = N.length, [a, b] = K.P, d = birim(a, b), sari = ['#b8934a', '#a98a48', '#bf9c55'], kara = ['#5b5a58', '#656360', '#535351'];
  N.forEach(([p, q], i) => { const [p1, q1] = N[(i + 1) % m], l = uz(p, p1); if (l < 1e-3) return; const n = [(p1[1] - p[1]) / l, 0, -(p1[0] - p[0]) / l], c = [(p[0] + p1[0]) / 2, (p[1] + p1[1]) / 2], t = (c[0] - a[0]) * d[0] + (c[1] - a[1]) * d[1], e = [c[0] - a[0] - d[0] * t, c[1] - a[1] - d[1] * t], L = uz(a, b), dis = t < 0 ? [-d[0], 0, -d[1]] : t > L ? [d[0], 0, d[1]] : [e[0], 0, e[1]]; const renk = sec(i % 2 ? kara : sari, i, no); // boyası aşınmış bloklar
    B.A.cok([kot(p, -0.1), kot(p1, -0.1), kot(p1, 0.22), kot(p, 0.22)], renk, n[0] * dis[0] + n[2] * dis[2] < 0 ? n.map((v) => -v) : n); B.A.cok([kot(p, 0.22), kot(p1, 0.22), kot(q1, 0.22), kot(q, 0.22)], renk, UST); });
  const L = uz(a, b), s = Math.max(2, Math.round(L / (B.mobil ? 8 : 3))), w = (t) => K.w0 + (K.w1 - K.w0) * t - 0.19, q = (t, y) => { const c = ara(a, b, t); return kot([c[0] - d[1] * w(t) * y, c[1] + d[0] * w(t) * y], 0.19); }; for (let i = 0; i < s; i++) B.A.cok([q(i / s, -1), q((i + 1) / s, -1), q((i + 1) / s, 1), q(i / s, 1)], ust, UST);
  B.A.cok(adaCokgen(K, -0.19).slice(0, 7).map((p) => kot(p, 0.19)), ust, UST); // yuvarlak ucun içi
  for (let i = 0; i < 4; i++) { const p = ara(a, b, i / 4), r = ara(a, b, (i + 1) / 4); B.engel.push([...p, ...r, K.w0 + (K.w1 - K.w0) * ((i + 0.6) / 4) - 0.05]); }
}
const ARDIC = ['#4a5d43', '#55684a', '#43563f', '#5f7253'];
function ardic(B, q, r, no) { const y = B.Y(...q) + YOL + 0.18; kume(B, [q[0], y, q[1]], r * 0.8, r * 0.72, ['#3c4d37', '#42533c'], no); dal(B, [q[0], y, q[1]], r * 0.85, r * 0.75, ARDIC, no, B.mobil ? 40 : 130, { boy: r * 0.5, kal: r * 0.062 }); if (!B.mobil) for (let k = 0; k < 3; k++) { const a = k * 2.1 + no, p = [q[0] + Math.cos(a) * r * 0.55, y, q[1] + Math.sin(a) * r * 0.55]; dal(B, p, r * 0.5, r * (0.5 + 0.2 * rast(k, no)), ARDIC, no + k + 7, 48, { boy: r * 0.36, kal: r * 0.052 }); } }
export const LEV = { liste: [] };

function bolmeler(B) {
  bolme(B, MEDYAN, { no: 2 }); bolme(B, BOLME, { no: 5 });
  const M = (t, y = 0) => { const [a, b] = MEDYAN.P, d = birim(a, b), c = ara(a, b, t); return [c[0] - d[1] * y, c[1] + d[0] * y]; }, S = (t) => ara(...BOLME.P, t), yk = (q) => B.Y(...q) + YOL + 0.2;
  ardic(B, M(0.93), 0.95, 1); ardic(B, S(0.3), 0.62, 4); ardic(B, S(0.86), 0.85, 6); if (!B.mobil) ardic(B, S(0.62), 0.6, 8);
  { const q = M(0.76), y = yk(q); B.kutu(...q, 0.55, 0.42, y - 0.1, y + 0.62, '#b8b1a3', { ustRenk: '#6d5b45' }); kume(B, [q[0], y + 0.6, q[1]], 0.42, 0.4, ARDIC, 31); } // beton çiçeklik
  // batı adasının göbeğe bakan ucu: kamyon giremez, altında kırmızı ve mavi yazılı levha
  { const q = M(1.01), y = yk(q), F = bakan(q, [1, 0.05], 0.62); direk(B, q, y, 3.05); LEV.liste.push({ F, s: [0, 0.62], y: [y + 1.35, y + 3], o: 0.045, px: [96, 256], ciz: (g, w, h) => { dolgu(g, '#eceae6', 0, 0, w, 100); g.lineWidth = 9; g.strokeStyle = '#c02a2a'; g.beginPath(); g.arc(w / 2, 50, 38, 0, 7); g.stroke(); dolgu(g, '#1c1d1f', 26, 40, 28, 20); dolgu(g, '#1c1d1f', 56, 46, 14, 14); dolgu(g, '#b92b2b', 0, 104, w, 54); yazi(g, 'KAMYON', w / 2, 121, 20, '#fff'); yazi(g, 'GİREMEZ', w / 2, 143, 20, '#fff'); dolgu(g, '#1f58a8', 0, 162, w, 94); yazi(g, 'ŞEHİR', w / 2, 192, 22, '#fff'); yazi(g, 'MERKEZİ', w / 2, 224, 22, '#fff'); } }); B.A.cok([F.P(0, y + 1.35, 0.02), F.P(0.62, y + 1.35, 0.02), F.P(0.62, y + 3, 0.02), F.P(0, y + 3, 0.02)], '#8b9094', F.n.map((v) => -v)); }
  { const q = M(0.02), y = yk(q); direk(B, q, y, 2.4); sagdan(B, bakan(q, [-1, 0.03], 0.7), y + 2.05); }
  { const [a, b] = BOLME.P, d = birim(a, b), g = S(0.05), y = yk(g), F = bakan(g, [-d[0], -d[1]], 0.7), e = S(0.97), ye = yk(e); direk(B, g, y, 2.4); sagdan(B, F, y + 2.05); for (let i = 0; i < 4; i++) cokLevha(B, F, y + 1.2 + i * 0.13, [[-0.2, 0], [0.2, 0.09], [0.2, 0.22], [-0.2, 0.13]], i % 2 ? '#24262a' : '#e2b824', 0.04); direk(B, e, ye, 2.45); yolVer(B, bakan(e, [-d[0], -d[1]], 1), ye + 2.1); }
  // kuş evi: koyu direğin tepesinde sıra pencereli küçük ev
  { const q = S(0.47), y = yk(q), W = cerceve(q, 40.2), K = '#3c3128'; direk(B, q, y, 4.5, 0.055, K); B.kutu(...q, 0.52, 0.34, y + 4.5, y + 5.15, '#4a3c30', { U: W.U, alt: true }); const c = (u, v, h) => { const w = W(u, v); return [w[0], y + h, w[1]]; }; for (const s of [-1, 1]) B.A.cok([c(-0.64, 0.46 * s, 5.13), c(0.64, 0.46 * s, 5.13), c(0.64, 0, 5.42), c(-0.64, 0, 5.42)], '#33291f', UST); if (!B.mobil) for (const s of [-1, 1]) for (let k = 0; k < 8; k++) { const u = -0.36 + (k % 4) * 0.24, h = k < 4 ? 4.62 : 4.88; B.A.cok([c(u - 0.07, 0.345 * s, h), c(u + 0.07, 0.345 * s, h), c(u + 0.07, 0.345 * s, h + 0.17), c(u - 0.07, 0.345 * s, h + 0.17)], '#d8d5cc', [W.V[0] * s, 0, W.V[1] * s]); } }
}

// ================= yol çizgileri: silik yol ver kesikleri =================
function cizgiler(B, yolY) {
  const DIS = R.hat + R.en / 2, q = (a, r) => { const p = kutup(a, r); return [p[0], yolY(...p) + 0.035, p[1]]; };
  for (const [a0, a1] of [[186, 199], [42.5, 58.5], [-55, -33]]) { const n = B.mobil ? 4 : 8; for (let k = 0; k < n; k++) { if (rast(k, a0) < 0.12) continue; const s = a0 + ((a1 - a0) * (k + 0.2)) / n, e = a0 + ((a1 - a0) * (k + 0.78)) / n; B.A.cok([q(s, DIS - 0.15), q(e, DIS - 0.15), q(e, DIS + 0.25), q(s, DIS + 0.25)], sec(['#a8a59b', '#b9b6ab', '#9a978e'], k, a0), UST); } }
}

// ================= taş duvar, kapı, çit =================
function tasDuvar(B, a, b, h, { kal = 0.36, renk = '#8f867a', ust = '#b4ada0', alt = 0.6, adim = B.mobil ? 10 : 5 } = {}) { // yüzleri örme taş; araziyi izler
  const L = uz(a, b), n = Math.max(1, Math.round(L / adim)), d = birim(a, b); for (let i = 0; i < n; i++) { const p = ara(a, b, i / n), q = ara(a, b, (i + 1) / n), y = (B.Y(...p) + B.Y(...q)) / 2; for (const s of [-1, 1]) { const o = [(-d[1] * kal * s) / 2, (d[0] * kal * s) / 2], F = s > 0 ? yuz([p[0] + o[0], p[1] + o[1]], [q[0] + o[0], q[1] + o[1]]) : yuz([q[0] + o[0], q[1] + o[1]], [p[0] + o[0], p[1] + o[1]]); parca(B, F, 0, F.L, y - alt, y + h, renk, 0, TIP.TAS); }
    const m = ara(p, q, 0.5); B.kutu(...m, uz(p, q) / 2 + 0.02, kal / 2 + 0.05, y + h, y + h + 0.09, ust, { U: d }); } B.engel.push([...a, ...b, kal / 2]);
}
function kuzeyKenar(B) {
  const z = -3131.35, h = UST_KOT + 0.62; tasDuvar(B, [-4199.6, -3131.25], [-4152.6, z], h); tasDuvar(B, [-4144.4, z], [-4127.3, z - 0.05], h);
  const parmak = (a, b) => { const n = Math.round(uz(a, b) / (B.mobil ? 6 : 2.6)); for (let k = 0; k <= n; k++) { const p = ara(a, b, k / n), y = B.Y(...p); B.kutu(...p, 0.03, 0.03, y + h, y + h + 1.15, '#4a4f50', { ust: false }); if (!k) continue; const e = ara(a, b, (k - 1) / n), ye = B.Y(...e); for (const t of [0.55, 1.1]) for (const s of [-1, 1]) B.A.cok([[e[0], ye + h + t, e[1]], [p[0], y + h + t, p[1]], [p[0], y + h + t + 0.045, p[1]], [e[0], ye + h + t + 0.045, e[1]]], '#4a4f50', [0, 0, s]); } }; parmak([-4199.4, -3131.25], [-4153, z]); parmak([-4144, z], [-4127.6, z - 0.05]);
  // turuncu kapı ve avluya inen rampa
  const T = ['#c4622f', '#b4572a'], W = cerceve([-4148.5, z], 0); for (const u of [-3.75, 3.75]) { const p = W(u, 0), y = B.Y(...p); B.kutu(...p, 0.36, 0.36, y - 0.4, y + UST_KOT + 1.5, T[0], { ustRenk: '#d9d2c4' }); B.engel.push([...p, p[0] + 0.01, p[1], 0.4]); } rampa(B, W, [-3.35, 3.35, 0.25, -0.1, -5], UST_KOT, '#948d81'); kanat(B, W(-3.35, -0.3), W(-3.9, -3.7), { h: 1.75, demir: T[1] }); kanat(B, W(3.35, -0.3), W(3.9, -3.7), { h: 1.75, demir: T[1] });
  // beyaz panolar, posta kutusu, çöp konteyneri
  for (const [x, zz, a, b, hh, r] of [[-4142.9, -3130.6, 0.4, 0.24, 1.35, '#d3d2cb'], [-4141.6, -3130.65, 0.28, 0.2, 1.05, '#c8c8c2'], [-4120.6, -3130.9, 0.3, 0.22, 1.2, '#c9c5b8']]) { const y = B.Y(x, zz) + UST_KOT; B.kutu(x, zz, a + 0.05, b + 0.05, y - 0.05, y + 0.14, '#a9a498'); B.kutu(x, zz, a, b, y + 0.14, y + hh, r, { ustRenk: '#b9b8b2' }); B.engel.push([x - a, zz, x + a, zz, b]); }
}
function guneyKenar(B) {
  // koyu parmaklıklı alçak duvar: kaldırımın arka çizgisi (büfenin önü açık)
  const T = { duvar: '#8a8378', ust: '#a8a194', dh: UST_KOT + 0.42, kal: 0.24, h: UST_KOT + 1.5, demir: '#2f3437', adim: 2.4 }; tel(B, [RB(-16.4, 13.15), RB(-9.5, 12.95), RB(2.7, 12.85)], T); tel(B, [RB(7.3, 12.85), RB(27.8, 12.85)], T);
  // ağaç çukurları: biri boş, yanında toprak yığını
  for (const [u, v, bos] of [[-5.5, 7.7], [1, 7.7], [7.2, 7.7], [13.4, 9.1, 1], [19.4, 7.7], [25.2, 7.7]]) { const p = RB(u, v), y = B.Y(...p) + UST_KOT; for (const [a, b, c, d] of [[0, -0.6, 0.66, 0.07], [0, 0.6, 0.66, 0.07], [-0.6, 0, 0.07, 0.53], [0.6, 0, 0.07, 0.53]]) B.kutu(...RB(u + a, v + b), c, d, y - 0.05, y + 0.06, '#b7b0a2', { U: RB.U }); B.A.cok([[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([s, t]) => { const w = RB(u + s * 0.55, v + t * 0.55); return [w[0], y + 0.02, w[1]]; }), '#5a4938', UST); if (bos) kume(B, [...(() => { const w = RB(u + 1.5, v + 0.3); return [w[0], y, w[1]]; })()], 0.62, 0.26, ['#8a7459', '#7d6950', '#93805f'], 40); }
  // çöp kutuları, beton saksı, park yasak levhası
  for (const [u, v] of [[-2.4, 12.1], [16.5, 12.1]]) { const p = RB(u, v), y = B.Y(...p) + UST_KOT; for (const s of [-0.3, 0.3]) B.boru([RB(u + s, v)[0], y + 0.28, RB(u + s, v)[1]], [RB(u + s, v)[0], y + 0.92, RB(u + s, v)[1]], 0.2, '#3f6b4c', { m: B.mobil ? 5 : 8, uc: true, r2: 0.22 }); direk(B, p, y, 1.05, 0.03, '#4a4f50'); B.engel.push([...RB(u - 0.35, v), ...RB(u + 0.35, v), 0.24]); }
  { const p = RB(-9.6, 7.9), y = B.Y(...p) + UST_KOT; B.kutu(...p, 0.75, 0.45, y - 0.05, y + 0.55, '#b6afa2', { U: RB.U, ustRenk: '#6d5b45' }); kume(B, [p[0], y + 0.52, p[1]], 0.5, 0.45, ARDIC, 51); B.engel.push([...RB(-10.1, 7.9), ...RB(-9.1, 7.9), 0.5]); }
  { const p = [-4151.2, -3111.4], y = B.Y(...p) + UST_KOT, F = bakan(p, [-1, 0], 0.6); direk(B, p, y, 2.9); LEV.liste.push({ F, s: [0, 0.6], y: [y + 1.95, y + 2.85], o: 0.045, px: [96, 144], ciz: (g, w, h) => { dolgu(g, '#f0efec', 0, 0, w, h); yazi(g, 'P', w / 2, 48, 54, '#1c1d1f'); g.lineWidth = 9; g.strokeStyle = '#c02a2a'; g.beginPath(); g.arc(w / 2, 46, 37, 0, 7); g.moveTo(w / 2 - 26, 20); g.lineTo(w / 2 + 26, 72); g.stroke(); dolgu(g, '#c02a2a', 10, 94, w - 20, 38); yazi(g, 'ARAÇ ÇEKİLİR', w / 2, 113, 15, '#fff', { en: w - 26 }); } }); B.A.cok([F.P(0, y + 1.95, 0.02), F.P(0.6, y + 1.95, 0.02), F.P(0.6, y + 2.85, 0.02), F.P(0, y + 2.85, 0.02)], '#8b9094', F.n.map((v) => -v)); }
  for (const [p, n] of [[[-4138.6, -3109.6], [-1, 0.1]], [[-4101.4, -3129.1], [1, 0.05]]]) { const y = B.Y(...p) + UST_KOT; direk(B, p, y, 2.45); yolVer(B, bakan(p, n, 1), y + 2.1); }
}

// ================= akaryakıt istasyonu =================
const KIRMIZI = '#b81d2a', BEYAZ = '#ecebe7';
const kusak = (g, w, h) => { dolgu(g, KIRMIZI, 0, 0, w, h); g.fillStyle = BEYAZ; g.beginPath(); g.moveTo(0, h * 0.86); g.bezierCurveTo(w * 0.22, h * 0.95, w * 0.36, h * 0.16, w * 0.62, h * 0.12); g.lineTo(w, h * 0.12); g.lineTo(w, h * 0.42); g.bezierCurveTo(w * 0.66, h * 0.4, w * 0.4, h * 1.05, 0, h); g.fill(); dolgu(g, '#8f1520', 0, h - 3, w, 3); };
const damla = (g, x, y, r) => { g.fillStyle = BEYAZ; g.beginPath(); g.moveTo(x, y - r * 1.5); g.bezierCurveTo(x + r * 0.5, y - r * 0.6, x + r, y - r * 0.1, x + r, y + r * 0.35); g.arc(x, y + r * 0.35, r, 0, Math.PI); g.bezierCurveTo(x - r, y - r * 0.1, x - r * 0.5, y - r * 0.6, x, y - r * 1.5); g.fill(); };
const KOSE = cerceve([-4103.6, -3108.6], 90); // köşedeki alçak saksı: u güneye, v batıya (yola)
function istasyon(B, saha) {
  const W = ISTASYON, y0 = B.Y(...W(0, 0)) + ISTASYON_YUK;
  // saçağın kırmızı beyaz kuşağı (hayat.js saçağı 13,96 × 9,96 m, 4,8–5,8 m)
  dunya(W, [-7.03, -5.03, 7.03, 5.03]).forEach((a, i, P) => { const F = yuz(a, P[(i + 1) % 4]); LEV.liste.push({ F, s: [0, F.L], y: [y0 + 4.78, y0 + 5.84], o: 0, px: i % 2 ? [368, 40] : [512, 40], ciz: kusak }); });
  const K = dunya(W, [-7.03, -5.03, 7.03, 5.03]), I = dunya(W, [-6.6, -4.6, 6.6, 4.6]); K.forEach((a, i) => { const j = (i + 1) % 4, t = (q, h) => [q[0], y0 + h, q[1]]; B.A.cok([t(a, 5.84), t(K[j], 5.84), t(I[j], 5.83), t(I[i], 5.83)], '#a9a59b', UST); B.A.cok([t(a, 4.78), t(K[j], 4.78), t(I[j], 4.8), t(I[i], 4.8)], '#c9c7c0', ALT); });
  // köşede alçak koyu saksı, içinde totem, fiyat tablosu, beyaz çerçeve direkler
  const y = B.Y(...KOSE(0, 0)) + 0.65, r = [-4.4, -0.62, 4.4, 0.62]; { const P = dunya(KOSE, r); P.forEach((a, i) => { const b = P[(i + 1) % 4], F = yuz(a, b); B.A.cok([F.P(0, y - 0.5), F.P(F.L, y - 0.5), F.P(F.L, y + 0.42), F.P(0, y + 0.42)], i % 2 ? '#4d4f52' : '#56585b', F.n); }); B.A.cok(P.map((p) => [p[0], y + 0.42, p[1]]), '#6b5943', UST); B.engel.push([...KOSE(-3.8, 0), ...KOSE(3.8, 0), 0.64]); for (const [u, h] of [[-0.2, 0.5], [0.9, 0.42], [3.4, 0.45]]) { const p = [KOSE(u, 0.1)[0], y + 0.4, KOSE(u, 0.1)[1]]; kume(B, p, 0.4, h * 0.8, ['#43543c', '#4b5c41'], u + 60); dal(B, p, 0.42, h * 0.8, ARDIC, u + 60, B.mobil ? 14 : 46, { boy: 0.26, kal: 0.03 }); } }
  const pano = (u, w, y1, y2, kal, px, ciz, renk = KIRMIZI) => { const c = KOSE(u, 0), n = [0.35, 1]; for (const s of [1, -1]) { const F = bakan([c[0] + n[0] * 0.01 * s, c[1] + n[1] * 0.01 * s], [n[0] * s, n[1] * s], w); LEV.liste.push({ F, s: [0, w], y: [y1, y2], o: kal, px, ciz }); } const F = bakan(c, n, w); B.kutu(...c, w / 2 + 0.03, kal - 0.01, y1 - 0.02, y2 + 0.05, renk, { U: F.d, alt: true }); return [c, F]; };
  { const [c, F] = pano(-3.1, 1.5, y + 0.42, y + 6.7, 0.18, [112, 440], (g, w, h) => { dolgu(g, KIRMIZI, 0, 0, w, h); damla(g, w / 2, 74, 24); g.fillStyle = BEYAZ; g.beginPath(); g.moveTo(0, h * 0.52); g.bezierCurveTo(w * 0.5, h * 0.42, w * 0.95, h * 0.55, w, h * 0.74); g.lineTo(w, h * 0.86); g.bezierCurveTo(w * 0.8, h * 0.64, w * 0.4, h * 0.58, 0, h * 0.64); g.fill(); yazi(g, 'AKARYAKIT', w / 2, 142, 21, '#fff', { en: w - 12 }); yazi(g, '7/24', w / 2, h - 32, 30, '#fff'); }); B.kutu(...c, 0.6, 0.22, y - 0.2, y + 0.46, '#8b8c8c', { U: F.d }); }
  { const [c, F] = pano(2.2, 1.15, y + 0.9, y + 3.9, 0.11, [112, 256], (g, w, h) => { dolgu(g, KIRMIZI, 0, 0, w, h); damla(g, w / 2, 30, 10); yazi(g, '7/24', w / 2, h - 22, 24, '#fff'); ['BENZİN', 'MOTORİN', 'OTOGAZ'].forEach((t, i) => { const v = 56 + i * 52; dolgu(g, '#f0efeb', 7, v, w - 14, 44); yazi(g, t, w / 2, v + 11, 15, '#2a2b2d', { en: w - 24 }); dolgu(g, '#15171a', 16, v + 20, w - 32, 19); for (let k = 0; k < 4; k++) dolgu(g, i === 2 ? '#e8b53a' : '#d9473a', 24 + k * 17 + (k > 1 ? 5 : 0), v + 23, 9, 13); }); }); B.kutu(...c, 0.1, 0.1, y + 0.3, y + 0.92, '#d5d6d3', { U: F.d }); }
  if (!B.mobil) { const D = (u, h, rr) => { const p = KOSE(u, -0.25); B.boru([p[0], y + 0.3, p[1]], [p[0], y + h, p[1]], rr, '#e4e6e6', { m: 6, uc: true }); return p; }, a = D(-1.6, 3.3, 0.05), b = D(0.3, 3.3, 0.05); B.boru([a[0], y + 3.22, a[1]], [b[0], y + 3.22, b[1]], 0.05, '#e4e6e6', { m: 5 }); D(-0.7, 9.4, 0.055); }
  { const p = [-4101.9, -3104.4], yy = saha(...p) ?? y; const F = bakan(p, [-0.6, 1], 0.86); direk(B, p, yy, 1.75, 0.04, BEYAZ); LEV.liste.push({ F, s: [0, 0.86], y: [yy + 0.62, yy + 1.72], o: 0.05, px: [96, 120], ciz: (g, w, h) => { dolgu(g, KIRMIZI, 0, 0, w, h); g.fillStyle = BEYAZ; g.beginPath(); g.moveTo(14, 44); g.lineTo(50, 44); g.lineTo(50, 24); g.lineTo(84, 56); g.lineTo(50, 88); g.lineTo(50, 68); g.lineTo(14, 68); g.fill(); yazi(g, 'GİRİŞ', w / 2, 106, 18, '#fff'); } }); B.A.cok([F.P(0, yy + 0.62, 0.03), F.P(0.86, yy + 0.62, 0.03), F.P(0.86, yy + 1.72, 0.03), F.P(0, yy + 1.72, 0.03)], KIRMIZI, F.n.map((v) => -v)); B.engel.push([...p, p[0] + 0.01, p[1], 0.15]); }
  // tüp kafesi: kırmızı çerçeve, içinde iki sıra tüp
  { const T = cerceve([-4099.9, -3099.6], 58), yy = saha(-4099.9, -3099.6) ?? y, q = (u, v, h) => { const w = T(u, v); return [w[0], yy + h, w[1]]; }, D = '#c9cccb', u1 = 1.35, v1 = 0.5; for (const u of [-u1, 0, u1]) for (const v of [-v1, v1]) B.boru(q(u, v, -0.05), q(u, v, 1.6), 0.03, KIRMIZI, { m: 4 });
    for (const h of B.mobil ? [0.1, 1.58] : [0.1, 0.8, 1.58]) { for (const v of [-v1, v1]) B.boru(q(-u1, v, h), q(u1, v, h), 0.022, D, { m: 3 }); for (const u of [-u1, u1]) B.boru(q(u, -v1, h), q(u, v1, h), 0.022, D, { m: 3 }); } if (!B.mobil) for (let k = -6; k <= 6; k++) for (const v of [-v1, v1]) B.boru(q((k * u1) / 6.5, v, 0.1), q((k * u1) / 6.5, v, 1.58), 0.009, D, { m: 3 });
    B.kutu(...T(0, 0), u1 + 0.08, v1 + 0.08, yy + 1.6, yy + 1.68, KIRMIZI, { U: T.U, alt: true }); for (let k = 0; k < (B.mobil ? 4 : 7); k++) for (const v of B.mobil ? [0] : [-0.24, 0.24]) { const u = -1.12 + (k * 2.24) / (B.mobil ? 3 : 6), c = sec(['#8fb7c9', '#c9cdce', '#7c9fb4', '#d5a53a'], k, v + 2); B.boru(q(u, v, 0.05), q(u, v, 0.58), 0.145, c, { m: B.mobil ? 5 : 8 }); B.boru(q(u, v, 0.58), q(u, v, 0.72), 0.145, c, { m: B.mobil ? 5 : 8, r2: 0.05, uc: true }); } B.engel.push([...T(-0.9, 0), ...T(0.9, 0), 0.55]); }
  // kırmızı yelken bayraklar
  for (const [x, z, no] of [[-4101.2, -3101.9, 1], [-4094.2, -3090.2, 2], [-4084.2, -3087.2, 3]]) { const yy = saha(x, z) ?? y, c = [0.8, 0.6], q = (s, h) => [x + c[0] * s, yy + h, z + c[1] * s]; B.boru([x, yy, z], [x, yy + 2.9, z], 0.022, '#4a4d50', { m: 4 }); B.boru([x, yy + 2.9, z], q(0.35, 3.55), 0.016, '#4a4d50', { m: 4 }); const N = [q(0.02, 0.75), q(0.62, 0.95), q(0.74, 2.5), q(0.36, 3.55), q(0.02, 2.9)]; for (const s of [1, -1]) { B.A.cok(N.map((p) => [p[0] - c[1] * 0.008 * s, p[1], p[2] + c[0] * 0.008 * s]), no === 2 ? '#c42532' : '#d02a35', [-c[1] * s, 0, c[0] * s], { gece: [SICAK, 0.06] }); B.A.cok([q(0.03, 1.5), q(0.67, 1.75), q(0.7, 2.05), q(0.03, 1.95)].map((p) => [p[0] - c[1] * 0.014 * s, p[1], p[2] + c[0] * 0.014 * s]), '#e9e7e2', [-c[1] * s, 0, c[0] * s]); } B.kutu(x, z, 0.24, 0.24, yy - 0.05, yy + 0.09, '#3e4144'); B.engel.push([x, z, x + 0.01, z, 0.2]); }
  // arka duvar: istasyonla arkasındaki avlunun arası
  tasDuvar(B, [-4079.75, -3099.9], [-4080.6, -3115.5], 1.95, { kal: 0.22, renk: '#b9b2a4', ust: '#cbc5b8', adim: 5 });
}

export function adaCiz(B, zemin) {
  LEV.liste = []; const yolY = (x, z) => zemin.yolYuzey?.y?.(x, z) ?? B.Y(x, z) + YOL; orta(B); bolmeler(B); cizgiler(B, yolY); etekCiz(B); const saha = sahaCiz(B); istasyon(B, saha); kuzeyKenar(B); guneyKenar(B);
}
