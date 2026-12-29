// Doğubayazıt'ın bölünmüş yolları: refüjler (bordür, mevsime göre ot ve toprak), beş dönel kavşağın adası, süsleri, levhaları, direk ve fidan yerleri, kavşak öncesi uyarı bantları.
// Yer ve en uydudan, görünüş kullanıcının drone videosundan (v12, kış) gözle okundu; görüntü oyuna konmaz. TAHMİN: refüjün bombesi, bordürün yüksekliği, fidanların tek tek yeri, yön levhalarının yeri (Iğdır kavşağının doğusundaki ve batı burnundaki videodan).
//   CEVRE_YOLU: ilce.js yapı dizisi. İlk öğenin veri işlevi yolları düzeltir (cevre-yolu-veri.js), refüj kesitlerini okur (veri/cevre-yolu.json) ve direk, ağaç, çizgi yerlerini sehir'e yazar; öbürleri bölge bölge kurulur (bölge başına en çok iki çizim).
//   sehir.darRefujBos(x, z): refüjün içi (kaldırım, park, ot konmaz) · sehir.refujKot(x, z, zemin): refüjün üstü (dışında null) · sehir.yolCizik: asfaltın üstüne boya (yolayrinti.js)
import * as THREE from './lib/three.module.js';
import { AYAR } from './sahne.js';
import { doku } from './varlik.js';
import { TARLA_U } from './tarla-ortu.js';
import { tonRenk, YOL_TUR, YOL_U } from './yol-malzeme.js';
import { katiEkle } from './taslicay-yuru.js';
import { ADACIK, BURUN, cevreYolDuzelt, GOBEK, yolIzi } from './cevre-yolu-veri.js';
import { bolumKur } from './tutak-ortak.js';
import { ustGecit } from './kavsak-yapi.js';
import { boru, burunLevha, isikKol, levhaDoku, levhaKoy, LevhaOrgu, Orgu, R, SUS, yonLevha } from './cevre-yolu-sus.js';

const ADIM = 6, YUK = 0.17, B = 0.18, DIP = 0.14, TASMA = 0.05, ADA_YUK = 0.22, H = 16, BOLGE = 1500, DILIM = 640, YER_SAY = 30;
const no = (x, z) => Math.floor(x / H) * 65536 + Math.floor(z / H), r2 = (v) => Math.round(v * 100) / 100, sikis = (v, a, b) => (v < a ? a : v > b ? b : v), yum = (a, b, x) => { const t = sikis((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
let D = null; // { parca, ada, kova, bolge, zemin }

// ===== refüj parçası: kesitler en çok 6 m arayla. K: [ax, az, bx, bz] (a: doğuya/güneye akan kolun kenarı), M: köşenin içe bakan yönü, S: uzaklık, W: en =====
function parcaKur(p, ton, tonAdim) {
  const L = []; for (let i = 0; i < p.length; i += 4) { if (i) { const m = Math.max(1, Math.ceil(Math.max(Math.hypot(p[i] - p[i - 4], p[i + 1] - p[i - 3]), Math.hypot(p[i + 2] - p[i - 2], p[i + 3] - p[i - 1])) / ADIM - 1e-6)); for (let k = 1; k <= m; k++) for (let j = 0; j < 4; j++) L.push(p[i - 4 + j] + ((p[i + j] - p[i - 4 + j]) * k) / m); } else L.push(p[0], p[1], p[2], p[3]); }
  const n = L.length / 4, K = Float64Array.from(L), M = new Float64Array(n * 4), S = new Float64Array(n), W = new Float64Array(n), E = new Float64Array(n), ot = new Float32Array(n), par = new Float32Array(n);
  for (let i = 0; i < n; i++) { const o = i * 4; W[i] = Math.hypot(K[o + 2] - K[o], K[o + 3] - K[o + 1]); E[i] = Math.min(B, W[i] * 0.3); if (i) S[i] = S[i - 1] + Math.hypot(K[o] + K[o + 2] - K[o - 4] - K[o - 2], K[o + 1] + K[o + 3] - K[o - 3] - K[o - 1]) / 2; }
  // çevre: a boyunca ileri, b boyunca geri; içi hep solda. Köşenin yönü iki komşu kenarın ortası (gönye)
  const N = n * 2, al = (j) => { j = (j + N) % N; const i = j < n ? j : N - 1 - j, o = i * 4 + (j < n ? 0 : 2); return [K[o], K[o + 1], o]; };
  for (let j = 0; j < N; j++) { const [x, z, o] = al(j); let g = 1, e = 1; while (g < 4 && Math.hypot(al(j - g)[0] - x, al(j - g)[1] - z) < 0.02) g++; while (e < 4 && Math.hypot(al(j + e)[0] - x, al(j + e)[1] - z) < 0.02) e++; const [px, pz] = al(j - g), [qx, qz] = al(j + e), l1 = Math.hypot(x - px, z - pz) || 1, l2 = Math.hypot(qx - x, qz - z) || 1, ux = (z - pz) / l1, uz = -(x - px) / l1, vx = (qz - z) / l2, vz = -(qx - x) / l2; let mx = ux + vx, mz = uz + vz; const lm = Math.hypot(mx, mz) || 1; mx /= lm; mz /= lm; const k = 1 / Math.max(0.6, mx * ux + mz * uz); M[o] = mx * k; M[o + 1] = mz * k; }
  // uydudan ölçülen zemin: 12 m'de iki harf (ot payı a–k, parlaklık); ölçü yoksa komşusu
  const T = []; let son = null; for (let i = 0; i < (ton?.length ?? 0); i += 2) { if (ton[i] !== '.') { son = [(ton.charCodeAt(i) - 97) / 10, ton.charCodeAt(i + 1) - 97]; while (T.length && !T.at(-1)) { let k = T.length - 1; while (k >= 0 && !T[k]) T[k--] = son; } } T.push(son); }
  for (let i = 0; i < n; i++) { if (!T.length || !T[0]) { ot[i] = 0.2; par[i] = 13; continue; } const u = sikis(S[i] / tonAdim - 0.5, 0, T.length - 1), a = Math.floor(u), b = Math.min(a + 1, T.length - 1), f = u - a; ot[i] = T[a][0] + (T[b][0] - T[a][0]) * f; par[i] = T[a][1] + (T[b][1] - T[a][1]) * f; }
  return { n, K, M, S, W, E, ot, par, L: S[n - 1], Y: null, dar: new Uint8Array(n) };
}
// toprağın rengi (doğrusal): açıkta çevredeki boz toprağın tonu (arazinin uydudan ölçülen rengi, yer-renk.js), refüjün uydudaki parlaklığıyla oynar; otun altında koyu kahverengi
const toprak = (ot, par) => { const k = yum(0.25, 0.6, ot), p = 0.72 + 0.28 * sikis((par - 8) / 8, 0, 1.5), al = (a, b) => a * p * (1 - k) + b * k; return [al(0.3, 0.115), al(0.25, 0.092), al(0.19, 0.064)]; };
const yolKot = (zemin, x, z) => zemin.kopruY?.(x, z) ?? zemin.yolYuzey?.y(x, z) ?? null;
// kesitlerin kotu: [a kenarı, üç ara nokta, b kenarı]; kenar kotu yandaki asfaltın kotudur
const bombe = (w) => sikis(0.018 * w, 0.03, 0.28), dugum = (w) => Math.min(0.25, 1.1 / Math.max(0.5, w));
function kotla(p, zemin) {
  if (p.Y) return p.Y; const { n, K, M, S, W, L } = p, Y = new Float64Array(n * 5), ham = [new Float64Array(n), new Float64Array(n)];
  for (const y of [0, 1]) { const h = ham[y]; for (let i = 0; i < n; i++) { const o = i * 4 + y * 2; let v = null; for (const d of [0.35, 0.12, 0.8]) { v = yolKot(zemin, K[o] - M[o] * d, K[o + 1] - M[o + 1] * d); if (v !== null) break; } h[i] = v ?? NaN; }
    for (let i = 0; i < n; i++) if (Number.isNaN(h[i])) { let a = i - 1, b = i + 1; while (a >= 0 && Number.isNaN(h[a])) a--; while (b < n && Number.isNaN(h[b])) b++; const o = i * 4 + y * 2, alt = zemin.y(K[o], K[o + 1]) + 0.5; h[i] = a >= 0 && b < n && S[b] - S[a] < 40 ? h[a] + ((h[b] - h[a]) * (S[i] - S[a])) / (S[b] - S[a] || 1) : alt; } }
  for (let i = 0; i < n; i++) {
    const o = i * 4, w = W[i], ya = ham[0][i] + YUK, yb = ham[1][i] + YUK, uc = sikis(Math.min(S[i], L - S[i]) / 5, 0, 1), c = bombe(w) * uc, f = dugum(w), q = (t) => [K[o] + (K[o + 2] - K[o]) * t, K[o + 1] + (K[o + 3] - K[o + 1]) * t], alt = (t) => zemin.y(...q(t)) + 0.1;
    let m = (ya + yb) / 2 + c, a = ya + (yb - ya) * f + c * 0.62, b = yb + (ya - yb) * f + c * 0.62; if (w > 2) m = Math.max(m, alt(0.5)); if (p.dar[i]) { a = ya + (m - ya) * f * 2; b = yb + (m - yb) * f * 2; } else { a = Math.max(a, alt(f)); b = Math.max(b, alt(1 - f)); }
    if ((i === 0 || i === n - 1) && !p.dar[i]) { const k = (i ? n - 3 : 2) * 4, tx = K[o] + K[o + 2] - K[k] - K[k + 2], tz = K[o + 1] + K[o + 3] - K[k + 1] - K[k + 3], l = Math.hypot(tx, tz) || 1, y = (t, d) => { const [x, z] = q(t); return (yolKot(zemin, x + (tx / l) * 0.35, z + (tz / l) * 0.35) ?? d - YUK) + YUK; }; a = y(f, a); m = y(0.5, m); b = y(1 - f, b); }
    Y[i * 5] = ya; Y[i * 5 + 1] = a; Y[i * 5 + 2] = m; Y[i * 5 + 3] = b; Y[i * 5 + 4] = yb;
  }
  return (p.Y = Y);
}
// ada: c orta, r dış yarıçap; kenar kotları 40 yönde yandaki asfalttan
const ADA_N = 40;
function adaKotla(a, zemin) { if (a.Y) return a.Y; const Y = new Float64Array(ADA_N); let t = 0; for (let i = 0; i < ADA_N; i++) { const g = (i / ADA_N) * Math.PI * 2, x = a.c[0] + Math.cos(g) * (a.r + 0.35), z = a.c[1] + Math.sin(g) * (a.r + 0.35); t += Y[i] = yolKot(zemin, x, z) ?? zemin.y(x, z) + 0.5; } a.orta = Math.max(t / ADA_N + ADA_YUK + a.dom, zemin.y(...a.c) + 0.12) - ADA_YUK - a.dom; return (a.Y = Y); }
const adaKenar = (a, g) => { const u = ((g / (Math.PI * 2)) * ADA_N + ADA_N * 2) % ADA_N, i = Math.floor(u), f = u - i; return a.Y[i] + (a.Y[(i + 1) % ADA_N] - a.Y[i]) * f; };
const adaYuk = (a, d, g) => { const e = adaKenar(a, g), f = sikis(d / (a.r - 0.22), 0, 1); return a.orta + (e - a.orta) * f + ADA_YUK + a.dom * (1 - f * f); };

// ===== nokta sorgusu: (x, z) hangi refüjde =====
const B0 = { p: null, a: null, i: 0, t: 0, v: 0, d: 0, g: 0 };
function bul(x, z, pay = 0) {
  const l = D?.kova.get(no(x, z)); if (!l) return null;
  for (const id of l) {
    if (id < 0) { const a = D.ada[-1 - id], dx = x - a.c[0], dz = z - a.c[1], d = Math.hypot(dx, dz); if (d < a.r + pay) { B0.a = a; B0.p = null; B0.d = d; B0.g = Math.atan2(dz, dx); return B0; } continue; }
    const p = D.parca[Math.floor(id / 65536)], i = id % 65536, K = p.K, o = i * 4, yan = (t) => { const ax = K[o] + (K[o + 4] - K[o]) * t, az = K[o + 1] + (K[o + 5] - K[o + 1]) * t, bx = K[o + 2] + (K[o + 6] - K[o + 2]) * t, bz = K[o + 3] + (K[o + 7] - K[o + 3]) * t; return (bx - ax) * (z - az) - (bz - az) * (x - ax); };
    const f0 = yan(0), f1 = yan(1); if (f0 > 0 === f1 > 0 && f0 !== 0 && f1 !== 0) continue; let t = f0 / (f0 - f1 || 1); const fm = yan(t); t = sikis(f0 > 0 === fm > 0 ? t + (1 - t) * (fm / (fm - f1 || 1)) : t * (f0 / (f0 - fm || 1)), 0, 1);
    const ax = K[o] + (K[o + 4] - K[o]) * t, az = K[o + 1] + (K[o + 5] - K[o + 1]) * t, ex = K[o + 2] + (K[o + 6] - K[o + 2]) * t - ax, ez = K[o + 3] + (K[o + 7] - K[o + 3]) * t - az, w = Math.hypot(ex, ez) || 1e-6, v = ((x - ax) * ex + (z - az) * ez) / w; if (v < -pay || v > w + pay) continue;
    B0.a = null; B0.p = p; B0.i = i; B0.t = t; B0.v = sikis(v, 0, w); B0.d = w; return B0;
  }
  return null;
}
function kot(x, z, zemin, pay = 0) { // refüjün çizilen üst yüzü; dışında null
  if (!zemin.yolYuzey) return null; const q = bul(x, z, pay); if (!q) return null; if (q.a) { adaKotla(q.a, zemin); return adaYuk(q.a, Math.min(q.d, q.a.r), q.g); }
  const { p, i, t, v, d: w } = q, Y = kotla(p, zemin), o = i * 5, y = (j) => Y[o + j] + (Y[o + 5 + j] - Y[o + j]) * t, e = Math.min(B, w * 0.3); if (v <= e) return y(0); if (v >= w - e) return y(4);
  const s = (v - e) / (w - 2 * e), f = dugum(w); if (s < f) return y(0) + (y(1) - y(0)) * (s / f); if (s < 0.5) return y(1) + (y(2) - y(1)) * ((s - f) / (0.5 - f)); if (s < 1 - f) return y(2) + (y(3) - y(2)) * ((s - 0.5) / (0.5 - f)); return y(3) + (y(4) - y(3)) * ((s - 1 + f) / f);
}
// en yakın refüj ucu: { p, son }; kenar(): o uçtan ölçülen kenar çizgisi (ic: kenardan içeri, m)
function uc(x, z) { let en = 1e9, u = null; for (const p of D.parca) for (const son of [0, 1]) { const o = son ? (p.n - 1) * 4 : 0, d = Math.hypot((p.K[o] + p.K[o + 2]) / 2 - x, (p.K[o + 1] + p.K[o + 3]) / 2 - z); if (d < en) { en = d; u = { p, son, d }; } } return u; }
function kenar({ p, son }, yan, s0, s1, ic) {
  const P = [], { K, S, W, L } = p, j = yan === 'a' ? 0 : 2, al = (s) => { s = son ? L - s : s; let i = 1; while (i < p.n - 1 && S[i] < s) i++; const t = sikis((s - S[i - 1]) / (S[i] - S[i - 1] || 1), 0, 1), q = (k) => K[(i - 1) * 4 + k] + (K[i * 4 + k] - K[(i - 1) * 4 + k]) * t, w = W[i - 1] + (W[i] - W[i - 1]) * t, e = Math.min(ic, w * 0.45) / w, x = q(j), z = q(j + 1); return [x + (q(2 - j) - x) * e, z + (q(3 - j) - z) * e]; };
  s1 = Math.min(s1, L - 1); const n = Math.max(1, Math.ceil((s1 - s0) / 2.45)); for (let i = 0; i <= n; i++) P.push(al(s0 + ((s1 - s0) * i) / n)); return P;
}
const ortasi = (p, s) => { let i = 1; while (i < p.n - 1 && p.S[i] < s) i++; const t = sikis((s - p.S[i - 1]) / (p.S[i] - p.S[i - 1] || 1), 0, 1), q = (k) => p.K[(i - 1) * 4 + k] + (p.K[i * 4 + k] - p.K[(i - 1) * 4 + k]) * t, a = [q(0), q(1)], b = [q(2), q(3)], w = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return { a, b, w, n: [(b[0] - a[0]) / w, (b[1] - a[1]) / w], x: (a[0] + b[0]) / 2, z: (a[1] + b[1]) / 2 }; };

// ===== veri =====
const rast = (a, b) => { const v = Math.sin(a * 12.9898 + b * 78.233) * 43758.5453; return v - Math.floor(v); };
// çevre yolunun refüj parçaları (başlangıç noktası): direk ve fidan dizisi olanlar. [x, z, direk aralığı, ilk direk, fidan aralığı]. Batıdaki 37,2 m ölçü, doğudaki yaklaşık
const CEVRE = [[-7347, -2502.3, 37.2, 30], [-6364.4, -3239.3, 37.2, 33], [-5397.7, -3843.7, 35.6, 18], [-5197, -3926.8, 35.6, 14], [-3883, -4086.6, 35.6, 16], [-3459, -4101.7, 35.6, 16], [-2534.3, -4123.8, 35.6, 22]];
// Ağrı Caddesi'nin refüjünde uyduda seçilen büyük yuvarlak ağaçlar
const AGRI_AGAC = [-7299.4, -2483.4, -7215.7, -2503.1, -7086.2, -2533.3, -7061.8, -2538.9, -7026.7, -2547, -6992.6, -2554.8, -6968.2, -2560.3, -6909.7, -2573.8, -6884.4, -2579.6, -6852.2, -2587, -6827.9, -2592.6, -6795.7, -2600, -6771.4, -2605.7, -6691.4, -2623.9, -6626.1, -2638.9, -6592, -2646.9, -6504.3, -2667, -6473.1, -2674.1, -6404.8, -2689.4, -6379.4, -2695, -5828.2, -2813.3];
// kavşak öncesi uyarı bantları: [göbek, kolun üstünde bir nokta, geniş açık bantlar, çift beyaz bantlar]; uzaklık göbeğin ortasından (m, uydudan ±1,5)
const BANT = [
  ['bati', -7480, -2443, [241, 207.5, 187, 30.3], [170.7, 151, 133, 116, 105, 88, 76, 66.5, 59.6, 52.5]], ['bati', -7285, -2568, [243], [228.5, 212.5, 187, 164.5, 145.4, 128, 103.7, 95, 87]],
  ['igdir', -5320, -3905, [160.5], [135, 113.5, 90.4, 79.5, 69.5, 61.5, 58, 53]], ['igdir', -5530, -3782, [210], [139, 114.7, 97, 79, 69, 62, 56.6]],
  ['orta2', -6300, -3313, [231.6], [206, 182, 147, 121.6, 101.5, 87, 76.3, 68, 62.7]], ['orta2', -6480, -3150, [232, 174], [148, 121.6, 101.4, 86.3, 74.7, 66.6, 62]],
  ['orta', -2460, -4148, [231, 189, 52.5], [166.8, 141.5, 119.5, 103.6, 95, 86.7, 81.5]], ['orta', -2660, -4118, [218, 176], [149, 124, 103.7, 88.8, 79.5, 72.5, 66.5]],
  ['dogu', -1000, -4172, [], []], ['dogu', -800, -4212, [], []], ['igdir', -5461, -3960, [], []], ['igdir', -5386, -3700, [], []], ['bati', -7293, -2492.5, [], []], // bandı görünmeyen yaklaşımlar: yalnız ok ve düz çizgi
];
// yön levhaları: [göbek, kolun üstünde bir nokta (akış göbeğe), göbekten uzaklık, panolar]. Mesafe yazılmaz; doğudaki (Şehir Merkezi · İshakpaşa Sarayı, Diyadin · Ağrı) videodaki levhadır
const YON = [['igdir', -5320, -3905, 47, ['merkezSol', 'agriDuz']], ['igdir', -5530, -3782, 66, ['gurbulakDuz', 'igdirSol', 'merkezSag']], ['bati', -7480, -2443, 70, ['dogu', 'merkezSag']], ['bati', -7285, -2568, 72, ['agriDuz', 'merkezSol']], ['bati', -7293, -2492.5, 72, ['agriDuz', 'doguSag']], ['dogu', -800, -4212, 70, ['sehirDuz']], ['dogu', -1000, -4172, 70, ['gurbulakDuz']]];
// göbeğe giren kol: yol noktaları (sonu halkada) ve genişlikler
function yaklasim(kollar, g, x, z) {
  let en = 12, y0 = null; for (const y of kollar) { const k = yolIzi(y.p, x, z); if (k && k.d < en && k.tx * (g.c[0] - x) + k.tz * (g.c[1] - z) > 0) { en = k.d; y0 = y; } } if (!y0) return null; const Z = [y0], ayni = (a, b, c, d) => Math.hypot(a - c, b - d) < 0.5, Ro = (g.r0 + g.r1) / 2 + 1.5, yon = (p, son) => { const i = son ? p.length - 2 : 2, l = Math.hypot(p[i] - p[i - 2], p[i + 1] - p[i - 1]) || 1; return [(p[i] - p[i - 2]) / l, (p[i + 1] - p[i - 1]) / l]; }, sec = (L, [a, b], son) => { let q = null, c = 0.3; for (const y of L) { const u = yon(y.p, son), d = u[0] * a + u[1] * b; if (d > c) { c = d; q = y; } } return q; };
  while (Z.length < 12) { const p = Z.at(-1).p, u = p.at(-2), v = p.at(-1); if (Math.hypot(u - g.c[0], v - g.c[1]) < Ro) break; const q = sec(kollar.filter((y) => !Z.includes(y) && ayni(y.p[0], y.p[1], u, v)), yon(p, 1), 0); if (!q) return null; Z.push(q); }
  let L = 0; for (;;) { const p = Z[0].p, q = L > 300 ? null : sec(kollar.filter((y) => !Z.includes(y) && ayni(y.p.at(-2), y.p.at(-1), p[0], p[1])), yon(p, 0), 1); if (!q) break; Z.unshift(q); for (let i = 2; i < q.p.length; i += 2) L += Math.hypot(q.p[i] - q.p[i - 2], q.p[i + 1] - q.p[i - 1]); }
  const N = []; let s = 0; for (let j = Z.length - 1; j >= 0; j--) { const y = Z[j], p = y.p; for (let i = p.length - 2; i >= 2; i -= 2) { const l = Math.hypot(p[i] - p[i - 2], p[i + 1] - p[i - 1]); if (l < 0.01) continue; N.push({ s, l, x: p[i], z: p[i + 1], tx: (p[i] - p[i - 2]) / l, tz: (p[i + 1] - p[i - 1]) / l, y }); s += l; } }
  const R0 = Math.hypot(N[0].x - g.c[0], N[0].z - g.c[1]); return (d) => { d -= R0; if (d < 0 || d > s) return null; let k = N[0]; for (const q of N) { if (q.s > d) break; k = q; } const e = d - k.s; return { x: k.x - k.tx * e, z: k.z - k.tz * e, tx: k.tx, tz: k.tz, w: k.y.g / 2, y: k.y }; }; // d: göbeğin ortasından uzaklık
}
const BEYAZ = [0.52, 0.515, 0.49];
function cizikler(sehir, kollar) { // yolCizik: { x, z, tx, tz, uz, en, r } yola hizalı dikdörtgen ya da { p: [x, z, …] dışbükey çokgen, r }
  const C = (sehir.yolCizik ??= []), G = Object.fromEntries(GOBEK.map((g) => [g.ad, g])), T = {};
  for (const [ad, x, z, genis, cift] of BANT) {
    const at = yaklasim(kollar, G[ad], x, z); if (!at) { console.warn('çevre yolu: yaklaşım bulunamadı', ad, x, z); continue; }
    for (const d of cift) for (const e of [-0.9, 0.9]) { const q = at(d + e); if (q) C.push({ x: q.x, z: q.z, tx: q.tx, tz: q.tz, uz: 0.5, en: q.w * 2 - 0.7, r: BEYAZ }); }
    for (const d of genis) { const q = at(d); if (!q) continue; const t = tonRenk(q.y.ton ?? 'p', 0, T), L = (t.r * 0.3 + t.g * 0.59 + t.b * 0.11) * 0.93; C.push({ x: q.x, z: q.z, tx: q.tx, tz: q.tz, uz: 4, en: q.w * 2 - 0.4, r: [L * 1.055, L, L * 0.925] }); } // çevresinden biraz koyu asfalt; açığı yolda mor bir şerit gibi duruyordu (kahverengiye çalan renk tozlu sokak sayılıp toprak gibi görünüyordu)
    // son 70 m: düz şerit çizgileri ve şerit okları (videoda Iğdır kavşağında; öbürlerinde aynısı, tahmin)
    const g = G[ad], d0 = g.r1 + 9, d1 = d0 + 62; for (let d = d0; d < d1; d += 3) { const q = at(d + 1.5); if (!q || q.w < 4.5) continue; for (const e of [3.25, 6.5]) if (e < q.w * 2 - 2) C.push({ x: q.x - q.tz * (e - q.w), z: q.z + q.tx * (e - q.w), tx: q.tx, tz: q.tz, uz: 3.02, en: 0.14, r: BEYAZ }); }
    for (const d of [d0 + 12, d0 + 40]) { const q = at(d); if (!q) continue; const n = Math.max(1, Math.round((q.w * 2 - 0.6) / 3.25)); for (let i = 0; i < n; i++) { const e = -q.w + 1.625 + 3.25 * i, sag = i === n - 1 && n > 1, F = (u, v) => [q.x + q.tx * u - q.tz * (e + v), q.z + q.tz * u + q.tx * (e + v)], cok = (...L) => C.push({ p: L.flatMap(([u, v]) => F(u, v)), r: BEYAZ }); if (Math.abs(e) > q.w - 0.8) continue;
      cok([-2.5, -0.08], [-2.5, 0.08], [0.9, 0.08], [0.9, -0.08]); if (!sag) cok([0.9, -0.42], [0.9, 0.42], [2.5, 0]); else { cok([0.4, 0.08], [0.9, 0.08], [1.5, 0.62], [1.15, 0.72]); cok([0.85, 1.15], [1.9, 1.2], [1.65, 0.3]); } } }
  }
  const q = yaklasim(kollar, G.igdir, -5530, -3782)?.(38.5); if (q) for (const e of [0, 0.9]) for (let v = -q.w + 0.5; v < q.w - 0.4; v += 1) C.push({ x: q.x - q.tx * e - q.tz * v, z: q.z - q.tz * e + q.tx * v, tx: q.tx, tz: q.tz, uz: 0.45, en: 0.55, r: BEYAZ }); // yol ver çizgisi (uyduda yalnız bu kolda görünüyor)
}
function levhaYerleri(sehir, kollar) {
  const O = [], G = Object.fromEntries(GOBEK.map((g) => [g.ad, g])), sag = (q, pay) => [q.x - q.tz * (q.w + pay), q.z + q.tx * (q.w + pay)];
  const civar = {}, yolda = (ad, [x, z]) => (civar[ad] ??= [...sehir.yollar, ...(sehir.yolDolgu ?? [])].filter((y) => y.p?.length >= 4 && y.s !== 'yaya' && yolIzi(y.p, ...G[ad].c)?.d < 100)).some((y) => yolIzi(y.p, x, z)?.d < y.g / 2 + 0.5); // direk yan yolun asfaltına denk gelirse yol boyunca kayar
  for (const [ad, x, z, d, adlar] of YON) { const at = yaklasim(kollar, G[ad], x, z); let q = null, k = null; for (let e = 0; e < 40 && !k; e += 4) { q = at?.(d + e); if (!q) break; const a = sag(q, 2.9); if (!bul(a[0], a[1], 1) && !yolda(ad, a)) k = a; } if (k) O.push({ x: k[0], z: k[1], ciz: (o) => yonLevha(o, k[0], k[1], [-q.tx, -q.tz], adlar) }); }
  for (const [ad, x, z] of BANT) { const g = G[ad], at = yaklasim(kollar, g, x, z); let q = at?.(g.r1 + 8), pay = 1.2; if (!q) continue; ara: for (const u of [1.2, 2.6, 4, 5.5, 7, 8.5]) for (const e of [0, -2, 2, 4, 6, 8, 10]) { const r = at(g.r1 + 8 + e); if (r && !yolda(ad, sag(r, u))) { q = r; pay = u; break ara; } } const a = sag(q, pay), n = [-q.tx, -q.tz]; // sağa dönüş cebi olan kolda direk cebin dışına çıkar, konsolu o kadar uzar
    if (ad === 'igdir') O.push({ x: a[0], z: a[1], ciz: (o) => isikKol(o, a[0], a[1], [q.tz, -q.tx], Math.min(7.2, q.w * 2) + Math.min(pay - 1.2, 5), n, 3) }); // ışıklar: videoda bir konsol açıkça görünüyor, öbür kollarda aynısı tahmin
    else O.push({ x: a[0], z: a[1], ciz: (o) => { const y = o.zeminY(a[0], a[1]); o.boru([a[0], y - 0.3, a[1]], [a[0], y + 2.5, a[1]]); levhaKoy(o, 'yolver', [a[0] + n[0] * 0.06, y + 2.2, a[1] + n[1] * 0.06], n, 0.8, 0.8); } }); }
  // refüjün öbür uçları (ara yolların önü): sağdan gidiniz
  for (const p of D.parca) for (const son of [0, 1]) { const o = son ? (p.n - 1) * 4 : 0, x = (p.K[o] + p.K[o + 2]) / 2, z = (p.K[o + 1] + p.K[o + 3]) / 2; if (x < -10100 || x > 2500 || p.L < 25 || BURUN.some(([, a, b, c, d]) => Math.hypot((a + c) / 2 - x, (b + d) / 2 - z) < 14)) continue; const q = ortasi(p, son ? p.L - 1.3 : 1.3), k = ortasi(p, son ? p.L - 5 : 5), l = Math.hypot(q.x - k.x, q.z - k.z) || 1, n = [(q.x - k.x) / l, (q.z - k.z) / l]; O.push({ x: q.x, z: q.z, ciz: (c) => burunLevha(c, q.x, q.z, n) }); }
  return O;
}
export async function cevreYoluVeri(sehir) {
  D = null; const K = cevreYolDuzelt(sehir); if (!K) return; const J = await (await fetch(new URL('./veri/cevre-yolu.json', import.meta.url))).json();
  D = { parca: J.refuj.map((p, i) => parcaKur(p, J.ton?.[i], J.tonAdim ?? 12)), ada: [...GOBEK.map((g) => ({ c: g.c, r: g.r0, dom: 0.42, ot: g.ot, par: g.par })), ...ADACIK.map((g) => ({ ...g, dom: 0.08 }))], kova: new Map(), bolge: [], zemin: null, kurulu: 0 };
  const koy = (id, x0, x1, z0, z1) => { for (let a = Math.floor(x0 / H); a <= Math.floor(x1 / H); a++) for (let c = Math.floor(z0 / H); c <= Math.floor(z1 / H); c++) { const k = a * 65536 + c, l = D.kova.get(k); if (l) l.push(id); else D.kova.set(k, [id]); } };
  D.parca.forEach((p, no) => { for (let i = 0; i < p.n - 1; i++) { const k = p.K.subarray(i * 4, i * 4 + 8); koy(no * 65536 + i, Math.min(k[0], k[2], k[4], k[6]) - 0.6, Math.max(k[0], k[2], k[4], k[6]) + 0.6, Math.min(k[1], k[3], k[5], k[7]) - 0.6, Math.max(k[1], k[3], k[5], k[7]) + 0.6); } });
  D.ada.forEach((a, i) => koy(-1 - i, a.c[0] - a.r - 1, a.c[0] + a.r + 1, a.c[1] - a.r - 1, a.c[1] + a.r + 1));
  sehir.darRefujBos = (x, z) => !!bul(x, z, 0.3); sehir.refujKot = (x, z, zemin) => kot(x, z, zemin, 0.3);
  // refüjün kesildiği yerlerin asfaltı: rengi yanındaki kolun tonu
  const tek = sehir.yollar.filter((y) => y.tek && !y.k && y.p?.length >= 4), kollar = tek.filter((y) => !y.halka), tonu = (x, z) => { let en = 30, t = 's'; for (const y of kollar) { if (!y.ton) continue; const k = yolIzi(y.p, x, z); if (k && k.d < en) { en = k.d; t = y.ton[sikis(Math.floor(k.s / 25), 0, y.ton.length - 1)]; } } return t; };
  for (const [g, ...p] of J.dolgu) (sehir.yolDolgu ??= []).push({ s: 'ana', g, p, ty: 1, dolgu: 1, yt: YOL_TUR.cadde, kay: [1.6, 1.6], ton: tonu(p[0], p[1]) });
  for (const p of D.parca) for (const son of [0, 1]) { const o = son ? (p.n - 1) * 4 : 0, i = kenar({ p, son }, 'a', 3.4, 3.5, 0)[0], j = kenar({ p, son }, 'b', 3.4, 3.5, 0)[0]; if (p.L < 12) continue; const u = ortasi(p, son ? p.L : 0), k = ortasi(p, son ? p.L - 3.4 : 3.4), l = Math.hypot(u.x - k.x, u.z - k.z) || 1, tx = (u.x - k.x) / l, tz = (u.z - k.z) / l, w = Math.max(p.W[o / 4], Math.hypot(i[0] - j[0], i[1] - j[1])) / 2 + 0.3, x = u.x - tx * 0.7, z = u.z - tz * 0.7; sehir.yolDolgu.push({ s: 'ana', g: 4.4, p: [x + tz * w, z - tx * w, x - tz * w, z + tx * w].map(r2), ty: 1, dolgu: 1, yt: YOL_TUR.cadde, kay: [1.6, 1.6], ton: tonu(x, z) }); }
  // refüjün içinde kalan eski ağaç ve duvar kalkar
  if (sehir.mahalleAgac) sehir.mahalleAgac = sehir.mahalleAgac.filter(([x, z]) => !bul(x, z, 0.4)); if (sehir.mahalleDuvar) sehir.mahalleDuvar = sehir.mahalleDuvar.filter((w) => { const p = (w.p ?? w).flat(); for (let i = 0; i < p.length; i += 2) { if (bul(p[i], p[i + 1], 0.3)) return false; if (i && bul((p[i] + p[i - 2]) / 2, (p[i + 1] + p[i - 1]) / 2)) return false; } return true; });
  // direkler ve ağaçlar
  const cift = (sehir.refujDirek ??= []), tekli = (sehir.yolDirek ??= []), agac = (sehir.mahalleAgac ??= []), parca = (x, z) => D.parca.find((p) => Math.hypot((p.K[0] + p.K[2]) / 2 - x, (p.K[1] + p.K[3]) / 2 - z) < 16), dolu = [], bosMu = (x, z, r) => !dolu.some((q) => Math.abs(q[0] - x) < q[2] + r && Math.abs(q[1] - z) < q[2] + r), kenarDirek = (q) => { if (q.w < 1.8) return; for (const [p, y] of [[q.a, -1], [q.b, 1]]) { const x = p[0] - q.n[0] * y * 0.95, z = p[1] - q.n[1] * y * 0.95; tekli.push([r2(x), r2(z), Math.atan2(q.n[0] * y, q.n[1] * y), 1.5]); dolu.push([x, z, 0.8]); } };
  for (const [x, z] of SUS) dolu.push([x, z, 3]);
  for (const [x, z, ara, ilk] of CEVRE) { const p = parca(x, z); if (!p) { console.warn('çevre yolu: refüj bulunamadı', x, z); continue; }
    for (let s = ilk; s < p.L - 6; s += ara) { const q = ortasi(p, s); if (q.w > 7) kenarDirek(q); else { cift.push([r2(q.x), r2(q.z), Math.atan2(q.n[0], q.n[1])]); dolu.push([q.x, q.z, 1]); } }
    for (let s = 70 + 5 * rast(x, z); s < p.L - 66; s += 7.5 + 5 * rast(s, x)) { const q = ortasi(p, s); if (!bosMu(q.x, q.z, 0.6)) continue; const e = (rast(s, z) - 0.5) * 0.5; agac.push([r2(q.x + q.n[0] * e), r2(q.z + q.n[1] * e), rast(s, 3) < 0.7 ? 0 : 1, r2(1.7 + 1.1 * rast(z, s)), 1]); } }
  for (const p of D.parca) { const x = p.K[0], z = p.K[1], ic = x > -5432 && x < -5230 && z > -3820 && z < -2990, agriCd = x > -7370 && x < -5480 && z > -2885, uzak = z < -4160 && x > -700 || (z > -2480 && x < -7400), iyol = x < -5480 && z < -4100 && z > -6700;
    if (ic) { if (x < -5420) for (const s of [26, 58, 90]) kenarDirek(ortasi(p, s)); const n = Math.floor((p.L - 5) / 1.25); for (let i = 0; i < n; i++) { const q = ortasi(p, 3 + i * 1.25), r = rast(i, x); if (q.w < 1.5 || r < 0.1 || (x < -5420 && i < 48)) continue; const e = (rast(x, i) - 0.5) * Math.max(0, Math.min(q.w, 5) - 1.6); D.cali ??= []; D.cali.push([q.x + q.n[0] * e, q.z + q.n[1] * e, 0.42 + 0.34 * r, 0.6 + 0.5 * rast(i, 7)]); } } // iç cadde: sık çalı
    if (agriCd) for (let s = 4; s < p.L - 4; s += 5.2 + 2 * rast(s, x)) { const q = ortasi(p, s); let en = null; for (let i = 0; i < AGRI_AGAC.length; i += 2) if (Math.hypot(AGRI_AGAC[i] - q.x, AGRI_AGAC[i + 1] - q.z) < 3.4) en = 1; agac.push([r2(q.x), r2(q.z), en || rast(s, 5) < 0.55 ? 1 : 0, r2(en ? 5.4 + 1.6 * rast(z, s) : 2.4 + 1.2 * rast(z, s)), 1]); }
    if (uzak) for (let s = 40; s < p.L - 20; s += 11 + 9 * rast(s, x)) { const q = ortasi(p, s); if (q.w < 2) continue; agac.push([r2(q.x), r2(q.z), rast(s, 9) < 0.5 ? 1 : 0, r2(1.8 + 1.4 * rast(z, s)), 1]); }
    if (iyol && p.L > 200) continue; }
  cizikler(sehir, kollar);
  // bölgeler: 640 m'ye kadar dilimler 1,5 km'lik gözlerde toplanır
  const M = new Map(), goz = (x, z) => { const k = Math.floor((x + 10600) / BOLGE) * 100 + Math.floor((z + 7600) / BOLGE); if (!M.has(k)) M.set(k, { dilim: [], ada: [], sus: [], yer: [], top: [0, 0, 0] }); return M.get(k); };
  for (const p of D.parca) { const m = Math.max(1, Math.ceil(p.L / DILIM)); let i0 = 0; for (let k = 1; k <= m; k++) { let i1 = i0 + 1; while (i1 < p.n - 1 && (k === m || p.S[i1] < (p.L * k) / m)) i1++; const q = ortasi(p, (p.S[i0] + p.S[i1]) / 2), G = goz(q.x, q.z); let en = 0; for (let i = i0; i <= i1; i++) en = Math.max(en, p.W[i]); const dar = en < 7; if (dar) for (let i = i0; i <= i1; i++) p.dar[i] = 1; G.dilim.push([p, i0, i1, dar]); G.yer.push({ x: q.x, z: q.z, r: (p.S[i1] - p.S[i0]) / 2 + en / 2 }); i0 = i1; if (i1 >= p.n - 1) break; } }
  D.ada.forEach((a) => { const G = goz(...a.c); G.ada.push(a); G.yer.push({ x: a.c[0], z: a.c[1], r: a.r }); });
  const yakin = (x, z) => { let en = 1e9, b = null; for (const G of M.values()) for (const q of G.yer) { const d = Math.hypot(q.x - x, q.z - z) - q.r; if (d < en) { en = d; b = G; } } return b; };
  for (const [x, z, ciz] of SUS) yakin(x, z).sus.push(ciz); sehir.agizDirek = []; for (const q of levhaYerleri(sehir, kollar)) { yakin(q.x, q.z).sus.push(q.ciz); sehir.agizDirek.push([q.x, q.z]); /* yan yol ağzının köşe dolgusu (sahne.js) direğin dibine kadar gelmez */ } for (const q of D.cali ?? []) (yakin(q[0], q[1]).cali ??= []).push(q);
  D.bolge = [...M.values()]; if (D.bolge.length > YER_SAY) console.warn('çevre yolu: bölge sayısı', D.bolge.length); YERLER.forEach((y, i) => { y.length = 0; if (D.bolge[i]) y.push(...D.bolge[i].yer); });
}

// ===== çizim =====
const BORDUR = R.tas, BORDUR_YAN = R.tasYan, YATIK = 1.1; // YATIK: bordürün dış yüzünün normali yukarı yatık (yanındaki aydınlık asfaltın yansıttığı ışık; gölgede kapkara duruyordu)
function refujCiz(A, p, i0, i1, dar, zemin) {
  const Y = kotla(p, zemin), { K, M, S, W, E, n } = p, D3 = dar ? [0, 2, 4] : [0, 1, 2, 3, 4], sat = []; // sat: kesit başına köşe sıraları [dış a (alt, üst), bordür a (dış, iç), ot…, bordür b (iç, dış), dış b (üst, alt)]
  for (let i = i0; i <= i1; i++) {
    const o = i * 4, e = E[i], ax = K[o] - M[o] * TASMA, az = K[o + 1] - M[o + 1] * TASMA, bx = K[o + 2] - M[o + 2] * TASMA, bz = K[o + 3] - M[o + 3] * TASMA, ia = [K[o] + M[o] * e, K[o + 1] + M[o + 1] * e], ib = [K[o + 2] + M[o + 2] * e, K[o + 3] + M[o + 3] * e], ya = Y[i * 5], yb = Y[i * 5 + 4], s = S[i], T = toprak(p.ot[i], p.par[i]), w = Math.max(0.05, W[i] - 2 * e), f = dugum(W[i]), F = [0, f, 0.5, 1 - f, 1], cx = (K[o + 2] - K[o]) / (W[i] || 1), cz = (K[o + 3] - K[o + 1]) / (W[i] || 1), na = Math.hypot(M[o], M[o + 1]) || 1, nb = Math.hypot(M[o + 2], M[o + 3]) || 1, q = [];
    q.push(A.k(ax, ya - YUK - DIP, az, -M[o] / na, YATIK, -M[o + 1] / na, BORDUR_YAN, -2, s), A.k(ax, ya, az, -M[o] / na, YATIK, -M[o + 1] / na, BORDUR_YAN, -1, s), A.k(ax, ya, az, 0, 1, 0, BORDUR, -1, s), A.k(ia[0], ya, ia[1], 0, 1, 0, BORDUR, -1, s));
    D3.forEach((j, k) => { const o0 = D3[Math.max(0, k - 1)], o1 = D3[Math.min(D3.length - 1, k + 1)], eg = (Y[i * 5 + o1] - Y[i * 5 + o0]) / Math.max(0.2, (F[o1] - F[o0]) * w), l = Math.hypot(1, eg), kn = j === 0 || j === 4 ? 0.5 : 1; q.push(A.k(ia[0] + (ib[0] - ia[0]) * F[j], Y[i * 5 + j], ia[1] + (ib[1] - ia[1]) * F[j], (-eg * cx) / l, 1 / l, (-eg * cz) / l, T, 1, p.ot[i] * kn)); });
    q.push(A.k(ib[0], yb, ib[1], 0, 1, 0, BORDUR, -1, s), A.k(bx, yb, bz, 0, 1, 0, BORDUR, -1, s), A.k(bx, yb, bz, -M[o + 2] / nb, YATIK, -M[o + 3] / nb, BORDUR_YAN, -1, s), A.k(bx, yb - YUK - DIP, bz, -M[o + 2] / nb, YATIK, -M[o + 3] / nb, BORDUR_YAN, -2, s)); sat.push(q);
  }
  for (let i = 1; i < sat.length; i++) { const a = sat[i - 1], b = sat[i]; for (let j = 1; j < a.length; j++) { if (j === 2 || j === 4 || j === a.length - 4 || j === a.length - 2) continue; const f = j > 2 && j < a.length - 2 ? 'ust' : 'uc'; A[f](a[j - 1], b[j - 1], a[j]); A[f](a[j], b[j - 1], b[j]); } } // iki farklı yüzün eş köşeleri arasında üçgen yok
  for (const [i, y] of [[0, -1], [n - 1, 1]]) { // uçların bordürü
    if (i < i0 || i > i1) continue; const o = i * 4, e = E[i], k = Math.min(Math.max(i - y * 2, 0), n - 1) * 4, tx = K[o] + K[o + 2] - K[k] - K[k + 2], tz = K[o + 1] + K[o + 3] - K[k + 1] - K[k + 3], l = Math.hypot(tx, tz) || 1, a = [K[o] - M[o] * TASMA, Y[i * 5], K[o + 1] - M[o + 1] * TASMA], b = [K[o + 2] - M[o + 2] * TASMA, Y[i * 5 + 4], K[o + 3] - M[o + 3] * TASMA], alt = (q) => [q[0], q[1] - YUK - DIP, q[2]], w = W[i], f = dugum(w), F = [0, f, 0.5, 1 - f, 1], ia = [K[o] + M[o] * e, 0, K[o + 1] + M[o + 1] * e], ib = [K[o + 2] + M[o + 2] * e, 0, K[o + 3] + M[o + 3] * e], q = (u, v, j) => [u[0] + (v[0] - u[0]) * F[j], Y[i * 5 + j], u[2] + (v[2] - u[2]) * F[j]];
    for (let k = 1; k < D3.length; k++) { const j = D3[k - 1], c = D3[k], p0 = q(a, b, j), p1 = q(a, b, c), v = [F[j] * w, F[c] * w]; A.dort(alt(p0), alt(p1), p1, p0, [tx / l, YATIK, tz / l], BORDUR_YAN, [-2, -2, -1, -1], [v[0], v[1], v[1], v[0]]); A.dort(p0, p1, q(ia, ib, c), q(ia, ib, j), [0, 1, 0], BORDUR, -1, [v[0], v[1], v[1], v[0]]); }
  }
}
function adaCiz(A, a, zemin) {
  adaKotla(a, zemin); const n = ADA_N, F = a.tas ? [0.55, 0] : [0.84, 0.62, 0.36, 0], ic = a.r - 0.22, T = a.tas ? R.koyu : toprak(a.ot, a.par), tur = a.tas ? 0 : 1, H0 = [], sira = [];
  for (let i = 0; i <= n; i++) { const g = (i / n) * Math.PI * 2, c = Math.cos(g), s = Math.sin(g), e = adaKenar(a, g), y = e + ADA_YUK, P = (r) => [a.c[0] + c * r, a.c[1] + s * r], [ox, oz] = P(a.r + TASMA), [ix, iz] = P(ic), v = g * a.r; H0.push([A.k(ox, e - DIP, oz, c, YATIK, s, BORDUR_YAN, -2, v), A.k(ox, y, oz, c, YATIK, s, BORDUR_YAN, -1, v), A.k(ox, y, oz, 0, 1, 0, BORDUR, -1, v), A.k(ix, y, iz, 0, 1, 0, BORDUR, -1, v)]);
    const eg = (2 * a.dom) / ic; sira.push([A.k(ix, y, iz, 0, 1, 0, T, tur, a.ot * 0.5), ...F.map((f) => { const [x, z] = P(ic * f), q = eg * f; return A.k(x, adaYuk(a, ic * f, g), z, (c * q) / Math.hypot(1, q), 1 / Math.hypot(1, q), (s * q) / Math.hypot(1, q), T, tur, a.ot); })]); }
  for (let i = 1; i <= n; i++) { const p = H0[i - 1], q = H0[i]; A.uc(p[0], p[1], q[0]); A.uc(p[1], q[1], q[0]); A.uc(p[2], p[3], q[2]); A.uc(p[3], q[3], q[2]); const u = sira[i - 1], v = sira[i]; for (let j = 1; j < u.length; j++) { A.uc(u[j - 1], u[j], v[j - 1]); if (j < u.length - 1) A.uc(u[j], v[j], v[j - 1]); } }
}
const YAPRAK = [[0.055, 0.105, 0.028], [0.075, 0.13, 0.034], [0.05, 0.088, 0.03]];
function caliCiz(A, L, zemin, mobil) { // budanmış yuvarlak çalılar: basık, girintili kubbe; yaprağı mevsimle solar (cyB 3)
  const n = mobil ? 5 : 7; L.forEach(([x, z, r, y], i) => { if (mobil && i % 2) return; const y0 = (kot(x, z, zemin) ?? zemin.y(x, z)) - 0.05, c = YAPRAK[i % 3], top = A.k(x, y0 + y, z, 0, 1, 0, c, 3, 1), H1 = [0, 1].map((k) => Array.from({ length: n }, (_, j) => { const a = ((j + k * 0.5) / n) * Math.PI * 2 + i, q = r * (k ? 0.98 : 0.72) * (0.86 + 0.28 * rast(i, j + k * 9)), h = y * (k ? 0.42 : 0.84); return A.k(x + Math.cos(a) * q, y0 + h, z + Math.sin(a) * q, Math.cos(a) * 0.75, k ? 0.35 : 0.8, Math.sin(a) * 0.75, c, 3, k ? 0.55 : 0.85); })), alt = Array.from({ length: n }, (_, j) => { const a = ((j + 0.5) / n) * Math.PI * 2 + i, q = r * 0.62; return A.k(x + Math.cos(a) * q, y0, z + Math.sin(a) * q, Math.cos(a), 0.1, Math.sin(a), c, 3, 0.2); });
    for (let j = 0; j < n; j++) { const j1 = (j + 1) % n; A.uc(top, H1[0][j1], H1[0][j]); A.uc(H1[0][j], H1[0][j1], H1[1][j]); A.uc(H1[0][j1], H1[1][j1], H1[1][j]); A.uc(H1[1][j], H1[1][j1], alt[j]); A.uc(H1[1][j1], alt[j1], alt[j]); } });
}

// ===== malzeme: ot ve toprak fotoğraftan (cayir_renk, CC0); rengi mevsime göre (yeniden derlenmez), kar ve ıslaklık üslubun kendisinden =====
const BOS = new THREE.DataTexture(new Uint8Array([146, 136, 97, 255]), 1, 1); BOS.colorSpace = THREE.SRGBColorSpace; BOS.needsUpdate = true;
const U = { tCyCim: { value: BOS }, tCyTas: YOL_U.d3 /* yol malzemesinin çakıl dokusu */, uCyGece: { value: 0 } }; let ortak = null, levhaM = null;
const BOYA = `
  { bool cyDik = vCyB.x < -1.02; vec3 cyF = texture2D(tCyCim, (cyDik ? vec2(vCyB.y, vDk.y * 1.7) : vDk.xz) * 0.31).rgb, cyG = texture2D(tCyCim, vec2(vDk.x * 0.047 + vDk.z * 0.029, vDk.z * 0.047 - vDk.x * 0.029)).rgb; float cyPx = length(fwidth(vDk.xz)), cyL = dot(cyF, vec3(0.3, 0.59, 0.11)) * 4.05, cyM = dot(cyG, vec3(0.3, 0.59, 0.11)) * 4.05;
    if (vCyB.x > 2.5) { // çalı
      vec3 cyY = uMevsimT < 1.5 ? vec3(1.0) : uMevsimT < 2.5 ? vec3(2.0, 1.15, 0.8) : vec3(1.55, 0.9, 1.1); diffuseColor.rgb *= cyY * (0.35 + 0.65 * vCyB.y) * (0.45 + 0.6 * cyL);
    } else if (vCyB.x > 1.5) { totalEmissiveRadiance += diffuseColor.rgb * uCyGece * 1.6; } // lamba yüzü
    else if (vCyB.x > 0.5) { // refüjün zemini: fotoğrafın yeşil yerleri ot, kalanı toprak
      float cyY = smoothstep(-0.095, 0.012, cyF.g - cyF.r), cyZ = smoothstep(-0.085, -0.01, cyG.g - cyG.r), cyS = uMevsimT < 0.5 ? 1.12 : uMevsimT < 1.5 ? 1.0 : uMevsimT < 2.5 ? 0.86 : 0.66;
      float cyO = smoothstep(0.22, 0.72, vCyB.y * cyS * 0.95 + (cyY * 0.62 + cyZ * 0.38 - 0.5) * 0.85);
      vec3 cyR = uMevsimT < 0.5 ? vec3(0.112, 0.185, 0.046) : uMevsimT < 1.5 ? mix(vec3(0.262, 0.216, 0.122), vec3(0.098, 0.152, 0.043), smoothstep(0.15, 0.65, vCyB.y + (cyZ - 0.5) * 0.35)) : uMevsimT < 2.5 ? vec3(0.232, 0.186, 0.098) : vec3(0.230, 0.168, 0.088);
      vec2 cyV = vec2(vDk.x * 0.71 + vDk.z * 0.29, vDk.z * 0.71 - vDk.x * 0.29); vec3 cyT = diffuseColor.rgb * (uMevsimT > 2.5 ? 0.5 : uMevsimT < 0.5 ? 0.86 : 1.0); // toprak: iki ölçekte ince çakıl (ot fotoğrafının saman çöpü burada tuğla gibi duruyordu)
      cyT *= (0.45 + 2.2 * texture2D(tCyTas, cyV).rgb * texture2D(tCyTas, cyV.yx * 0.31 + 0.4).rgb) * (0.88 + 0.12 * cyL);
      // çimi seyrek refüj: çıplak toprakta öbek öbek kuru ot, öbeğin ortası koyu yeşile çalar
      vec3 cyW = texture2D(tCyCim, vec2(vDk.x * 0.104 - vDk.z * 0.083, vDk.z * 0.104 + vDk.x * 0.083) + 0.37).rgb; float cyP = smoothstep(-0.098, 0.012, cyW.g - cyW.r + 0.45 * (cyF.g - cyF.r) + (vCyB.y * cyS - 0.3) * 0.09 + (cyM - 1.0) * 0.02);
      vec3 cyU = uMevsimT < 0.5 ? mix(vec3(0.160, 0.185, 0.070), vec3(0.075, 0.125, 0.035), smoothstep(0.5, 1.0, cyP)) : uMevsimT < 1.5 ? mix(vec3(0.225, 0.186, 0.102), vec3(0.112, 0.122, 0.050), smoothstep(0.5, 1.0, cyP)) : uMevsimT < 2.5 ? mix(vec3(0.240, 0.190, 0.100), vec3(0.150, 0.125, 0.060), smoothstep(0.5, 1.0, cyP)) : mix(vec3(0.270, 0.200, 0.105), vec3(0.190, 0.140, 0.070), smoothstep(0.5, 1.0, cyP));
      diffuseColor.rgb = mix(mix(cyT, cyR * (0.2 + 0.8 * cyL), cyO), mix(cyT, cyU * (0.25 + 0.75 * cyL), 0.8 * cyP), 1.0 - smoothstep(0.42, 0.6, vCyB.y)) * (0.8 + 0.2 * cyM) * 0.76; // yerin gerçek yansıtma payı (ilce.js YER_KISIK)
    } else if (vCyB.x < -0.5) { // bordür taşı (açık gri beton): metrede bir ince derz, yer yer kir, dış yüzün dibinde yol tozu (tür -1 üst, -2 yüzün altı)
      float cyD = abs(fract(vCyB.y) - 0.5), cyA = smoothstep(0.487 - cyPx, 0.496, cyD) * (1.0 - smoothstep(0.02, 0.09, cyPx)), cyK = smoothstep(0.9, 1.3, cyM + 0.35 * (cyL - 1.0)), cyH = cyDik ? -1.0 - vCyB.x : 0.0;
      diffuseColor.rgb *= (1.0 - 0.34 * cyA) * (cyDik ? 0.94 + 0.06 * cyL : 0.84 + 0.16 * cyL); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.315, 0.288, 0.242), clamp((cyDik ? 0.14 : 0.42) * cyK + 0.5 * smoothstep(0.32, 0.62, cyH + 0.12 * (cyL - 1.0)), 0.0, 0.7)) * 0.88;
    } }`;
function malzemeKur() {
  if (ortak) return ortak; const m = AYAR.malzeme?.('bina', { vertexColors: true }, THREE) ?? new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.92, metalness: 0 }); m.userData.outlineParameters = { visible: false }; const eski = m.onBeforeCompile, anahtar = m.customProgramCacheKey;
  if (typeof document !== 'undefined') doku('cayir_renk').then((t) => { if (t) U.tCyCim.value = t; }).catch(() => 0);
  m.onBeforeCompile = function (s, c) {
    eski?.call(this, s, c); if (!s.vertexShader.includes('vDk = ')) return; Object.assign(s.uniforms, U, { uMevsimT: TARLA_U.mevsim }); // vDk: dünya konumu (stiller/ortak.js); üslup eklemiyorsa düz köşe rengi kalır
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 cyB; varying vec2 vCyB;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvCyB = cyB;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vCyB; uniform float uMevsimT, uCyGece; uniform sampler2D tCyCim, tCyTas;').replace('#include <color_fragment>', '#include <color_fragment>' + BOYA)
      .replace('diffuseColor.rgb = mix(diffuseColor.rgb, karRenk, dkKarM);', (q) => 'if (vCyB.x < -1.02) dkKarM *= 0.12; else if (vCyB.x < -0.5) dkKarM *= mix(0.12, 0.8, smoothstep(0.34, 0.62, dkN(vDk.xz * 1.1 + 2.7) * 0.75 + dkN(vDk.xz * 5.3) * 0.25)); else if (vCyB.x > 0.5 && vCyB.x < 1.5) dkKarM *= mix(0.04, 1.0, smoothstep(0.0, 0.1, dkF(vDk.xz * 0.55 + 4.7) * 0.72 + dkN(vDk.xz * 4.3) * 0.28 - mix(0.53, 0.43, smoothstep(0.86, 1.0, uHavaKar)))); // refüjde kar öbek öbek: arası toprak ve sarı ot (v12: üçte ikisi açık; yağarken biraz daha örtük)\n' + q.replace('diffuseColor.rgb =', 'if (vCyB.x > 0.5 && vCyB.x < 1.5) diffuseColor.rgb *= 1.0 - 0.5 * smoothstep(0.0, 0.3, uHavaKar); diffuseColor.rgb =')); // karın eridiği toprak ıslak, koyu
  };
  m.customProgramCacheKey = function () { return (anahtar?.call(this) ?? '') + '|cevre-yolu6'; }; return (ortak = m);
}
function levhaMalzeme(mobil) { if (levhaM) return levhaM; const t = levhaDoku(mobil); levhaM = AYAR.malzeme?.('bina', { map: t, emissiveMap: t, emissive: new THREE.Color('#ffffff'), emissiveIntensity: 0 }, THREE) ?? new THREE.MeshStandardMaterial({ map: t, roughness: 0.6 }); levhaM.userData.outlineParameters = { visible: false }; return levhaM; }

function yuru(zemin) { if (D.zemin === zemin) return; D.zemin = zemin; const eski = zemin.yuzeyY; if (!eski) return; zemin.yuzeyY = (x, z, ...k) => { const y = eski.call(zemin, x, z, ...k), h = kot(x, z, zemin); return h !== null && h > y ? h : y; }; } // teker ve ayak çizilen yüzün üstünde
function bolgeKur(i, zemin, { mobil = false } = {}) {
  const G = D.bolge[i], q0 = G.yer[0], o0 = [q0.x, zemin.y(q0.x, q0.z), q0.z], A = new Orgu(o0), L = new LevhaOrgu(o0), kati = [], grup = new THREE.Group(); grup.name = 'cevre_yolu'; yuru(zemin);
  for (const [p, a, b, dar] of G.dilim) refujCiz(A, p, a, b, dar, zemin); for (const a of G.ada) adaCiz(A, a, zemin);
  const yolY = (x, z) => yolKot(zemin, x, z) ?? zemin.y(x, z) + 0.5, o = { A, L, kati, mobil, uc, kenar, yolY, zeminY: (x, z) => kot(x, z, zemin) ?? yolKot(zemin, x, z) ?? zemin.y(x, z), Y: (x, z) => kot(x, z, zemin, 0.4) ?? yolY(x, z), boru: (p, q) => boru(A, p, q, 0.035, 0.033, R.direk, mobil ? 5 : 7) }; for (const ciz of G.sus) ciz(o); if (G.cali) caliCiz(A, G.cali, zemin, mobil);
  const m = new THREE.Mesh(A.geometri(), malzemeKur()); m.name = 'cevre_yolu'; m.position.set(...o0); m.receiveShadow = true; m.castShadow = !mobil; grup.add(m); let ucgen = m.geometry.index.count / 3;
  if (L.n) { const l = new THREE.Mesh(L.geometri(), levhaMalzeme(mobil)); l.name = 'cevre_levha'; l.position.set(...o0); grup.add(l); ucgen += l.geometry.index.count / 3; }
  grup.updateMatrixWorld(true); grup.traverse((c) => { c.matrixAutoUpdate = false; }); if (kati.length) katiEkle(zemin, kati);
  const l = grup.children[1], ort = l && l.geometry.boundingSphere, uzak = mobil ? 700 : 1800; // levhalar uzakta çizilmez (bir pikselden küçük)
  return { grup, sayi: { cizim: grup.children.length, ucgen }, geceAyarla(g) { U.uCyGece.value = g; if (levhaM) levhaM.emissiveIntensity = g * 0.32; }, konum(px, pz) { if (l) l.visible = Math.hypot(o0[0] + ort.center.x - px, o0[2] + ort.center.z - pz) - ort.radius < uzak; } };
}

// batı kavşağının doğu kolundaki yaya üst geçidi (uyduda döşemesi ve orta ayağı seçiliyor; merdivenlerin boyu, yükseklik ve renk TAHMİN). Yapının kendisi kavsak-yapi.js'ten
const GECIT = { a: [-7337.5, -2557.2], b: [-7304.8, -2501.6], inis: [[-7348.6, -2552.9], [-7316.1, -2497.6]], orta: [-7322.6, -2531.9], en: 0.9, renk: '#8c98a6', koyu: '#626c78' };
const gecitBos = (x, z) => [[GECIT.a, GECIT.inis[0]], [GECIT.b, GECIT.inis[1]]].some(([a, b]) => { const dx = b[0] - a[0], dz = b[1] - a[1], t = sikis(((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz), 0, 1); return Math.hypot(a[0] + dx * t - x, a[1] + dz * t - z) < 1.6; });
function gecitKur(zemin, { mobil = false } = {}) {
  const { a, b, inis, orta: m } = GECIT, R = bolumKur('bati_gecit', [['gecit', [-7321, -2529.4], (B) => { ustGecit(B, a, b, inis, GECIT); const y = Math.max(B.Y(...a), B.Y(...b), B.Y((a[0] + b[0]) / 2, (a[1] + b[1]) / 2)) + 5.9; B.boru([m[0], B.Y(...m) - 0.4, m[1]], [m[0], y - 0.3, m[1]], 0.32, GECIT.koyu, { m: mobil ? 8 : 12 }); B.engel.push([...m, m[0] + 0.01, m[1], 0.36]); }]], { y: (x, z) => zemin.y(x, z) }, mobil);
  katiEkle(zemin, R.engel); const uzak = mobil ? 420 : 1500; return { grup: R.grup, sayi: R.sayi, geceAyarla: R.geceAyarla, konum(px, pz) { R.grup.visible = Math.hypot(px + 7321, pz + 2529.4) < uzak; } };
}

const YERLER = Array.from({ length: YER_SAY }, () => []);
export const CEVRE_YOLU = [{ yer: [], veri: cevreYoluVeri, bos: (x, z) => !!bul(x, z, 0.3), kur: () => ({ grup: new THREE.Group() }) }, ...YERLER.map((yer, i) => ({ yer, kur: (zemin, o) => bolgeKur(i, zemin, o) })), { yer: [{ x: -7321, z: -2529.4, r: 45 }], bos: gecitBos, kur: gecitKur }];
export const cevreDurum = () => D; // denetim betikleri
