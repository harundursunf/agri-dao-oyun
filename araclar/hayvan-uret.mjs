// At, katır ve eşek modellerini üretir: node araclar/hayvan-uret.mjs [at katir esek]   → ornek/modeller/hayvan/<tür>.bin
// Gövde kas kas yuvarlak parçalardan (uzaklık alanı) kurulup tek parça deriye çevrilir; iskelet ağırlıkları parçalardan
// çıkar. Yele ve kuyruk tutam tutam; kilim, eyer, semer, kolan ve başlık hayvanın gövdesine giydirilir. Hepsi kodla, hazır model yok.
// Sadeleştirme için meshoptimizer ister (npm i --no-save meshoptimizer); GitHub'da koşulur (araclar/uzak.mjs). Oyun yalnız .bin'i okur (ornek/binek.js).
import fs from 'node:fs';
import path from 'node:path';
import { MeshoptSimplifier as MS } from 'meshoptimizer';
await MS.ready;
const CIK = path.join(import.meta.dirname, '../ornek/modeller/hayvan'); fs.mkdirSync(CIK, { recursive: true });

// ---- vektör ----
const ek = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], ck = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], ol = (a, k) => [a[0] * k, a[1] * k, a[2] * k];
const nok = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], vek = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const boy = (a) => Math.hypot(a[0], a[1], a[2]), bir = (a) => ol(a, 1 / (boy(a) || 1)), ara = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
const smo = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
const smin = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * 0.25; };
const rastgele = (s) => () => { s = (s + 0x6d2b79f5) >>> 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t ^= t + Math.imul(t ^ (t >>> 7), 61 | t); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };

// ---- uzaklık parçaları (x ekseninde sx kadar basık olabilir) ----
function koni(a, b, r1, r2, sx = 1) { // iki küreyi saran yuvarlak koni
  const cx = (a[0] + b[0]) / 2, A = [cx + (a[0] - cx) / sx, a[1], a[2]], B = [cx + (b[0] - cx) / sx, b[1], b[2]];
  const ba = ck(B, A), l2 = nok(ba, ba), rr = r1 - r2, a2 = l2 - rr * rr, il2 = 1 / l2, m = Math.min(1, sx);
  return (x, y, z) => {
    const px = cx + (x - cx) / sx - A[0], py = y - A[1], pz = z - A[2], h = px * ba[0] + py * ba[1] + pz * ba[2], w = h - l2;
    const ux = px * l2 - ba[0] * h, uy = py * l2 - ba[1] * h, uz = pz * l2 - ba[2] * h, x2 = ux * ux + uy * uy + uz * uz, y2 = h * h * l2, z2 = w * w * l2, k = Math.sign(rr) * rr * rr * x2;
    let d; if (Math.sign(w) * a2 * z2 > k) d = Math.sqrt(x2 + z2) * il2 - r2; else if (Math.sign(h) * a2 * y2 < k) d = Math.sqrt(x2 + y2) * il2 - r1; else d = (Math.sqrt(x2 * a2 * il2) + h * rr) * il2 - r1;
    return d * m;
  };
}
function elips(c, r, e1 = [0, 1, 0], e2 = [0, 0, 1]) { // e1, e2: ikinci ve üçüncü yarıçapın yönü (yandan bakış düzleminde)
  return (x, y, z) => {
    const px = x - c[0], py = y - c[1], pz = z - c[2], u = px / r[0], v = (py * e1[1] + pz * e1[2]) / r[1], w = (py * e2[1] + pz * e2[2]) / r[2];
    const k0 = Math.hypot(u, v, w), k1 = Math.hypot(u / r[0], v / r[1], w / r[2]); return k1 < 1e-9 ? -Math.min(...r) : (k0 * (k0 - 1)) / k1;
  };
}

// ---- tür ölçüleri (at birimiyle, +z ileri, omuz ~1,55 m; türün boyunu oyun ölçekler) ----
const TUR = {
  at: { bas: 1, boyunR: 1, boyunBoy: 1, sagri: 1, karin: 1, cidago: 1, bacak: 1, kulak: 0.17, kulakEn: 0.036, yele: 'uzun', tohum: 41 },
  katir: { bas: 1.08, boyunR: 0.92, boyunBoy: 0.97, sagri: 0.95, karin: 1.0, cidago: 0.55, bacak: 0.95, kulak: 0.27, kulakEn: 0.042, yele: 'kisa', tohum: 57 },
  esek: { bas: 1.24, boyunR: 0.88, boyunBoy: 0.86, sagri: 0.9, karin: 1.07, cidago: 0.15, bacak: 0.93, kulak: 0.37, kulakEn: 0.056, yele: 'dik', tohum: 73 },
};
const KEMIK = ['govde', 'boyun1', 'boyun2', 'bas', 'kulakL', 'kulakR', 'kuyruk1', 'kuyruk2', 'kuyruk3', 'kolL', 'incikL', 'bilekL', 'kolR', 'incikR', 'bilekR', 'butL', 'baldirL', 'arkaIncikL', 'arkaBilekL', 'butR', 'baldirR', 'arkaIncikR', 'arkaBilekR'];
const UST = [-1, 0, 1, 2, 3, 3, 0, 6, 7, 0, 9, 10, 0, 12, 13, 0, 15, 16, 17, 0, 19, 20, 21];

function kur(tur) {
  const T = TUR[tur], bR = T.boyunR, S = T.sagri, B = T.bacak, L = []; // L: [ad, uzaklık, yumuşaklık, {kemik: ağırlık}] (yalnız sol yan; sağ yan ayna)
  const e = (ad, f, k, w) => L.push({ ad, f, k, w });
  // gövde
  e('gogus', elips([0, 1.16, 0.36], [0.228, 0.33, 0.335]), 0.02, { 0: 1 });
  e('fici', elips([0, 1.155 - (T.karin - 1) * 0.35, -0.04], [0.283 * T.karin, 0.322 * T.karin, 0.6]), 0.12, { 0: 1 });
  e('sirt', koni([0, 1.36, 0.25], [0, 1.365, -0.4], 0.125, 0.15), 0.1, { 0: 1 });
  e('cidago', elips([0, 1.33 + 0.075 * T.cidago, 0.36], [0.07, 0.14, 0.27]), 0.12, { 0: 1 });
  e('sagri', elips([0, 1.335, -0.44], [0.17 * S, 0.185, 0.3]), 0.1, { 0: 1 });
  e('but', elips([0.115 * S, 1.215, -0.5], [0.165 * S, 0.265, 0.275]), 0.08, { 0: 0.6, 15: 0.4 });
  e('dos', elips([0.08, 1.1, 0.585], [0.1, 0.165, 0.115]), 0.09, { 0: 0.75, 9: 0.25 });
  e('kurek', koni([0.13, 1.4, 0.34], [0.16, 1.12, 0.565], 0.07, 0.095, 0.75), 0.07, { 0: 0.5, 9: 0.5 });
  // boyun: tabandan enseye
  const bb = T.boyunBoy, b0 = [0, 1.29, 0.5], b1 = [0, 1.29 + 0.33 * bb, 0.5 + 0.35 * bb], b2 = [0, 1.29 + 0.6 * bb, 0.5 + 0.55 * bb];
  e('boyunAlt', koni(b0, b1, 0.212 * bR, 0.146 * bR, 0.6), 0.17, { 0: 0.35, 1: 0.65 });
  e('boyunUst', koni(b1, b2, 0.146 * bR, 0.1 * bR, 0.6), 0.05, { 2: 1 });
  // baş: enseden buruna yerel eksen (s: boyunca, t: alın yönü)
  const H = T.bas, P = ek(b2, [0, 0.045, 0.035]), d = bir([0, -0.77, 0.64]), n = [0, 0.64, 0.77], bas = (x, s, t) => [x * H, P[1] + (d[1] * s + n[1] * t) * H, P[2] + (d[2] * s + n[2] * t) * H];
  const g = (ad, f, k, w = { 3: 1 }) => e(ad, f, k * H, w);
  g('kafa', koni(bas(0, 0.03, -0.005), bas(0, 0.19, 0.0), 0.08 * H, 0.086 * H, 0.92), 0.07, { 2: 0.25, 3: 0.75 });
  g('ganas', elips(bas(0.042, 0.165, -0.08), [0.04 * H, 0.1 * H, 0.082 * H], d, n), 0.04);
  g('yuz', koni(bas(0, 0.17, 0.018), bas(0, 0.45, 0.004), 0.072 * H, 0.046 * H, 0.86), 0.05);
  g('cene', koni(bas(0, 0.21, -0.092), bas(0, 0.475, -0.044), 0.036 * H, 0.027 * H, 1.1), 0.05);
  g('burun', elips(bas(0, 0.495, -0.008), [0.05 * H, 0.064 * H, 0.054 * H], d, n), 0.035);
  g('altdudak', elips(bas(0, 0.505, -0.056), [0.03 * H, 0.034 * H, 0.022 * H], d, n), 0.02);
  g('delikEt', elips(bas(0.033, 0.522, 0.018), [0.02 * H, 0.028 * H, 0.02 * H], d, n), 0.02);
  g('kas', elips(bas(0.066, 0.165, 0.042), [0.02 * H, 0.042 * H, 0.02 * H], d, n), 0.03);
  g('elmacik', koni(bas(0.056, 0.2, -0.012), bas(0.046, 0.33, -0.004), 0.018 * H, 0.012 * H), 0.03);
  // ön bacak
  const k = (r) => r * B;
  e('pazi', koni([0.162, 1.08, 0.57], [0.158, 0.94, 0.45], 0.092, k(0.09)), 0.07, { 9: 0.85, 0: 0.15 });
  e('onkol', koni([0.158, 0.93, 0.47], [0.152, 0.57, 0.5], k(0.082), k(0.043), 0.88), 0.05, { 9: 1 });
  e('diz', elips([0.152, 0.505, 0.507], [k(0.043), 0.064, k(0.046)]), 0.03, { 9: 0.5, 10: 0.5 });
  e('incik', koni([0.152, 0.46, 0.503], [0.152, 0.2, 0.497], k(0.031), k(0.03), 0.82), 0.025, { 10: 1 });
  e('kiris', koni([0.152, 0.46, 0.475], [0.152, 0.19, 0.463], k(0.019), k(0.021), 0.9), 0.018, { 10: 1 });
  e('topuk', elips([0.152, 0.163, 0.49], [k(0.036), 0.043, k(0.046)]), 0.022, { 10: 0.5, 11: 0.5 });
  e('bilek', koni([0.152, 0.15, 0.5], [0.152, 0.085, 0.543], k(0.031), k(0.037)), 0.02, { 11: 1 });
  e('toynak', koni([0.152, 0.072, 0.548], [0.152, 0.012, 0.572], k(0.046), k(0.06)), 0.008, { 11: 1 });
  // arka bacak
  e('uyluk', koni([0.145 * S, 1.16, -0.49], [0.158 * S, 0.94, -0.42], 0.18, k(0.115), 0.78), 0.08, { 15: 0.8, 0: 0.2 });
  e('uylukArka', koni([0.11 * S, 1.2, -0.655], [0.13 * S, 0.84, -0.645], 0.12, k(0.068), 0.8), 0.07, { 15: 0.85, 0: 0.15 });
  e('baldir', koni([0.155 * S, 0.9, -0.485], [0.145 * S, 0.645, -0.715], k(0.1), k(0.047), 0.78), 0.06, { 16: 1 });
  e('asil', koni([0.145 * S, 0.8, -0.675], [0.145 * S, 0.655, -0.8], k(0.026), k(0.02)), 0.03, { 16: 1 });
  e('ardiz', elips([0.145 * S, 0.575, -0.765], [k(0.042), 0.072, k(0.05)]), 0.03, { 16: 0.5, 17: 0.5 });
  e('okce', koni([0.145 * S, 0.655, -0.8], [0.145 * S, 0.56, -0.81], k(0.021), k(0.026)), 0.025, { 16: 0.4, 17: 0.6 });
  e('arkaIncik', koni([0.145 * S, 0.53, -0.768], [0.145 * S, 0.215, -0.757], k(0.036), k(0.032), 0.82), 0.025, { 17: 1 });
  e('arkaKiris', koni([0.145 * S, 0.52, -0.797], [0.145 * S, 0.2, -0.79], k(0.022), k(0.022), 0.9), 0.018, { 17: 1 });
  e('arkaTopuk', elips([0.145 * S, 0.173, -0.757], [k(0.037), 0.045, k(0.047)]), 0.022, { 17: 0.5, 18: 0.5 });
  e('arkaBilek', koni([0.145 * S, 0.155, -0.747], [0.145 * S, 0.085, -0.702], k(0.032), k(0.037)), 0.02, { 18: 1 });
  e('arkaToynak', koni([0.145 * S, 0.072, -0.697], [0.145 * S, 0.012, -0.672], k(0.046), k(0.059)), 0.008, { 18: 1 });
  e('kuyrukSap', koni([0, 1.42, -0.7], [0, 1.33, -0.815], 0.042, 0.028), 0.04, { 0: 0.4, 6: 0.6 });
  // çukurlar: burun deliği ve göz yuvası
  const delik = elips(bas(0.046, 0.535, 0.022), [0.012 * H, 0.02 * H, 0.01 * H], d, n), goz = bas(0.0735, 0.172, 0.03), yuva = elips(goz, [0.01 * H, 0.03 * H, 0.02 * H], d, n);
  const sdf = (x, y, z) => { const ax = Math.abs(x); let v = L[0].f(ax, y, z); for (let i = 1; i < L.length; i++) v = smin(v, L[i].f(ax, y, z), L[i].k); v = -smin(-v, delik(ax, y, z), 0.008); v = -smin(-v, yuva(ax, y, z), 0.01); return Math.max(v, -y); };
  const nor = (p, h = 0.004) => bir([sdf(p[0] + h, p[1], p[2]) - sdf(p[0] - h, p[1], p[2]), sdf(p[0], p[1] + h, p[2]) - sdf(p[0], p[1] - h, p[2]), sdf(p[0], p[1], p[2] + h) - sdf(p[0], p[1], p[2] - h)]);
  const eklem = [[0, 1.15, 0], [0, 1.31, 0.52], b1, ek(b2, [0, 0.02, 0.0]), bas(0.05, 0.0, 0.0), bas(-0.05, 0.0, 0.0), [0, 1.4, -0.73], [0, 1.08, -0.9], [0, 0.78, -0.92],
    [0.155, 1.25, 0.52], [0.152, 0.505, 0.505], [0.152, 0.163, 0.49], [-0.155, 1.25, 0.52], [-0.152, 0.505, 0.505], [-0.152, 0.163, 0.49],
    [0.14 * S, 1.27, -0.5], [0.155 * S, 0.94, -0.42], [0.145 * S, 0.58, -0.768], [0.145 * S, 0.173, -0.757], [-0.14 * S, 1.27, -0.5], [-0.155 * S, 0.94, -0.42], [-0.145 * S, 0.58, -0.768], [-0.145 * S, 0.173, -0.757]];
  const sagKemik = (i) => (i >= 9 && i <= 11) || (i >= 15 && i <= 18) ? (i <= 11 ? i + 3 : i + 4) : i;
  const agirlik = (p) => { // iskelet ağırlığı: en yakın parçaların kemikleri, uzaklıkla sönerek
    const W = new Float64Array(KEMIK.length), D = []; let en = 1e9;
    for (const q of L) { const a = q.f(p[0], p[1], p[2]), b = q.f(-p[0], p[1], p[2]); D.push([a, b]); en = Math.min(en, a, b); }
    L.forEach((q, i) => { for (const [d0, sag] of [[D[i][0], false], [D[i][1], true]]) { const w = Math.exp(-(d0 - en) / 0.028); if (w > 0.004) for (const [b, k0] of Object.entries(q.w)) W[sag ? sagKemik(+b) : +b] += w * k0 * (Object.keys(q.w).every((o) => +o < 9) ? 0.5 : 1); } });
    return dort([...W].map((w, i) => [i, w]));
  };
  return { T, tur, sdf, nor, eklem, agirlik, bas, goz, d, n, H, b0, b1, b2, S, enseYon: bir(ck(b2, b0)) };
}
const dort = (c) => { const s = c.filter((q) => q[1] > 1e-4).sort((a, b) => b[1] - a[1]).slice(0, 4), t = s.reduce((a, q) => a + q[1], 0) || 1; while (s.length < 4) s.push([0, 0]); return s.map(([i, w]) => [i, w / t]); };

// ---- uzaklık alanından deri: önce kaba kutularla ayıkla, sonra yüzey ağı ----
function yuzeyAgi(sdf, x0, x1, h) {
  const N = x0.map((v, i) => Math.ceil((x1[i] - v) / h) + 1), [nx, ny, nz] = N, D = new Float32Array(nx * ny * nz), id = (i, j, k) => i + nx * (j + ny * k), K = 5;
  for (let k = 0; k < nz; k += K) for (let j = 0; j < ny; j += K) for (let i = 0; i < nx; i += K) {
    const c = sdf(x0[0] + (i + K / 2) * h, x0[1] + (j + K / 2) * h, x0[2] + (k + K / 2) * h), uzak = Math.abs(c) > K * h * 0.87 * 1.6 + 0.04;
    for (let c3 = k; c3 < Math.min(nz, k + K); c3++) for (let b = j; b < Math.min(ny, j + K); b++) for (let a = i; a < Math.min(nx, i + K); a++) D[id(a, b, c3)] = uzak ? c : sdf(x0[0] + a * h, x0[1] + b * h, x0[2] + c3 * h);
  }
  const V = [], C = new Int32Array(nx * ny * nz).fill(-1), F = [], KOSE = [[0, 0, 0], [1, 0, 0], [0, 1, 0], [1, 1, 0], [0, 0, 1], [1, 0, 1], [0, 1, 1], [1, 1, 1]], KEN = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]];
  for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
    const v = KOSE.map(([a, b, c]) => D[id(i + a, j + b, k + c)]); const eksi = v.filter((q) => q < 0).length; if (!eksi || eksi === 8) continue;
    let s = [0, 0, 0], n = 0; for (const [a, b] of KEN) if (v[a] < 0 !== v[b] < 0) { const t = v[a] / (v[a] - v[b]); s = ek(s, ara(KOSE[a], KOSE[b], t)); n++; }
    C[id(i, j, k)] = V.length; V.push([x0[0] + (i + s[0] / n) * h, x0[1] + (j + s[1] / n) * h, x0[2] + (k + s[2] / n) * h]);
  }
  const dort4 = (a, b, c, d, ters) => { if (Math.min(a, b, c, d) < 0) return; if (ters) F.push(a, c, b, a, d, c); else F.push(a, b, c, a, c, d); };
  for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) {
    const v = D[id(i, j, k)] < 0;
    if (v !== D[id(i + 1, j, k)] < 0) dort4(C[id(i, j - 1, k - 1)], C[id(i, j, k - 1)], C[id(i, j, k)], C[id(i, j - 1, k)], !v);
    if (v !== D[id(i, j + 1, k)] < 0) dort4(C[id(i - 1, j, k - 1)], C[id(i - 1, j, k)], C[id(i, j, k)], C[id(i, j, k - 1)], !v);
    if (v !== D[id(i, j, k + 1)] < 0) dort4(C[id(i - 1, j - 1, k)], C[id(i, j - 1, k)], C[id(i, j, k)], C[id(i - 1, j, k)], !v);
  }
  return { V, F };
}

// ---- köşe biriktirici: konum, normal, ağırlık, [bölge, gölge, rasgele, pay], uv ----
// bölge: 0 post · 1 toynak · 2 göz · 3 yele/kuyruk · 4 kulak içi · 5 burun deliği · 6 göz kapağı · takımda: 0 kumaş, 1 deri, 2 maden, 3 ahşap, 4 ip, 5 boncuk
class Ag {
  constructor() { this.v = []; this.f = []; }
  kose(p, n, w, bolge = 0, golge = 1, ras = 0.5, uv = [0, 0]) { this.v.push({ p, n, w, bolge, golge, ras, uv }); return this.v.length - 1; }
  dortgen(a, b, c, d) { this.f.push(a, b, c, a, c, d); }
  izgara(sat, sut, f, { kapali = false } = {}) { // f(i, j) → köşe; normaller yüzeyden
    const i0 = this.v.length, f0 = this.f.length; for (let i = 0; i < sat; i++) for (let j = 0; j < sut; j++) this.v.push(f(i, j));
    const at = (i, j) => i0 + i * sut + (kapali ? j % (sut - 1) : j); const yer = (i, j) => this.v[i0 + i * sut + j].p;
    for (let i = 0; i < sat; i++) for (let j = 0; j < sut; j++) { const q = this.v[i0 + i * sut + j]; if (q.n) continue; const jm = kapali && j === 0 ? sut - 2 : Math.max(0, j - 1), jp = kapali && j === sut - 1 ? 1 : Math.min(sut - 1, j + 1); q.n = bir(vek(ck(yer(i, jp), yer(i, jm)), ck(yer(Math.min(sat - 1, i + 1), j), yer(Math.max(0, i - 1), j)))); }
    for (let i = 0; i < sat - 1; i++) for (let j = 0; j < sut - 1; j++) this.dortgen(at(i, j), at(i, j + 1), at(i + 1, j + 1), at(i + 1, j));
    // sarım denetimi: üçgenler, köşenin başvuru yönüne (yon ya da verilen normal) bakmalı; değilse çevrilir
    let t = 0; for (let q = f0; q < this.f.length; q += 3) { const [a, b, c] = [0, 1, 2].map((o) => this.v[this.f[q + o]]), m = vek(ck(b.p, a.p), ck(c.p, a.p)), y = ek(ek(a.yon ?? a.n, b.yon ?? b.n), c.yon ?? c.n); t += nok(m, y); }
    if (t < 0) for (let q = f0; q < this.f.length; q += 3) [this.f[q + 1], this.f[q + 2]] = [this.f[q + 2], this.f[q + 1]];
    for (let q = i0; q < this.v.length; q++) { const o = this.v[q]; if (o.yon && nok(o.n, o.yon) < -0.15) o.n = ol(o.n, -1); }
  }
}
// yol boyunca yassı tutam (yele, kuyruk): 4 köşeli kesit, uca doğru incelir
function tutam(ag, yol, en, kal, wF, ras, yan, bolge = 3) {
  const n = yol.length; ag.izgara(n, 5, (i, j) => {
    const T = bir(ck(yol[Math.min(n - 1, i + 1)], yol[Math.max(0, i - 1)])), Y = bir(ck(yan, ol(T, nok(yan, T)))), U = vek(T, Y), t = i / (n - 1), g = en * (i === n - 1 ? 0.12 : 0.72 + 0.45 * Math.sin(Math.PI * Math.min(1, t * 1.15 + 0.12))), k = kal * (1 - t * 0.6), a = -(j / 4) * Math.PI * 2, c = Math.cos(a), s = Math.sin(a);
    return { p: ek(yol[i], ek(ol(Y, c * g), ol(U, s * k))), n: bir(ek(ol(Y, c * 0.55), ol(U, s))), w: wF(yol[i], t), bolge, golge: 0.62 + 0.38 * smo(0, 0.55, t), ras, uv: [0, t] };
  }, { kapali: true });
}

function sac(M, seyrek) { // yele, kâkül, kuyruk
  const { T, sdf, bas, b0, b1, b2, agirlik, S } = M, A = new Ag(), r = rastgele(T.tohum + (seyrek ? 9 : 0)), kat = seyrek ? 2.0 : 1;
  const tepe = (z, y) => { let v = y + 0.3; for (let i = 0; i < 60; i++) { const q = sdf(0, v, z); if (q < 0.002) break; v -= Math.max(0.002, q * 0.8); } return [0, v, z]; };
  const z0 = T.yele === 'uzun' ? 0.4 : 0.46, z1 = b2[2] - 0.005, n = Math.round((T.yele === 'uzun' ? 104 : T.yele === 'kisa' ? 58 : 62) / (seyrek ? 2.9 : 1));
  for (let i = 0; i < n; i++) for (const kt of T.yele === 'uzun' && !seyrek ? [0, 1] : [0]) {
    const u = (i + 0.5 * r()) / n, z = z0 + (z1 - z0) * u, y = b0[1] + (b2[1] - b0[1]) * u, k = tepe(z, y), w = agirlik(k), tn = bir(ck(tepe(z + 0.03, y + 0.03), k)), dis = M.nor(k);
    if (T.yele === 'dik' || (T.yele === 'kisa' && r() < 0.65)) { // dik kısa yele
      const L = (T.yele === 'dik' ? 0.075 : 0.07) * (0.8 + r() * 0.4) * smo(-0.05, 0.25, u) * (1.15 - 0.4 * u), yan = (r() - 0.5) * 0.05; tutam(A, [ek(k, ol(dis, -0.012)), ek(k, ek(ol(dis, L * 0.5), [yan * 0.4, 0, 0])), ek(k, ek(ek(ol(dis, L), ol(tn, -0.02)), [yan, 0, 0]))], 0.017 * kat, 0.007, () => w, r(), tn); continue;
    }
    const yan = i % 5 < 2 ? 1 : -1, L = (yan > 0 ? 0.78 : 1) * (T.yele === 'uzun' ? 0.25 : 0.11) * (0.72 + r() * 0.5) * (0.65 + 0.6 * Math.sin(Math.PI * Math.min(1, u * 0.85 + 0.12))), yol = [ek(k, ol(dis, -0.01))]; let p = ek(k, ek(ol(dis, 0.012 + 0.008 * kt), [yan * 0.012, 0, 0])), yn = bir([yan * 1.1, 0.35, (r() - 0.5) * 0.3]); // tepeden yana aşağı, boyna değerek iner
    yol.push(p); for (let s = 0; s < 4; s++) { yn = bir(ek(yn, [yan * -0.12, -0.75, -0.12 + (r() - 0.5) * 0.25])); p = ek(p, ol(yn, L / 4)); const q = sdf(...p), pay = 0.008 + 0.01 * kt; if (q < pay) p = ek(p, ol(M.nor(p), pay - q)); yol.push(p); }
    tutam(A, yol, (0.013 + r() * 0.01) * kat, 0.0055, () => w, r(), tn);
  }
  if (T.yele !== 'dik') for (let i = 0; i < (seyrek ? 4 : 11); i++) { // alın kâkülü
    const x = (r() - 0.5) * 0.05, yol = [bas(x * 0.6, -0.015, 0.05)], L = T.yele === 'uzun' ? 0.2 : 0.09; for (let s = 1; s < 5; s++) { let p = bas(x * (0.8 + s * 0.28), -0.01 + (L * s) / 4, 0.092 - s * 0.004); const q = sdf(...p); p = ek(p, ol(M.nor(p), 0.008 - q)); yol.push(p); } tutam(A, yol, 0.013 * kat, 0.005, () => dort([[3, 1]]), r(), [1, 0, 0]);
  }
  // kuyruk: at ve katırda sapından dolgun döküm, eşekte ince sap ve uç püskülü
  const kw = (p) => { const y = p[1]; return dort([[6, smo(0.95, 1.2, y)], [7, smo(1.2, 0.98, y) * smo(0.68, 0.92, y)], [8, smo(0.92, 0.66, y)]]); };
  if (T.yele === 'dik') {
    const sap = [[0, 1.38, -0.75], [0, 1.27, -0.845], [0, 1.1, -0.88], [0, 0.95, -0.885], [0, 0.82, -0.88]]; tutam(A, sap, 0.026, 0.024, (p) => kw(p), 0.5, [1, 0, 0], 0);
    for (let i = 0; i < (seyrek ? 7 : 22); i++) { const a = r() * 6.28, q = 0.022 + r() * 0.012, L = 0.2 + r() * 0.13, c = [Math.cos(a) * q, 0, Math.sin(a) * q]; const y0 = 0.98 - r() * 0.14; tutam(A, [[c[0] * 0.3, y0 + 0.02, -0.885], ek([0, y0 - L * 0.35, -0.885], ol(c, 1.3)), ek([0, y0 - L * 0.7, -0.882], ol(c, 1.25)), ek([0, y0 - L, -0.88], ol(c, 0.5))], 0.014 * kat, 0.008, (p) => kw(p), r(), [Math.sin(a), 0, -Math.cos(a)]); }
  } else for (let i = 0; i < (seyrek ? 18 : 84); i++) {
    const a = r() * Math.PI * 2, q = Math.sqrt(r()), bol = T.yele === 'uzun' ? 1 : 0.72, y0 = 1.415 - r() * 0.13, zk = -0.74 - (1.415 - y0) * 0.72, uc = 0.42 + r() * 0.26 + (1 - bol) * 0.15, yol = [];
    for (let s = 0; s <= 5; s++) { const t = s / 5, y = y0 + (uc - y0) * t, sis = (0.022 + 0.062 * Math.sin(Math.PI * Math.min(1, t * 0.8 + 0.1))) * bol; yol.push([Math.cos(a) * q * sis, y + (t < 0.2 ? 0.012 : 0), zk - 0.155 * smo(0, 0.5, t) + 0.05 * smo(0.5, 1, t) + Math.sin(a) * q * sis]); }
    tutam(A, yol, 0.0145 * kat, 0.0075, (p) => kw(p), r(), [Math.sin(a), 0, -Math.cos(a)]);
  }
  return A;
}

function kulakVeGoz(M, az) {
  const { T, bas, d, n, H, goz } = M, A = new Ag();
  for (const s of [1, -1]) {
    const kb = bas(s * 0.05, 0.012, 0.012), yon = bir(ek(ek(ol(d, -1), ol(n, T.yele === 'dik' ? 0.02 : 0.22)), [s * (T.yele === 'uzun' ? 0.2 : 0.34), 0, 0])), ac = bir(ek(ol(n, 0.8), [s * 0.62, 0, 0])), F = bir(ck(ac, ol(yon, nok(ac, yon)))), Y = vek(yon, F), L = T.kulak * H, E = T.kulakEn * H, w = dort([[s > 0 ? 4 : 5, 1]]), sat = az ? 5 : 8, sut = az ? 5 : 9;
    for (const ic of [false, true]) A.izgara(sat, sut, (i, j) => { // dış ve iç yüz: öne açık yaprak
      const t = i / (sat - 1), a0 = (j / (sut - 1)) * 2 - 1, a = ic ? -a0 : a0, g = E * Math.pow(Math.sin(Math.PI * (0.2 + 0.79 * t)), 0.75) * (t > 0.99 ? 0.1 : 1), kiv = 1.9 - 1.0 * t, q = a * kiv, c = ek(kb, ek(ol(yon, L * t - 0.015), ol(F, -0.012 + L * 0.06 * Math.sin(t * 2.4))));
      const p = ek(c, ek(ol(Y, Math.sin(q) * g), ol(F, (1 - Math.cos(q)) * g * 0.8 + (ic ? 0.004 : 0)))); return { p, n: bir(ol(ek(ol(Y, Math.sin(q)), ol(F, -Math.cos(q))), ic ? -1 : 1)), w, bolge: ic ? 4 : 0, golge: ic ? 0.45 + 0.4 * t : 1, ras: 0.5, uv: [0, t] };
    });
    // göz: parlak küre + üst kapak
    let gx = 0.16 * H; while (M.sdf(gx, goz[1], goz[2]) > 0.0005) gx -= 0.0008; const yn = M.nor([gx, goz[1], goz[2]], 0.03), gr = 0.0245 * H, gc = [s * (gx - yn[0] * gr * 0.42), goz[1] - yn[1] * gr * 0.42, goz[2] - yn[2] * gr * 0.42], bw = dort([[3, 1]]), se = az ? 6 : 11, su = az ? 8 : 16;
    const kure = (c, R, bolge, f0, f1, eks) => { const U = bir(eks), V = bir(vek(U, [0, 0, 1])), W = vek(U, V); A.izgara(se, su + 1, (i, j) => { const f = Math.PI * (f0 + ((f1 - f0) * i) / (se - 1)), a = (j / su) * Math.PI * 2, v = ek(ol(U, Math.cos(f)), ek(ol(V, Math.cos(a) * Math.sin(f)), ol(W, Math.sin(a) * Math.sin(f)))); return { p: ek(c, ol(v, R)), n: v, w: bw, bolge, golge: 1, ras: 0.5, uv: [0, 0] }; }, { kapali: true }); };
    kure(gc, gr, 2, 0, 1, [0, 1, 0]); kure(gc, gr * 1.1, 6, 0, 0.36, [s * 0.25, 1, 0.1]); kure(gc, gr * 1.07, 6, 0, 0.24, [s * 0.3, -1, 0.15]); // göz, üst ve alt kapak
  }
  return A;
}

// ---- takım: gövdeye giydirme ----
const RK = { kilim: [0, 0, 1, 0.5], deri: [0, 0.5, 0.5, 1], duz: [0.56, 0.56, 0.94, 0.94] }; // dokudaki yerleri
const uvAl = (R, u, v) => [R[0] + (R[2] - R[0]) * u, R[1] + (R[3] - R[1]) * v];
function takim(M, az) {
  const { T, tur, sdf, nor, agirlik, bas, d, n, H, b1, b2 } = M, A = new Ag(), r = rastgele(5), rijit = dort([[0, 1]]), bw = dort([[3, 1]]);
  const isin = (c, y, R, pay) => { let t = R; for (let i = 0; i < 90 && t > 0; i++) { const q = sdf(c[0] + y[0] * t, c[1] + y[1] * t, c[2] + y[2] * t); if (q < pay) break; t -= Math.max(0.0015, (q - pay) * 0.75); } return ek(c, ol(y, t)); };
  // sırttan yanlara inen yama: z0 → z1, yan boyu Y(v), kalınlık h(u, v); kenarı gövdeye kapanır
  const yama = ({ z0, z1, Y, h, sat, sut, R, bolge, w, tek = 0 }) => {
    const nv = sat + 2, nu = sut + 2, tablo = [];
    for (let i = 0; i < nv; i++) { const v = Math.min(1, Math.max(0, (i - 1) / (sat - 1))), z = z0 + (z1 - z0) * v, c = [0, 1.17, z], yon = (tek || 1), O = [[0, isin(c, [0, 1, 0], 0.5, 0.004)]]; let L = 0;
      for (const s of tek ? [yon] : [1, -1]) { const o = [[0, O[0][1]]]; L = 0; for (let q = 1; q <= 60; q++) { const a = (q / 60) * 2.35, p = isin(c, [Math.sin(a) * s, Math.cos(a), 0], 0.55, 0.004); L += boy(ck(p, o[o.length - 1][1])); o.push([L, p]); } tablo[i] ??= {}; tablo[i][s] = o; } }
    const bul = (o, L) => { let q = 1; while (q < o.length - 1 && o[q][0] < L) q++; const t = Math.min(1, Math.max(0, (L - o[q - 1][0]) / (o[q][0] - o[q - 1][0] || 1))); return ara(o[q - 1][1], o[q][1], t); };
    A.izgara(nv, nu, (i, j) => {
      const v = Math.min(1, Math.max(0, (i - 1) / (sat - 1))), u0 = Math.min(1, Math.max(0, (j - 1) / (sut - 1))), kenar = i === 0 || j === 0 || i === nv - 1 || j === nu - 1; let u, L, s;
      if (tek) { const [a, b] = Y(v); s = tek; L = a + (b - a) * (tek > 0 ? 1 - u0 : u0); u = tek > 0 ? 1 - u0 : u0; } else { u = 1 - u0 * 2; s = u >= 0 ? 1 : -1; L = Math.abs(u) * Y(v); }
      const p0 = bul(tablo[i][s], L), nn = nor(p0, 0.02), p = ek(p0, ol(nn, kenar ? -0.004 : h(u, v)));
      return { p, yon: nn, w: w === 'deri' ? agirlik(p0) : rijit, bolge, golge: kenar ? 0.55 : 1, ras: 0.5, uv: uvAl(R, tek ? u : u0, v) };
    });
  };
  const kayis = (c, N, U, R, { en = 0.03, kal = 0.006, f0 = -Math.PI, f1 = Math.PI, seg = 40, bolge = 1, w = null, pay = 0.004, uv = RK.deri } = {}) => { // gövdeyi ya da başı saran kayış
    const S = vek(N, U); A.izgara(seg + 1, 4, (i, j) => { const f = f0 + ((f1 - f0) * i) / seg, y = ek(ol(U, Math.cos(f)), ol(S, Math.sin(f))), k = [-1, -1, 1, 1][j] * en * 0.5, q = isin(ek(c, ol(N, k)), y, R, j === 0 || j === 3 ? 0.0005 : pay + kal); return { p: q, yon: y, w: w ?? agirlik(q), bolge, golge: 1, ras: 0.5, uv: uvAl(uv, j / 3, (i / seg) * 0.95) }; });
  };
  const boru = (yol, R, bolge, wF, seg = az ? 4 : 6, uv = RK.duz) => { const nn = yol.length; A.izgara(nn, seg + 1, (i, j) => { const Tn = bir(ck(yol[Math.min(nn - 1, i + 1)], yol[Math.max(0, i - 1)])), Y = bir(vek(Math.abs(Tn[1]) > 0.9 ? [0, 0, 1] : [0, 1, 0], Tn)), U = vek(Tn, Y), a = (j / seg) * Math.PI * 2, rr = typeof R === 'function' ? R(i / (nn - 1)) : R, v = ek(ol(Y, Math.cos(a)), ol(U, Math.sin(a))); return { p: ek(yol[i], ol(v, rr)), n: v, w: wF(yol[i], i / (nn - 1)), bolge, golge: 1, ras: 0.5, uv: uvAl(uv, j / seg, (i / (nn - 1)) * 0.95) }; }, { kapali: true }); };
  const kure = (c, R, bolge, w) => { const se = az ? 5 : 7, su = az ? 6 : 10; A.izgara(se, su + 1, (i, j) => { const f = (i / (se - 1)) * Math.PI, a = -(j / su) * Math.PI * 2, v = [Math.cos(a) * Math.sin(f), Math.cos(f), Math.sin(a) * Math.sin(f)]; return { p: ek(c, ol(v, R)), n: v, w, bolge, golge: 1, ras: 0.5, uv: uvAl(RK.duz, 0.5, 0.5) }; }, { kapali: true }); };
  const q2 = az ? 0.55 : 1, hhh = (v) => Math.max(3, Math.round(v * q2));
  // kilim örtü ve alt kenar püskülleri
  const K0 = 0.27, K1 = tur === 'at' ? -0.36 : -0.42, KY = tur === 'at' ? 0.47 : 0.44;
  yama({ z0: K0, z1: K1, Y: () => KY, h: () => 0.013, sat: hhh(12), sut: hhh(24), R: RK.kilim, bolge: 0, w: 'deri' });
  if (tur === 'at') { // deri eyer: ön kaş, oturak, arka kaş, yan kanatlar
    const Y = (v) => 0.17 + 0.27 * smo(0.02, 0.2, v) * (1 - smo(0.56, 0.78, v));
    yama({ z0: 0.235, z1: -0.27, Y, sat: hhh(20), sut: hhh(24), R: RK.deri, bolge: 1, w: null, h: (u, v) => { const o = Math.abs(u) * Y(v), orta = Math.exp(-(o * o) / 0.0085), on = Math.exp(-((v - 0.09) ** 2) / 0.006), ar = Math.exp(-((v - 0.93) ** 2) / 0.007), L = smo(0.0, 0.06, v) * smo(1, 0.95, v); return 0.024 + 0.024 * Math.exp(-(o * o) / 0.02) + orta * (0.055 * on + 0.03) * (0.4 + 0.6 * L) + Math.exp(-(o * o) / 0.022) * 0.07 * ar; } });
    kayis([0, 1.16, 0.2], [0, 0, 1], [0, 1, 0], 0.55, { en: 0.075, f0: 0.95, f1: Math.PI * 2 - 0.95, seg: hhh(30), pay: 0.016 }); // kolan
    for (const s of [1, -1]) { // üzengi kayışı ve üzengi
      const u0 = isin([0, 1.17, 0.07], bir([s * 0.93, 0.36, 0]), 0.55, 0.045), u1 = [s * (Math.abs(u0[0]) + 0.02), 0.95, 0.075], o = []; for (let i = 0; i <= 5; i++) o.push(ara(u0, u1, i / 5)); o.forEach((p) => { const k = sdf(...p); if (k < 0.043) { const nn = nor(p, 0.02); p[0] += nn[0] * (0.043 - k); } });
      A.izgara(o.length, 4, (i, j) => ({ p: ek(o[i], [s * [0, 0.006, 0.006, 0][j], 0, [-1, -1, 1, 1][j] * 0.016 * -s]), yon: [s, 0, 0], w: rijit, bolge: 1, golge: 1, ras: 0.5, uv: uvAl(RK.deri, j / 3, i / 6) }));
      const c = ek(o[5], [s * 0.004, -0.075, 0]), y = []; for (let i = 0; i <= (az ? 10 : 18); i++) { const a = (i / (az ? 10 : 18)) * Math.PI * 2; y.push([c[0], c[1] + Math.max(-0.045, Math.cos(a) * 0.075), c[2] + Math.sin(a) * 0.062]); } boru(y, 0.0075, 2, () => rijit, az ? 4 : 6);
      A.izgara(3, 4, (i, j) => ({ p: [c[0] + (i - 1) * 0.026 * s, c[1] - 0.047 + (j === 1 || j === 2 ? 0.008 : 0), c[2] + (j / 3 - 0.5) * 0.11 * s], yon: [0, 1, 0], w: rijit, bolge: 2, golge: 1, ras: 0.5, uv: uvAl(RK.duz, 0.3, 0.3) }));
    }
    kayis([0, 1.26, 0.42], bir([0, 0.86, 0.5]), bir([0, 0.5, -0.86]), 0.62, { en: 0.034, f0: 0.9, f1: Math.PI * 2 - 0.9, seg: hhh(36), pay: 0.006 }); // göğüslük
    const gp = isin([0, 1.2, 0.5], bir([0, -0.22, 1]), 0.6, 0.012); kure(gp, 0.02, 2, agirlik(gp));
  } else { // semer: içi dolgun palan, tahta çatal kaşlar ve yan çıtalar
    yama({ z0: 0.23, z1: -0.33, Y: () => 0.36, sat: hhh(12), sut: hhh(20), R: [0.55, 0.55, 0.95, 0.95], bolge: 0, w: null, h: (u, v) => 0.03 + 0.045 * Math.pow(Math.max(0, Math.sin(Math.PI * (0.06 + 0.88 * v))), 0.5) * Math.pow(Math.max(0, 1 - Math.abs(u) ** 5), 0.6) * (0.85 + 0.15 * Math.abs(Math.sin(u * 9))) });
    for (const z of [0.15, -0.25]) { const y = []; for (let i = 0; i <= 14; i++) { const a = ((i / 14) * 2 - 1) * 1.05, p = isin([0, 1.17, z], [Math.sin(a), Math.cos(a), 0], 0.6, 0.082 + 0.05 * Math.exp(-a * a * 14)); y.push(p); } boru(y, (t) => 0.02 + 0.008 * Math.sin(Math.PI * t), 3, () => rijit); }
    for (const a of [-0.92, -0.52, 0.52, 0.92]) { const y = []; for (let i = 0; i <= 5; i++) { const z = 0.2 - i * 0.1; y.push(isin([0, 1.17, z], [Math.sin(a), Math.cos(a), 0], 0.6, 0.098)); } boru(y, 0.0125, 3, () => rijit); }
    kayis([0, 1.16, 0.12], [0, 0, 1], [0, 1, 0], 0.55, { en: 0.06, f0: 0.85, f1: Math.PI * 2 - 0.85, seg: hhh(30), bolge: 4, uv: [0.55, 0.55, 0.95, 0.95], pay: 0.016 });
    kayis([0, 1.2, -0.5], bir([0, 0.96, -0.28]), bir([0, 0.28, 0.96]), 0.62, { en: 0.035, f0: 0.75, f1: Math.PI * 2 - 0.75, seg: hhh(36), bolge: 4, uv: [0.55, 0.55, 0.95, 0.95], pay: 0.008 }); // kuskun: kalçayı saran bağ
  }
  // heybe: iki yanda kilim torba
  const HZ = tur === 'at' ? [-0.3, -0.58] : [-0.02, -0.36], HY = tur === 'at' ? [0.1, 0.42] : [0.3, 0.66], HK = tur === 'at' ? 0.075 : 0.12, HP = tur === 'at' ? 0.014 : 0.03;
  for (const s of [1, -1]) yama({ z0: HZ[0], z1: HZ[1], tek: s, Y: () => HY, sat: hhh(10), sut: hhh(12), R: [0.02, 0.02, 0.48, 0.48], bolge: 0, w: 'deri', h: (u, v) => HP + HK * Math.pow(Math.max(0, Math.sin(Math.PI * (0.04 + 0.92 * v))), 0.45) * Math.pow(Math.max(0, Math.sin(Math.PI * (0.08 + 0.86 * Math.pow(u, 0.8)))), 0.6) });
  if (tur === 'at') kayis([0, 1.2, -0.42], [0, 0, 1], [0, 1, 0], 0.55, { en: 0.2, f0: -0.5, f1: 0.5, seg: hhh(12), bolge: 0, uv: [0.02, 0.3, 0.48, 0.48], pay: 0.01 }); // iki torbayı bağlayan ağız
  // püsküller: kilimin ve heybenin alt kenarında
  const pus = (z, s, L, boyu, pay) => { let o = 0, p0 = isin([0, 1.17, z], [0, 1, 0], 0.55, 0.004), p = p0; for (let q = 1; q <= 80; q++) { const a = (q / 80) * 2.4, y = isin([0, 1.17, z], [Math.sin(a) * s, Math.cos(a), 0], 0.55, 0.004); o += boy(ck(y, p)); p = y; if (o >= L) break; } const nn = nor(p, 0.02), b = ek(p, ol(nn, pay)); tutam(A, [ek(b, [0, 0.012, 0]), ek(b, [s * 0.004, -boyu * 0.5, 0]), ek(b, [s * 0.003, -boyu, (r() - 0.5) * 0.012])], 0.0095, 0.005, () => agirlik(p), r(), [0, 0, 1], 0); for (let i = A.v.length - 15; i < A.v.length; i++) A.v[i].uv = uvAl(RK.kilim, 0.03, 0.1 + 0.8 * ((i * 7) % 5) / 5); };
  if (!az) for (const s of [1, -1]) for (let i = 0; i < 17; i++) pus(K0 - 0.015 - ((K0 - K1 - 0.03) * i) / 16, s, KY - 0.008, 0.052, 0.013);
  // başlık: burunluk, yanaklık, alınlık, dizgin; alında püskül ve nazar boncuğu
  const ip = tur === 'esek', bb = { w: bw, bolge: ip ? 4 : 1, uv: ip ? [0.55, 0.55, 0.95, 0.95] : RK.deri, kal: 0.004, pay: 0.003 }, R0 = 0.24 * H;
  kayis(bas(0, 0.35, -0.03), d, n, R0, { ...bb, en: 0.022 * H, seg: hhh(26) });
  { const a = bas(0, 0.045, 0.0), b = bas(0, 0.455, -0.045), y = bir(ck(b, a)), N = bir(vek([1, 0, 0], y)); kayis(ara(a, b, 0.5), N, ol(y, -1), 0.4 * H, { ...bb, en: 0.018 * H, seg: hhh(44) }); }
  kayis(bas(0, 0.092, -0.02), bir(ek(d, ol(n, 0.12))), n, R0, { ...bb, en: 0.02 * H, f0: -1.75, f1: 1.75, seg: hhh(18) });
  const al = isin(bas(0, 0.105, 0), n, 0.2 * H, 0.012); kure(al, 0.0135 * H, 5, bw);
  if (!az) for (let i = 0; i < 9; i++) { const x = (i / 8 - 0.5) * 0.105, p = isin(bas(x, 0.1, 0), n, 0.2 * H, 0.009), i0 = A.v.length; tutam(A, [p, ek(p, ol(d, 0.022 * H)), ek(p, ol(d, 0.045 * H))], 0.007 * H, 0.004, () => bw, r(), [1, 0, 0], 0); for (let q = i0; q < A.v.length; q++) A.v[q].uv = uvAl(RK.kilim, 0.03, 0.12 + (i % 3) * 0.3); }
  for (const s of [1, -1]) { // gem halkası ve dizgin (esekte yular ipi)
    const gx = isin(bas(0, 0.455, -0.045), [s, 0, 0], 0.2, 0.008), y = []; for (let i = 0; i <= 10; i++) { const a = (i / 10) * Math.PI * 2; y.push(ek(gx, ek(ol(d, Math.cos(a) * 0.024 * H), ol(n, Math.sin(a) * 0.024 * H)))); } boru(y, 0.0035 * H, 2, () => bw, 4);
    const son = tur === 'at' ? [s * 0.035, 1.575, 0.2] : [s * 0.06, 1.55, 0.18], o = [], m0 = [s * 0.17, (gx[1] + son[1]) / 2 - 0.13, (gx[2] + son[2]) / 2]; for (let i = 0; i <= 14; i++) { const t = i / 14; let p = ek(ek(ol(gx, (1 - t) ** 2), ol(m0, 2 * t * (1 - t))), ol(son, t * t)); const q = sdf(...p); if (q < 0.012 && t > 0.1) { const nn = nor(p, 0.02); p = ek(p, ol(nn, 0.012 - q)); } o.push(p); }
    boru(o, ip ? 0.0065 : 0.0048, ip ? 4 : 1, (p, t) => dort([[3, smo(0.45, 0.05, t)], [2, smo(0.05, 0.4, t) * smo(0.75, 0.45, t)], [1, smo(0.45, 0.7, t) * smo(1, 0.75, t)], [0, smo(0.7, 1, t)]]), 5);
  }
  return A;
}

// ---- birleştir, sadeleştir, yaz ----
function sadelestir(ag, hedef, ozel) { // özel: köşeden ek öznitelik (renk sınırları korunsun)
  const N = ag.v.length, P = new Float32Array(N * 3), Q = new Float32Array(N * (3 + ozel.n)); ag.v.forEach((q, i) => { P.set(q.p, i * 3); Q.set(q.n, i * (3 + ozel.n)); Q.set(ozel.f(q), i * (3 + ozel.n) + 3); });
  const [F] = MS.simplifyWithAttributes(new Uint32Array(ag.f), P, 3, Q, 3 + ozel.n, [0.35, 0.35, 0.35, ...Array(ozel.n).fill(0.5)], null, hedef * 3, 0.5, []); return F;
}
class Paket { constructor() { this.v = []; this.liste = []; }
  katman(...par) { const F = []; for (const [ag, f] of par) { const m = new Map(); for (const i of f ?? ag.f) { let j = ag._yer?.get(i) ?? m.get(i); if (j === undefined) { j = this.v.length; this.v.push(ag.v[i]); (ag._yer ??= new Map()).set(i, j); } F.push(j); } } this.liste.push(F); } }
function yaz(ad, M, deri, tk) {
  const parca = [], bas = { surum: 1, tur: ad, kemik: KEMIK, ust: UST, eklem: M.eklem.map((p) => p.map((v) => +v.toFixed(4))), basEksen: { P: M.bas(0, 0, 0), d: M.d, n: M.n, H: M.H }, ag: {} }; let ofs = 0;
  const koy = (buf) => { const b = Buffer.from(buf.buffer, buf.byteOffset, buf.byteLength), o = ofs; parca.push(b); ofs += b.length; const pay = (4 - (ofs % 4)) % 4; if (pay) { parca.push(Buffer.alloc(pay)); ofs += pay; } return o; };
  for (const [adi, pk] of [['deri', deri], ['takim', tk]]) {
    const N = pk.v.length, P = new Int16Array(N * 3), Nr = new Int8Array(N * 4), SI = new Uint8Array(N * 4), SW = new Uint8Array(N * 4), E = new Uint8Array(N * 4), UV = new Uint16Array(N * 2); if (N > 65535) throw new Error('çok köşe ' + N);
    pk.v.forEach((q, i) => { for (let a = 0; a < 3; a++) { P[i * 3 + a] = Math.round(q.p[a] * 8192); Nr[i * 4 + a] = Math.round(q.n[a] * 127); } const W = q.w.map((w) => Math.round(w[1] * 255)); W[0] += 255 - W.reduce((a, b) => a + b, 0); q.w.forEach((w, a) => { SI[i * 4 + a] = w[0]; SW[i * 4 + a] = W[a]; }); E.set([q.bolge, Math.round(Math.min(1, Math.max(0, q.golge)) * 255), Math.round(q.ras * 255), 0], i * 4); UV.set([Math.round(q.uv[0] * 65535), Math.round(q.uv[1] * 65535)], i * 2); });
    const I = new Uint16Array(pk.liste.flat()), k = []; let o = 0; for (const l of pk.liste) { k.push([o, l.length]); o += l.length; }
    bas.ag[adi] = { n: N, konum: koy(P), normal: koy(Nr), kemikNo: koy(SI), agirlik: koy(SW), ek: koy(E), uv: koy(UV), dizin: koy(I), dizinSay: I.length, katman: k };
  }
  const J = Buffer.from(JSON.stringify(bas)), u = Buffer.alloc(8); const dol = Buffer.alloc((4 - ((8 + J.length) % 4)) % 4, 32); u.writeUInt32LE(0x59564148, 0); u.writeUInt32LE(J.length + dol.length, 4);
  const f = path.join(CIK, ad + '.bin'); fs.writeFileSync(f, Buffer.concat([u, J, dol, ...parca])); return fs.statSync(f).size;
}

export { ek, ck, ol, nok, vek, boy, bir, ara, smo, smin, rastgele, koni, elips, yuzeyAgi, Ag, tutam, sadelestir, Paket }; // köy hayvanları da kullanır (ciftlik-uret.mjs)
const dogrudan = path.resolve(process.argv[1] ?? '') === import.meta.filename, istek = process.argv.slice(2).filter((a) => TUR[a]);
for (const ad of !dogrudan ? [] : istek.length ? istek : Object.keys(TUR)) {
  const t0 = Date.now(), M = kur(ad), { sdf, nor } = M, adim = +(process.env.ADIM ?? 0.0125), { V, F } = yuzeyAgi(sdf, [-0.42, -0.03, -0.92], [0.42, 2.25, 1.75], adim), A = new Ag(), rr = rastgele(3);
  for (const p of V) {
    for (let i = 0; i < 3; i++) { const q = sdf(...p), g = nor(p); for (let a = 0; a < 3; a++) p[a] -= g[a] * Math.max(-adim, Math.min(adim, q)); }
    const n = nor(p); let g = 0; [[0.02, 0.45], [0.05, 0.3], [0.11, 0.25]].forEach(([h, k]) => { g += k * Math.max(0, h - sdf(p[0] + n[0] * h, p[1] + n[1] * h, p[2] + n[2] * h)) / h; });
    const s = ck(p, M.bas(0, 0, 0)), bs = nok(s, M.d) / M.H, bt = nok(s, M.n) / M.H, delikMi = bs > 0.505 && bt > 0.002 && g > 0.42;
    A.kose(p, n, M.agirlik(p), p[1] < 0.078 ? 1 : delikMi ? 5 : 0, 1 - 0.75 * Math.min(1, g), rr());
  }
  A.f = F;
  const oz = { n: 4, f: (q) => { const s = ck(q.p, M.bas(0, 0, 0)), bs = nok(s, M.d) / M.H; return [q.bolge ? 1 : 0, smo(0.4, 0.5, bs), smo(0.27, 0.33, q.p[1]) * 0.6, q.golge * 0.5]; } };
  const L0 = sadelestir(A, 7200, oz), L1 = sadelestir(A, 2900, oz), L2 = sadelestir(A, 1000, oz), s0 = sac(M, false), s1 = sac(M, true), k0 = kulakVeGoz(M, false), k1 = kulakVeGoz(M, true);
  const deri = new Paket(); deri.katman([A, L0], [s0], [k0]); deri.katman([A, L1], [s1], [k1]); deri.katman([A, L2], [s1]);
  const t = takim(M, false), ta = takim(M, true), tk = new Paket(); tk.katman([t]); tk.katman([ta]); tk.katman([ta]);
  const nan = [...deri.v, ...tk.v].filter((q) => ![...q.p, ...q.n].every(Number.isFinite)).length, bayt = yaz(ad, M, deri, tk);
  let y0 = 9, y1 = -9, x1 = 0; for (const q of A.v) { y0 = Math.min(y0, q.p[1]); y1 = Math.max(y1, q.p[1]); x1 = Math.max(x1, q.p[0]); }
  console.log(`${ad}: ham ${F.length / 3} üçgen; deri ${deri.liste.map((l) => l.length / 3).join('/')} (${deri.v.length} köşe), takım ${tk.liste.map((l) => l.length / 3).join('/')} (${tk.v.length} köşe), ${(bayt / 1024).toFixed(0)} KB, en ${(x1 * 2).toFixed(2)} yükseklik ${y0.toFixed(2)}..${y1.toFixed(2)}, bozuk ${nan}, ${((Date.now() - t0) / 1000).toFixed(1)} sn`);
}
