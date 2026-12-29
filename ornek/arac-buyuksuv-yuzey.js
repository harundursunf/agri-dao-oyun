// Büyük lüks arazi aracının gövde yüzeyi ve ölçüleri (arac-buyuksuv.js çizer). Ölçüler tek bir fotoğraftan, kamerası çözülerek
// çıkarıldı: dingil 2,998, lastik yarıçapı 0,402, boy ~4,93, en ~2,03 (aynasız), yükseklik ~1,76.
// Gövde iki yüzeyden oluşur: KABUK (burun, yanlar + yan camlar, arka: yatay kesiti üstelips) ve ÜST (kaput, ön cam, tavan: y = H(x, z)).
// İkisi birbirini kestiği yerde birleşir (omuz çizgisi T).
// Yerel eksenler: +Z ileri, +X sol, +Y yukarı; lastiklerin altı y = 0. Yalnız x ≥ 0 yarısı tanımlı.
import { egri, yumusak } from './arac-ortak.js';

export const ON_AKS = 1.560, ARKA_AKS = -1.438, R_TEKER = 0.402;
export const ZCF = 1.45, ZCR = -1.62; // burun ve arka üstelipslerinin merkezi

// Çamurluk ağzı: tam daire (ic: açıklık, dis: bandın dış kırığı), yalnız eşiğe inen kollar açılır (açı: 0 yukarı, + ileri; derece)
export const KEMER = [
  { zw: ON_AKS, yc: 0.402, xi: 0.60, ic: egri([[-125, 0.485], [-95, 0.466], [-60, 0.461], [0, 0.460], [60, 0.461], [95, 0.464], [125, 0.472]]), dis: egri([[-125, 0.562], [-95, 0.542], [-60, 0.526], [-25, 0.513], [0, 0.510], [25, 0.511], [60, 0.516], [95, 0.522], [125, 0.532]]) },
  { zw: ARKA_AKS, yc: 0.402, xi: 0.60, ic: egri([[-125, 0.466], [-95, 0.455], [-60, 0.449], [0, 0.449], [30, 0.458], [60, 0.480], [95, 0.545], [125, 0.612]]), dis: egri([[-125, 0.522], [-95, 0.508], [-60, 0.499], [0, 0.498], [30, 0.508], [60, 0.531], [95, 0.590], [125, 0.652]]) },
];
export const kemerAci = (km, z, y) => Math.atan2(z - km.zw, y - km.yc) * 180 / Math.PI;
// Çamurluk ağzına işaretli uzaklık (içeride eksi); dis: bandın dış kenarına göre
export const kemerUzak = (km, z, y, dis = false) => Math.hypot(z - km.zw, y - km.yc) - (dis ? km.dis : km.ic)(kemerAci(km, z, y));

// Eğriyi s ölçeğinde yumuşatır (Gauss): parlak sacda yansımayı kıran eğrilik basamakları kalmasın
function puruzsuz(f, a, b, s) {
  const h = s / 4, n = Math.ceil((b - a) / h) + 1, T = [], W = Array.from({ length: 25 }, (_, k) => Math.exp(-(((k - 12) * h / s) ** 2) / 2)), top = W.reduce((x, y) => x + y, 0);
  const g = (x) => (x < a ? 2 * f(a) - f(2 * a - x) : x > b ? 2 * f(b) - f(2 * b - x) : f(x)); // uçlarda doğru uzatma
  for (let i = -1; i <= n + 1; i++) { let t = 0; for (let k = 0; k < 25; k++) t += W[k] * g(a + (i + k - 12) * h); T.push(t / top); }
  return (x) => { const u = Math.min(n - 1e-6, Math.max(0, (x - a) / h)), i = Math.floor(u), t = u - i, p = T[i], q = T[i + 1], r = T[i + 2], v = T[i + 3]; return q + 0.5 * t * (r - p + t * (2 * p - 5 * q + 4 * r - v + t * (3 * (q - r) + v - p))); };
}

// Bel kırığı: fardan stopa kesintisiz çizgi (kaputun yan ek yeri de budur)
export const yK = egri([[-2.70, 1.155], [-1.90, 1.148], [-1.33, 1.138], [-0.78, 1.126], [-0.258, 1.115], [0.0, 1.1095], [0.438, 1.0940], [0.906, 1.0830], [1.352, 1.0680], [1.60, 1.0530], [1.75, 1.0380], [1.86, 1.0275], [2.00, 1.0170], [2.10, 1.0100], [2.19, 1.0050], [2.40, 1.000]]);
const Y0K = 1.112;
// Bel kırığına göre düzleştirilmiş yükseklik: kırık her z'de aynı yerde (Y0K) durur; altta kayma yavaşça eşik çizgisinin eğimine geçer
export const duzY = (z, y) => { const u = yumusak(0.55, 1.02, y), zz = Math.max(-2.0, Math.min(1.6, z)); return y - (yK(z) - Y0K) * u + 0.030 * (zz + 0.05) * (1 - u) * yumusak(0.20, 0.30, y); };

// Orta çizgi: burun (y → z) ve arka (y → z). Kaputtan yukarısı kaputun kendi eğrisinin devamıdır
const zF = puruzsuz(egri([[0.180, 2.270], [0.235, 2.320], [0.275, 2.332], [0.337, 2.336], [0.480, 2.362], [0.590, 2.366], [0.700, 2.362], [0.780, 2.356], [0.845, 2.346], [0.900, 2.326], [0.960, 2.284], [1.000, 2.252], [1.039, 2.217], [1.061, 2.190], [1.088, 2.150], [1.112, 2.105], [1.133, 2.060], [1.165, 1.950], [1.240, 1.740], [1.400, 1.560]]), 0.18, 1.4, 0.008);
const zR = puruzsuz(egri([[0.200, -2.300], [0.270, -2.430], [0.340, -2.500], [0.420, -2.530], [0.560, -2.545], [0.700, -2.542], [0.800, -2.525], [0.900, -2.502], [1.000, -2.480], [1.100, -2.458], [1.150, -2.446], [1.200, -2.425], [1.240, -2.400], [1.400, -2.290], [1.550, -2.185], [1.640, -2.115], [1.700, -2.060], [1.760, -1.980]]), 0.2, 1.76, 0.03);
const nF = puruzsuz(egri([[0.22, 3.2], [0.66, 3.2], [0.76, 3.02], [0.88, 2.55], [0.98, 2.42], [1.25, 2.40]]), 0.22, 1.25, 0.02);
const nR = puruzsuz(egri([[0.25, 2.7], [0.65, 2.6], [0.90, 2.5], [1.10, 2.5], [1.22, 2.6], [1.40, 2.7], [1.70, 2.8]]), 0.25, 1.7, 0.04);
// Yan duvarın yarı genişliği (kapı ortası, düzleştirilmiş y → x)
const W0 = egri([[0.180, 0.880], [0.225, 0.920], [0.255, 0.950], [0.280, 0.970], [0.310, 0.983], [0.345, 0.9880], [0.375, 0.9850], [0.405, 0.9765], [0.440, 0.9705], [0.500, 0.9690], [0.600, 0.9730], [0.720, 0.9815], [0.850, 0.9900], [0.950, 0.9940], [1.022, 0.9935], [1.074, 0.9890], [Y0K, 0.9820], [1.127, 0.9750], [1.150, 0.9620], [1.173, 0.9440], [1.191, 0.9240], [1.203, 0.9070], [1.211, 0.8970],
  [1.250, 0.8810], [1.350, 0.8400], [1.450, 0.7975], [1.550, 0.7510], [1.620, 0.7160], [1.655, 0.6960], [1.680, 0.6760], [1.700, 0.6480], [1.715, 0.6100], [1.730, 0.5400]]);
// Uçlara doğru daralma: gövde ve cam kuşağı ayrı
const darOnG = puruzsuz(egri([[0.60, 0], [1.10, 0.004], [1.45, 0.010], [1.80, 0.020], [2.30, 0.030]]), 0.30, 2.50, 0.06), darOnC = egri([[-0.40, 0], [0.05, 0.020], [0.40, 0.041], [0.85, 0.058], [1.40, 0.062]]);
const darArG = puruzsuz(egri([[-2.55, 0.070], [-2.10, 0.040], [-1.70, 0.016], [-1.30, 0.004], [-0.90, 0]]), -2.60, -0.60, 0.07), darArC = puruzsuz(egri([[-2.40, 0.110], [-2.00, 0.072], [-1.60, 0.040], [-1.20, 0.018], [-0.70, 0.004], [-0.30, 0]]), -2.50, 0, 0.07);

// Çamurluk kabarıklığı: sac dış kırığa doğru yükselir, kırıktan ağıza doğru bant hafif içeri döner. kab: yükseklik, son: sönme boyu (açıya göre)
const KABAR = [
  { kab: egri([[-125, 0.008], [-95, 0.016], [-60, 0.026], [0, 0.026], [30, 0.030], [60, 0.050], [85, 0.060], [105, 0.052], [125, 0.030]]), son: egri([[-60, 0.115], [20, 0.110], [60, 0.075], [125, 0.070]]) },
  { kab: egri([[-125, 0.018], [-95, 0.026], [-60, 0.028], [0, 0.026], [60, 0.024], [95, 0.014], [125, 0.006]]), son: () => 0.115 },
];
function kemerKabar(z, y) {
  let k = 0;
  for (let i = 0; i < 2; i++) {
    const km = KEMER[i], dz = z - km.zw, dy = y - km.yc, rr = dz * dz + dy * dy; if (rr > 0.7225) continue;
    const r = Math.sqrt(rr), a = kemerAci(km, z, y), R = km.dis(a), d = r - R, h = KABAR[i].kab(a);
    if (d > 0) k = Math.max(k, h * Math.exp(-((d / KABAR[i].son(a)) ** 2))); else k = Math.max(k, h - 0.014 * Math.min(1, -d / Math.max(0.02, R - km.ic(a))));
  }
  return k;
}
// Yan duvarın x'i (uç yuvarlaklığı hariç)
export function yanEn(z, y) {
  const d = duzY(z, y), c = yumusak(1.16, 1.30, d);
  let w = W0(d); if (c < 1) w -= (darOnG(z) + darArG(z) + (d > Y0K && z > 1.0 ? 0.35 * (d - Y0K) * yumusak(1.0, 1.5, z) : 0)) * (1 - c); if (c > 0) w -= (darOnC(z) + darArC(z) * (0.75 + 0.25 * yumusak(1.2, 1.6, d))) * c;
  return y < 1.255 ? w + kemerKabar(z, y) : w;
}
// Yatay kesit: φ = 0 uçta orta çizgi → π/2 yan duvar. on: burun mu, arka mı
export function ucNokta(on, y, fi) {
  const n = on ? nF(y) : nR(y), zc = on ? ZCF : ZCR, a = (on ? zF(y) : zR(y)) - zc;
  const s = Math.sin(fi), c = Math.cos(fi), r = Math.pow(Math.pow(s, n) + Math.pow(c, n), -1 / n), z = zc + a * r * c;
  return [yanEn(z, y) * r * s, y, z];
}
// Kabuğun kapalı denklemi: normal bunun eğiminden
function G(x, y, z) {
  const t = z > ZCF ? (z - ZCF) / (zF(y) - ZCF) : z < ZCR ? (z - ZCR) / (zR(y) - ZCR) : 0, n = z > ZCF ? nF(y) : z < ZCR ? nR(y) : 2.5;
  return Math.pow(Math.max(1e-6, x / yanEn(z, y)), n) + Math.pow(Math.max(0, t), n) - 1;
}

// ÜST: orta çizgi (z* → y; ön camda z* = z + yay), yanlara doğru düşüş
const YAY = 0.175; // ön camın plandaki yayı: x = 0,7'de 17,5 cm
const yC = egri([[-2.30, 1.555], [-2.18, 1.610], [-2.10, 1.637], [-2.00, 1.662], [-1.85, 1.684], [-1.60, 1.707], [-1.36, 1.721], [-1.00, 1.735], [-0.50, 1.743], [-0.10, 1.738], [0.05, 1.727], [0.12, 1.714], [0.18, 1.697], [0.25, 1.668], [0.369, 1.611], [0.50, 1.534], [0.65, 1.439], [0.80, 1.338], [0.92, 1.252], [0.955, 1.234], [1.00, 1.2310], [1.20, 1.2235], [1.50, 1.2040], [1.80, 1.1770], [2.00, 1.1475], [2.06, 1.1330], [2.11, 1.1130], [2.15, 1.0880], [2.19, 1.0610], [2.221, 1.0390], [2.248, 1.0000], [2.30, 0.900], [2.45, 0.60]]);
export const cw = (z) => yumusak(0.0, 0.20, z), hw = (z) => yumusak(0.84, 1.06, z); // ön cam ve ilerisi; kaput
export const camEz = (x, z) => z + cw(z) * YAY * (x / 0.7) ** 2; // ön camın yayı düzeltilmiş z'si
// Kaputun plandaki kenarı: burun köşesinde içeri kıvrılır
const kaputKenar = (z) => (z <= ZCF ? 0.975 : 0.975 * Math.pow(1 - Math.pow((Math.min(z, 1.95) - ZCF) / 0.79, 2.5), 0.4));
const kaputDus = egri([[0.80, 0.034], [1.00, 0.038], [1.20, 0.050], [1.50, 0.064], [1.70, 0.074], [1.85, 0.070], [2.05, 0.052], [2.25, 0.030]]);
const camKenar = egri([[0.0, 0.612], [0.126, 0.630], [0.359, 0.676], [0.530, 0.707], [0.689, 0.732], [0.800, 0.745], [1.0, 0.760]]); // ön direğin yuvarlanmaya başladığı yer (camın kenarı)
export function ustY(x, z) {
  x = Math.abs(x); const c = cw(z), h = hw(z), t = 1 - c, q = x / 0.7;
  const e = Math.max(0, (x - camKenar(z)) / 0.08) ** 2, u = Math.max(0, x - kaputKenar(z) + 0.150) / 0.10;
  const tavan = t * (0.030 * Math.pow(q, 2.4) + (0.020 + 0.004 * yumusak(-0.3, -1.0, z) + 0.010 * yumusak(-1.2, -1.7, z)) * Math.max(0, (x - 0.50) / 0.14) ** 2);
  const cam = c * (1 - h) * (0.012 * q * q + 0.012 * e / (1 + 0.25 * e)); // ön direk: cam kenarından yan cama yuvarlanır
  const zb = z + c * (1 - h) * YAY * q * q + h * 0.135 * (x / 0.85) ** 2; // kaput çizgileri burnun kavsini izler
  const kaput = h * (kaputDus(z) * Math.pow(x / 0.85, 2.6) + (0.004 + 0.008 * yumusak(1.45, 1.80, z)) * u * u);
  return yC(zb) - tavan - cam - kaput;
}

export function normal(p, tur) {
  const e = 0.003; let n;
  if (tur === 1) n = [-(ustY(p[0] + e, p[2]) - ustY(Math.abs(p[0] - e), p[2])) / (2 * e), 1, -(ustY(p[0], p[2] + e) - ustY(p[0], p[2] - e)) / (2 * e)];
  else {
    const [x, y, z] = p;
    if (z + e < ZCF && z - e > ZCR) { const o = x / yanEn(z, y) / (2 * e); n = [x < 1e-4 ? 0 : 1, (yanEn(z, y - e) - yanEn(z, y + e)) * o, (yanEn(z - e, y) - yanEn(z + e, y)) * o]; } // yan duvar: eğimi doğrudan
    else { n = [G(x + e, y, z) - G(Math.max(0, x - e), y, z), G(x, y + e, z) - G(x, y - e, z), G(x, y, z + e) - G(x, y, z - e)]; if (x < 1e-4) n[0] = 0; }
  }
  const L = Math.hypot(n[0], n[1], n[2]) || 1; return [n[0] / L, n[1] / L, n[2] / L];
}

// Yan yüzeyde (kemer, kapı) verilen z, y için x (uç yuvarlaklığı dahil)
export function kabukX(z, y) {
  const w = yanEn(z, y), uc = z > ZCF ? (z - ZCF) / (zF(y) - ZCF) : z < ZCR ? (z - ZCR) / (zR(y) - ZCR) : 0;
  if (uc <= 0) return w; if (uc >= 1) return 0;
  const n = z > ZCF ? nF(y) : nR(y); return w * Math.pow(1 - Math.pow(uc, n), 1 / n);
}
// Ön ya da arka yüzde verilen x, y için z
export function kabukZ(on, x, y) {
  x = Math.abs(x); const zc = on ? ZCF : ZCR, a = (on ? zF(y) : zR(y)) - zc, n = on ? nF(y) : nR(y); let z = zc + a;
  for (let i = 0; i < 8; i++) { const t = Math.min(1, x / yanEn(z, y)); z = zc + a * Math.pow(Math.max(0, 1 - Math.pow(t, n)), 1 / n); }
  return z;
}

const altOn = 0.270, altYan = 0.262, altArka = 0.300;
// Sütunlar: burun ortası → sol yan → arka ortası. nf: burun, ns: yan, nr: arka adımı. Yanda sütunlar çamurluk kabarıklığında sık
export function sutunlar(nf, ns, nr) {
  const S = [], yog = (z) => 1 + 1.6 * Math.exp(-(((z - 1.25) / 0.38) ** 2)) + 1.6 * Math.exp(-(((z + 1.40) / 0.50) ** 2)) + 2.2 * Math.exp(-(((z - 0.62) / 0.34) ** 2)), top = [0], N = 400;
  for (let i = 1; i <= N; i++) top.push(top[i - 1] + yog(ZCF + (ZCR - ZCF) * (i - 0.5) / N));
  for (let i = 0; i < nf; i++) S.push({ on: true, fi: Math.PI / 2 * i / nf });
  for (let i = 0, k = 0; i <= ns; i++) { const h = top[N] * i / ns; while (k < N - 1 && top[k + 1] < h) k++; S.push({ z: ZCF + (ZCR - ZCF) * Math.min(1, (k + (h - top[k]) / (top[k + 1] - top[k])) / N) }); }
  for (let i = nr - 1; i >= 0; i--) S.push({ on: false, fi: Math.PI / 2 * i / nr });
  for (const s of S) {
    s.nokta = s.fi === undefined ? (y) => [yanEn(s.z, y), y, s.z] : (y) => ucNokta(s.on, y, s.fi);
    s.y0 = s.fi === undefined ? altYan : s.on ? altOn : altArka;
    let lo = 0.9, hi = 1.755; // kabukla üst yüzeyin kesiştiği yükseklik
    for (let k = 0; k < 28; k++) { const m = (lo + hi) / 2, p = s.nokta(m); if (ustY(p[0], p[2]) > m) lo = m; else hi = m; }
    s.yT = (lo + hi) / 2; s.T = s.nokta(s.yT);
  }
  return S;
}
// Satır yükseklikleri (düzleştirilmiş y): eşik ve bel kırığı çizgileri tam satıra düşer, kıvrımda sık, düzde seyrek. Bel kırığından omuza
// ve omuzdan tavana kalan pay oranla bölünür (ORT, UST): satırlar üst yüzeyle birleşme çizgisine koşut gider
const CIZGI = 1.112, OMUZ = 1.211;
const ALT = [[0.300, 0.345, 0.405, 0.480, 0.640, 0.820, 0.950, 1.040, 1.090, CIZGI],
  [0.285, 0.305, 0.325, 0.345, 0.372, 0.405, 0.440, 0.500, 0.590, 0.700, 0.800, 0.880, 0.945, 1.000, 1.045, 1.078, 1.098, CIZGI],
  [0.274, 0.286, 0.298, 0.310, 0.322, 0.334, 0.345, 0.356, 0.367, 0.378, 0.390, 0.403, 0.418, 0.436, 0.460, 0.495, 0.540, 0.595, 0.655, 0.715, 0.770, 0.820, 0.865, 0.903, 0.935, 0.962, 0.985, 1.005, 1.022, 1.038, 1.053, 1.066, 1.078, 1.089, 1.098, 1.1055, CIZGI]];
const ORT = [[0.5, 1], [0.15, 0.38, 0.62, 0.82, 1], [0.06, 0.14, 0.235, 0.335, 0.44, 0.545, 0.645, 0.735, 0.82, 0.905, 1]];
const UST = [[0.33, 0.66, 1], [0.10, 0.28, 0.50, 0.72, 0.90, 1], [0.025, 0.06, 0.11, 0.18, 0.27, 0.37, 0.47, 0.57, 0.67, 0.76, 0.84, 0.90, 0.95, 0.98, 1]];
// Omuz çizgisinde iki yüzeyin ortak normali
export function omuzNormal(p) { const a = normal(p, 0), b = normal(p, 1), n = [a[0] + b[0], a[1] + b[1], a[2] + b[2]], L = Math.hypot(...n); return n.map((q) => q / L); }

// Bütün yarım gövde: sac nesnesine iki ızgara. L: ayrıntı (0-2), halka: üst yüzeyin halka sayısı
export function govdeKur(sac, [nf, ns, nr], L, halka) {
  const S = sutunlar(nf, ns, nr), n = S.length;
  for (const s of S) { // düzleştirilmiş yüksekliği verilen nokta: sütun boyunca kirişle arama (iki uç arası daralır)
    const d = s.fi === undefined ? (y) => duzY(s.z, y) : (y) => duzY(s.nokta(y)[2], y), d0 = d(s.y0) + 0.007, dU = d(s.yT);
    const bul = (h) => { let lo = s.y0, hi = s.yT, a = d0 - 0.007 - h, b = dU - h, yan = 0; if (a >= 0) return lo; if (b <= 0) return hi; for (let k = 0; k < 24 && hi - lo > 2e-7; k++) { const m = lo - a * (hi - lo) / (b - a), e = d(m) - h; if (Math.abs(e) < 1e-7) return m; if (e < 0) { lo = m; a = e; if (yan < 0) b /= 2; yan = -1; } else { hi = m; b = e; if (yan > 0) a /= 2; yan = 1; } } return (lo + hi) / 2; };
    s.ys = [s.y0]; for (const h of ALT[L]) s.ys.push(h < d0 ? s.y0 : bul(h));
    const a = s.ys[s.ys.length - 1], dT = d(s.yT), b = dT > OMUZ + 0.004 ? bul(OMUZ) : s.yT;
    for (const t of ORT[L]) s.ys.push(t === 1 ? b : a + (b - a) * t); for (const t of UST[L]) s.ys.push(t === 1 ? s.yT : b + (s.yT - b) * t);
  }
  const satir = S[0].ys.length - 1, tepe = (i, j) => S[j].yT - S[j].ys[i] < 1e-6;
  sac.izgara(satir + 1, n, (i, j) => (tepe(i, j) ? S[j].T : S[j].nokta(S[j].ys[i])), { tur: 0, ters: true, normaller: (i, j, p) => (tepe(i, j) ? omuzNormal(p) : null) });
  sac.izgara(halka + 1, n, (i, j) => {
    if (i === 0) return S[j].T;
    const t = Math.pow(i / halka, 1.25), T = S[j].T, zs = Math.max(-1.70, Math.min(1.75, T[2])), x = T[0] * (1 - t), z = T[2] + (zs - T[2]) * t;
    return [x, ustY(x, z), z];
  }, { tur: 1, ters: true, normaller: (i, j, p) => (i === 0 ? omuzNormal(p) : null) });
  return S;
}
