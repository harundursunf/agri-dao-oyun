// Aile vanı gövdesinin yüzeyi ve ölçüleri (arac-ailevan.js çizer). Ölçüler gerçek bir aracın fotoğraflarından hesaplandı:
// boy 4,157, en 1,764 (aynasız), yükseklik 1,72, dingil 2,489, lastik 195/55 R16.
// Gövde iki yüzeyden oluşur: KABUK (burun, yanlar, arka: yatay kesiti üstelips) ve ÜST (kaput, ön cam, tavan: y = H(x, z)).
// İkisi birbirini kestiği yerde birleşir (omuz çizgisi T): kaput kenarı, ön direk, tavan kenarı.
// Yerel eksenler: +Z ileri, +X sol, +Y yukarı; lastiklerin altı y = 0. Yalnız x ≥ 0 yarısı tanımlı.
import { egri, yumusak } from './arac-ortak.js';

export const ON_AKS = 1.245, ARKA_AKS = -1.244, R_TEKER = 0.306;
export const KEMER = [{ zw: ON_AKS, yc: 0.312, r: 0.336, xi: 0.55 }, { zw: ARKA_AKS + 0.008, yc: 0.312, r: 0.358, xi: 0.57 }];
export const ZCF = 1.20, ZCR = -1.30; // burun ve arka üstelipslerinin merkezi

// Orta çizgi: burun (y → z) ve arka (y → z). Kaputtan yukarısı kaputun kendi eğrisinin devamıdır
const zF = egri([[0.150, 1.985], [0.207, 2.030], [0.232, 2.052], [0.262, 2.060], [0.288, 2.057], [0.318, 2.032], [0.400, 2.040], [0.480, 2.056], [0.540, 2.061], [0.578, 2.060], [0.604, 2.048], [0.640, 2.032], [0.700, 2.013], [0.760, 1.992], [0.800, 1.970], [0.837, 1.940], [0.862, 1.918], [0.895, 1.888], [0.927, 1.840], [0.970, 1.745], [1.000, 1.640], [1.060, 1.440], [1.200, 1.300]]);
const zR = egri([[0.200, -1.990], [0.270, -2.045], [0.310, -2.080], [0.360, -2.095], [0.420, -2.097], [0.470, -2.094], [0.492, -2.087], [0.511, -2.062], [0.527, -2.022], [0.545, -2.005], [0.640, -2.005], [0.760, -2.012], [0.850, -2.018], [0.950, -2.014], [1.030, -2.000], [1.080, -1.988], [1.120, -1.975], [1.235, -1.936], [1.400, -1.884], [1.550, -1.838], [1.620, -1.816], [1.650, -1.800], [1.672, -1.775], [1.700, -1.700]]);
const nF = egri([[0.20, 2.9], [0.45, 2.75], [0.66, 2.5], [0.80, 2.3], [1.00, 2.2]]);
const nR = egri([[0.25, 4.2], [0.50, 4.0], [0.75, 3.4], [1.00, 3.35], [1.17, 4.2], [1.32, 5.6], [1.66, 8.0]]);
// Yan duvarın yarı genişliği (kapı ortası, y → x) ve uçlara doğru daralması
const W0 = egri([[0.150, 0.800], [0.205, 0.826], [0.281, 0.852], [0.350, 0.864], [0.470, 0.868], [0.600, 0.873], [0.740, 0.8785], [0.850, 0.8800], [0.910, 0.8780], [0.960, 0.8700], [1.010, 0.8500], [1.063, 0.8270], [1.300, 0.7730], [1.560, 0.7140], [1.605, 0.7000], [1.640, 0.6800], [1.665, 0.6480], [1.690, 0.5600]]);
const daralOn = egri([[0.10, 0], [0.45, 0.010], [0.80, 0.034], [1.15, 0.062], [1.60, 0.075]]);
const daralArka = egri([[-2.10, 0.075], [-1.75, 0.046], [-1.44, 0.022], [-1.10, 0.006], [-0.80, 0]]);

// Kemer kabarıklığı: ağızdan ~14 cm dışarıda belirgin kırıkla başlar
function kemerKabar(z, y) {
  let k = 0;
  for (const km of KEMER) {
    const d = Math.hypot(z - km.zw, Math.max(0, y - km.yc)) - km.r;
    if (d > 0.17) continue;
    k = Math.max(k, 0.0135 * yumusak(0.150, 0.080, d));
  }
  return k;
}
// Omuz kırığı: kapı kollarının altından ön çamurluğa inen yumuşak çizgi
export const omuzY = egri([[-2.0, 1.035], [-1.15, 0.985], [-0.45, 0.925], [0.0, 0.888], [0.60, 0.838], [1.0, 0.800]]);
function omuz(z, y) {
  const g = yumusak(1.0, 0.7, z) * yumusak(-1.75, -1.35, z); if (g <= 0) return 0;
  const d = y - omuzY(z); return g * (0.0065 * Math.exp(-((d / 0.042) ** 2)) - 0.0030 * Math.exp(-(((d + 0.095) / 0.050) ** 2)));
}
// Yan duvarın x'i (uç yuvarlaklığı hariç)
export function yanEn(z, y) {
  const yu = yumusak(0.72, 0.95, y), ay = yumusak(0.45, 0.80, y);
  let w = W0(y) - daralOn(z) * yu * (1 - 0.45 * yumusak(1.1, 1.55, y)) - daralArka(z) * (0.35 + 0.65 * ay) * (1 - 0.35 * yumusak(1.2, 1.5, y));
  return w + kemerKabar(z, y) + omuz(z, y);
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

// ÜST: orta çizgi (z → y), yanlara doğru düşüş
const yC = egri([[-1.90, 1.600], [-1.83, 1.640], [-1.79, 1.660], [-1.72, 1.676], [-1.50, 1.696], [-1.00, 1.714], [-0.40, 1.712], [0.00, 1.692], [0.20, 1.668], [0.33, 1.636], [0.42, 1.598], [0.505, 1.548], [0.639, 1.465], [0.773, 1.377], [0.908, 1.288], [1.042, 1.197], [1.176, 1.103], [1.215, 1.076], [1.240, 1.066], [1.378, 1.028], [1.512, 0.998], [1.646, 0.968], [1.780, 0.927], [1.860, 0.893], [1.915, 0.862], [1.940, 0.844], [1.970, 0.820], [2.020, 0.770], [2.080, 0.700]]);
const xTa = egri([[-1.90, 0.640], [-1.60, 0.665], [-1.00, 0.680], [0.00, 0.680], [0.42, 0.695], [0.85, 0.755], [1.20, 0.800], [1.50, 0.800], [2.00, 0.780]]);
const sirtX = egri([[1.15, 0.640], [1.50, 0.545], [1.95, 0.400]]); // kaput sırtı: ön camın köşesinden ızgaranın yanına
export function ustY(x, z) {
  x = Math.abs(x);
  const cw = yumusak(0.05, 0.45, z), hw = yumusak(1.16, 1.32, z), rw = 1 - cw; // cw: ön cam ve ilerisi, hw: kaput, rw: tavan
  const q = x / 0.7, xe = xTa(z), e = Math.max(0, (x - (xe - 0.115)) / 0.115);
  return yC(z + cw * 0.12 * q * q) - rw * 0.030 * Math.pow(q, 2.2) - (rw * 0.026 + cw * (1 - hw) * 0.024) * e * e - hw * 0.066 * Math.pow(x / 0.8, 4) + hw * 0.0065 * yumusak(1.93, 1.80, z) * yumusak(sirtX(z) + 0.030, sirtX(z) - 0.030, x);
}
export const camEz = (x, z) => z + yumusak(0.05, 0.45, z) * 0.12 * (x / 0.7) ** 2; // ön camın yay derinliği düzeltilmiş z'si

export function normal(p, tur) {
  const e = 0.004; let n;
  if (tur === 1) n = [-(ustY(p[0] + e, p[2]) - ustY(Math.abs(p[0] - e), p[2])) / (2 * e), 1, -(ustY(p[0], p[2] + e) - ustY(p[0], p[2] - e)) / (2 * e)];
  else {
    const [x, y, z] = p; n = [G(x + e, y, z) - G(Math.max(0, x - e), y, z), G(x, y + e, z) - G(x, y - e, z), G(x, y, z + e) - G(x, y, z - e)];
    if (x < 1e-4) n[0] = 0;
  }
  const L = Math.hypot(...n) || 1; return n.map((q) => q / L);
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
  for (let i = 0; i < 6; i++) { const t = Math.min(1, x / yanEn(z, y)); z = zc + a * Math.pow(Math.max(0, 1 - Math.pow(t, n)), 1 / n); }
  return z;
}

const altOn = 0.207, altYan = 0.281, altArka = 0.292;
// Sütunlar: burun ortası → sol yan → arka ortası. nf: burun, ns: yan, nr: arka adımı
export function sutunlar(nf, ns, nr) {
  const S = [];
  for (let i = 0; i < nf; i++) S.push({ on: true, fi: Math.PI / 2 * i / nf });
  for (let i = 0; i <= ns; i++) S.push({ z: ZCF + (ZCR - ZCF) * i / ns });
  for (let i = nr - 1; i >= 0; i--) S.push({ on: false, fi: Math.PI / 2 * i / nr });
  for (const s of S) {
    s.nokta = s.fi === undefined ? (y) => [yanEn(s.z, y), y, s.z] : (y) => ucNokta(s.on, y, s.fi);
    s.y0 = s.fi === undefined ? altYan : s.on ? altOn : altArka;
    let lo = 0.6, hi = 1.70; // kabukla üst yüzeyin kesiştiği yükseklik
    for (let k = 0; k < 26; k++) { const m = (lo + hi) / 2, p = s.nokta(m); if (ustY(p[0], p[2]) > m) lo = m; else hi = m; }
    s.yT = (lo + hi) / 2; s.T = s.nokta(s.yT);
  }
  return S;
}
// Omuz çizgisinde iki yüzeyin ortak normali
export function omuzNormal(p) { const a = normal(p, 0), b = normal(p, 1), n = [a[0] + b[0], a[1] + b[1], a[2] + b[2]], L = Math.hypot(...n); return n.map((q) => q / L); }

// Bütün yarım gövde: sac nesnesine iki ızgara
export function govdeKur(sac, [nf, ns, nr], satir, halka) {
  const S = sutunlar(nf, ns, nr), n = S.length;
  sac.izgara(satir + 1, n, (i, j) => (i === satir ? S[j].T : S[j].nokta(S[j].y0 + (S[j].yT - S[j].y0) * i / satir)), { tur: 0, ters: true, normaller: (i, j, p) => (i === satir ? omuzNormal(p) : null) });
  sac.izgara(halka + 1, n, (i, j) => {
    if (i === 0) return S[j].T;
    const t = Math.pow(i / halka, 0.9), T = S[j].T, zs = Math.max(-1.45, Math.min(1.62, T[2])), x = T[0] * (1 - t), z = T[2] + (zs - T[2]) * t;
    return [x, ustY(x, z), z];
  }, { tur: 1, ters: true, normaller: (i, j, p) => (i === 0 ? omuzNormal(p) : null) });
  return S;
}
