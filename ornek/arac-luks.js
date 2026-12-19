// Lüks gran turizmo (2+2 coupé): markasız, özgün tasarım. Logo, amblem, kaput heykelciği ya da tanınır bir marka/model
// ayrıntısı yok: geniş, alçak, ince yatay krom çıtalı ızgara; ince LED farlar ve kendine özgü gündüz ışığı çizgisi; arkada
// boydan boya ince LED stop şeridi, dörtlü yuvarlak egzoz ve difüzör; krom cam çerçevesi, gömme kapı kolları, panoramik cam tavan.
// Gövde: kesitlerden pürüzsüz loft (alt süperelips + omuz ve kaput Bezier eğrileri, G1 sürekli), burun ve kuyruk süperelips
// kapaklarla kapanır; jant kemerleri gövdeden oyulur (köşeler çember üstüne taşınır); kabin (cam evi) aynı yüzeyden bölgelere ayrılır:
// cam, krom, boya ve iç döşeme aynı köşeleri paylaşır (dikiş yok). Normaller ızgaradan yumuşak hesaplanır.
// Malzemeler: boya MeshPhysicalMaterial (metalik, vernik/clearcoat), ayrıntı tek malzeme (köşe başına pürüzlülük/metallik +
// 10 lamba kanalı: far, stop, geri, sinyaller, plaka, iç, gündüz ışığı, ekran), tekerlekler tek InstancedMesh (dönme ve
// direksiyon açısı gölgelendiricide; kaliper dönmez), cam köşe saydamlıklı. Ortam yansıması: sahnenin ortamı (gökyüzü PMREM'i)
// yalnız bu aracın malzemelerine envMap olarak bağlanır; ortamı olmayan sahnede (garaj önizlemesi) küçük bir stüdyo PMREM'i üretilir.
// Yansımada yer ve sokak örtüsü: yataya ve aşağıya dönen yansımalar kararır (yanlar gökyüzünü krom gibi yansıtmaz).
// İç mekân: arac-ic.js aracIciKur (sürücü, direksiyon, 9-3 eller, ön kollar, kadranlar) + konyak deri kapitone koltuklar (2+2),
// ceviz şeritler, alüminyum ayrıntılar, otomatik vites seçici, gösterge yuvasından ortaya uzanan geniş dijital ekran, gece hafif
// amber ortam ışığı. Çizim: boya, ayrıntı (dış + lamba + iç), cam, tekerlek (4 örnek), plaka + direksiyon, eller, 2 ön kol, kafa
// = 10 (kabinde kafa yerine ibreler). Üçgen: bilgisayarda ~41 bin, telefonda ~9,8 bin; sade (ic: false) 5 çizim, ~5,5 bin.
// Sözleşme (araclar-modeller.js ile aynı):
//   luksArabaOlustur({ mobil, renk, plaka, ic, plakaMalzemesi }, bilgi?) →
//   { grup, tekerler, onlar, renkAyarla, plakaAyarla, lambalar(durum), farlar(gece), farNoktalari, stopNoktalari,
//     kabinGoz(v), direksiyon, ibreler, icGorunum, surusAyar }
// Yerel eksenler: +Z ileri, +X sol (sürücü), +Y yukarı; lastiklerin altı tam y = 0.
import * as THREE from './lib/three.module.js';
import { Ag, C, LAMBA, lambaMalzemesiKur, aracIciKur } from './arac-ic.js';

// Ağır (1.900 kg), çok güçlü, ~300 km/sa tepe hız, yumuşak süspansiyon
export const LUKS_SURUS = { maxHiz: 83, ivme: 20, fren: 21, donus: 0.96, agirlik: 1900, yerdenYukseklik: 0.13, tekerYaricap: 0.365, aks: 2.9 };

// ---------------------------------------------------------------------------------------------
// Ölçüler (m)
// ---------------------------------------------------------------------------------------------
const ON_AKS = 1.50, ARKA_AKS = -1.40, R_TEKER = 0.365;
const IZ_ON = 0.858, IZ_ARKA = 0.848;
const KEMER = [{ zw: ON_AKS, r: 0.41 }, { zw: ARKA_AKS, r: 0.418 }];
const Z_ON_KAP = 2.22, RC_ON = 0.18, M_ON = 3.0, YM_ON = 0.42;          // burun kapağı → uç z = 2.40
const Z_ARKA_KAP = -2.28, RC_ARKA = 0.12, M_ARKA = 4.2, YM_ARKA = 0.60; // kuyruk kapağı → uç z = -2.40
const Z_CAM_ON = 0.48, Z_CAM_ARKA = -1.84;                               // ön cam tabanı, arka cam tabanı
const Z_CAM_UST = -0.32, Z_TAVAN_ON = -0.42, Z_TAVAN_ARKA = -1.02, Z_ARKA_CAM_UST = -1.12;
const Z_BOLME = -0.86;                                                  // kapı camı / arka yan cam ayırıcı
const GOZ = [0.37, 1.05, -0.56];

// Köşe başına malzeme: [pürüzlülük, metallik]
const M = {
  KROM: [0.07, 1], ALU: [0.2, 1], ALU_MAT: [0.38, 0.9], JANT: [0.12, 1], JANT_KOYU: [0.36, 0.85], DISK: [0.42, 0.9],
  PARLAK_SIYAH: [0.1, 0.05], SIYAH: [0.55, 0], LASTIK: [0.86, 0], YANAK: [0.78, 0], LENS: [0.06, 0.4], LED: [0.2, 0],
  DERI: [0.48, 0], DERI_MAT: [0.62, 0], AHSAP: [0.16, 0], HALI: [0.95, 0], KARBON: [0.24, 0.3], EKRAN: [0.05, 0.1],
  KALIPER: [0.3, 0.2], KUMAS: [0.85, 0], IC_VARSAYILAN: [0.7, 0],
};
// Lamba kanalları (kanal özniteliği = kanal + 1; 0 = lamba değil). 0-6 arac-ic.js LAMBA ile aynı (ortak uL dizisi)
const K = { YOK: -1, FAR: LAMBA.FAR, STOP: LAMBA.STOP, GERI: LAMBA.GERI, SOL: LAMBA.SOL_SINYAL, SAG: LAMBA.SAG_SINYAL, PLAKA: LAMBA.PLAKA, IC: LAMBA.IC, GUNDUZ: 7, EKRAN: 8 };

// Renkler
const KOYU_KROM = '#1a1c20', KROM_R = '#e4e6e9', ALU_R = '#c9ccd0', SIYAH_R = '#0b0c0e', LASTIK_R = '#151618';
const KONYAK = '#5c2c13', KONYAK_KOYU = '#43200f', ESPRESSO = '#261b16', DIKIS = '#e2cfa6', CEVIZ = '#4a2812', CEVIZ_ACIK = '#6e3d1d';
const ALKANTARA = '#2d2824', HALI_R = '#1d1714';

// ---------------------------------------------------------------------------------------------
// Pürüzsüz profil eğrileri (tekdüze kübik, Fritsch–Carlson: aşma yok)
// ---------------------------------------------------------------------------------------------
function egri(noktalar) {
  const n = noktalar.length;
  const xs = noktalar.map((p) => p[0]), ys = noktalar.map((p) => p[1]);
  const d = [], m = new Array(n).fill(0);
  for (let i = 0; i < n - 1; i++) d.push((ys[i + 1] - ys[i]) / (xs[i + 1] - xs[i]));
  m[0] = d[0]; m[n - 1] = d[n - 2];
  for (let i = 1; i < n - 1; i++) m[i] = d[i - 1] * d[i] <= 0 ? 0 : (d[i - 1] + d[i]) * 0.5;
  for (let i = 0; i < n - 1; i++) {
    if (d[i] === 0) { m[i] = 0; m[i + 1] = 0; continue; }
    const a = m[i] / d[i], b = m[i + 1] / d[i], s = a * a + b * b;
    if (s > 9) { const t = 3 / Math.sqrt(s); m[i] = t * a * d[i]; m[i + 1] = t * b * d[i]; }
  }
  return (x) => {
    if (x <= xs[0]) return ys[0];
    if (x >= xs[n - 1]) return ys[n - 1];
    let lo = 0, hi = n - 1;
    while (hi - lo > 1) { const k = (lo + hi) >> 1; if (xs[k] > x) hi = k; else lo = k; }
    const h = xs[hi] - xs[lo], t = (x - xs[lo]) / h, t2 = t * t, t3 = t2 * t;
    return (2 * t3 - 3 * t2 + 1) * ys[lo] + (t3 - 2 * t2 + t) * h * m[lo] + (-2 * t3 + 3 * t2) * ys[hi] + (t3 - t2) * h * m[hi];
  };
}
const kuvvet = (a, e) => Math.pow(Math.max(0, a), e);
const yumusak = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const yumusakMin = (a, b, k = 0.02) => -k * Math.log(Math.exp(-a / k) + Math.exp(-b / k));
function bez(p0, p1, p2, p3, t) {
  const u = 1 - t, a = u * u * u, b = 3 * u * u * t, c = 3 * u * t * t, d = t * t * t;
  return [a * p0[0] + b * p1[0] + c * p2[0] + d * p3[0], a * p0[1] + b * p1[1] + c * p2[1] + d * p3[1]];
}

// Gövde profilleri (z → değer; z artan sırada)
const PR = {
  w: egri([[-2.30, 0.935], [-2.05, 0.975], [-1.75, 0.995], [-1.40, 1.0], [-1.05, 0.985], [-0.60, 0.958], [0.0, 0.952], [0.50, 0.958], [1.05, 0.97], [1.50, 0.973], [1.90, 0.95], [2.22, 0.90]]),
  yc: egri([[-2.30, 0.66], [-1.40, 0.68], [-0.70, 0.63], [0.0, 0.60], [0.6, 0.58], [1.5, 0.56], [2.22, 0.52]]),
  ybot: egri([[-2.30, 0.22], [-2.05, 0.18], [-1.75, 0.155], [-1.15, 0.142], [1.15, 0.142], [1.85, 0.15], [2.22, 0.17]]),
  ins: egri([[-2.30, 0.29], [-2.05, 0.265], [-1.84, 0.235], [-1.55, 0.20], [-1.25, 0.14], [-0.90, 0.09], [-0.30, 0.078], [0.30, 0.08], [0.48, 0.10], [0.90, 0.18], [1.50, 0.245], [1.90, 0.27], [2.22, 0.28]]),
  yb: egri([[-2.30, 0.93], [-2.05, 0.945], [-1.84, 0.935], [-1.40, 0.915], [-0.90, 0.90], [-0.20, 0.888], [0.48, 0.884], [0.90, 0.865], [1.50, 0.835], [1.90, 0.79], [2.22, 0.73]]),
  al: egri([[-2.30, 1.05], [-2.0, 1.0], [-1.84, 0.80], [-1.55, 0.62], [-1.25, 0.42], [-0.90, 0.30], [-0.20, 0.25], [0.30, 0.28], [0.48, 0.45], [0.80, 0.70], [1.50, 0.90], [2.22, 1.0]]),
  yt: egri([[-2.30, 0.985], [-2.10, 0.99], [-1.84, 0.978], [-1.20, 0.97], [-0.40, 0.955], [0.48, 0.922], [0.95, 0.89], [1.50, 0.855], [1.90, 0.815], [2.22, 0.755]]),
  // kabin
  ycl: egri([[-1.84, 0.978], [-1.60, 1.05], [-1.35, 1.15], [-1.12, 1.235], [-0.90, 1.295], [-0.62, 1.333], [-0.32, 1.318], [-0.12, 1.245], [0.10, 1.13], [0.30, 1.025], [0.48, 0.922]]),
  ag: egri([[-1.84, 0.55], [-1.45, 0.40], [-1.1, 0.24], [-0.5, 0.20], [0.1, 0.22], [0.48, 0.30]]),
  xt3: egri([[-1.84, 0.50], [-1.55, 0.50], [-1.12, 0.47], [-1.02, 0.45], [-0.42, 0.45], [-0.32, 0.53], [0.08, 0.64], [0.48, 0.70]]),
};

function kesit(z) {
  const w = PR.w(z), ins = PR.ins(z);
  return { z, w, yc: PR.yc(z), ybot: PR.ybot(z), xb: w - ins, yb: PR.yb(z), al: PR.al(z), yt: PR.yt(z), nl: 5.5 };
}
// Alt süperelips: a = 0 alt orta → a = 1 en geniş nokta (dik teğet)
function altN(k, a) {
  const th = (1 - a) * Math.PI * 0.5, p = 2 / k.nl;
  return [k.w * kuvvet(Math.sin(a * Math.PI * 0.5), p), k.yc - (k.yc - k.ybot) * kuvvet(Math.sin(th), p)];
}
// Yan (omuz): a = 0 en geniş nokta (dik) → a = 1 bel çizgisi (teğet açısı al)
function yanN(k, a) {
  const h = k.yb - k.yc, sa = Math.sin(k.al), ca = Math.cos(k.al), L = Math.hypot(k.w - k.xb, h) * 0.42;
  return bez([k.w, k.yc], [k.w, k.yc + h * 0.45], [k.xb + sa * L, k.yb - ca * L], [k.xb, k.yb], a);
}
// Üst (kaput / bagaj): a = 0 bel çizgisi (aynı teğet) → a = 1 orta (yatay)
function ustN(k, a) {
  const sa = Math.sin(k.al), ca = Math.cos(k.al), L = k.xb * 0.16;
  return bez([k.xb, k.yb], [k.xb - sa * L, k.yb + ca * L], [k.xb * 0.52, k.yt], [0, k.yt], a);
}
// Kabin (cam evi): t = 0 bel → t = 1 tavan ortası; uçlarda kaput/bagaj eğrisine karışır (β)
function kabinBeta(z) { return Math.min(yumusak(Z_CAM_ON, Z_CAM_ON - 0.10, z), yumusak(Z_CAM_ARKA, Z_CAM_ARKA + 0.12, z)); }
function kabinN(k, ycl, ag, beta, t) {
  const u = ustN(k, t);
  if (beta <= 0) return u;
  const h = Math.max(0.001, ycl - k.yb), sa = Math.sin(ag), ca = Math.cos(ag);
  const c = bez([k.xb, k.yb], [k.xb - sa * 0.92 * h, k.yb + ca * 0.92 * h], [k.xb * 0.62, ycl], [0, ycl], t);
  return [u[0] + (c[0] - u[0]) * beta, u[1] + (c[1] - u[1]) * beta];
}

// Yan yüzeyde (x > 0) verilen z ve y için nokta (alt + omuz bandı; y tekdüze artar)
function yanNokta(z, y) {
  const k = kesit(z);
  let f, lo = 0, hi = 1;
  if (y <= k.yc) f = (a) => altN(k, a); else f = (a) => yanN(k, a);
  for (let i = 0; i < 22; i++) { const m = (lo + hi) * 0.5; if (f(m)[1] < y) lo = m; else hi = m; }
  return f((lo + hi) * 0.5)[0];
}
// Kaput/bagaj üstünde verilen z ve x için y (x tekdüze azalır)
function ustNokta(z, x) {
  const k = kesit(z);
  let lo = 0, hi = 1;
  for (let i = 0; i < 22; i++) { const m = (lo + hi) * 0.5; if (ustN(k, m)[0] > x) lo = m; else hi = m; }
  return ustN(k, (lo + hi) * 0.5)[1];
}

// ---------------------------------------------------------------------------------------------
// Köşe biriktirici: konum, normal, renk, lamba kanalı, pürüzlülük/metallik, sabit (teker: dönmeyen parça)
// ---------------------------------------------------------------------------------------------
class Yigin {
  constructor() { this.P = []; this.N = []; this.C = []; this.K = []; this.R = []; this.S = []; this.c = new THREE.Color(); this.m = M.IC_VARSAYILAN; this.k = K.YOK; this.s = 0; this.ince = true; }
  ayar(renk, m = this.m, k = K.YOK) { this.c.copy(C(renk)); this.m = m ?? [0, 0]; this.k = k; return this; }
  kose(p, n) {
    this.P.push(p[0], p[1], p[2]); this.N.push(n[0], n[1], n[2]); this.C.push(this.c.r, this.c.g, this.c.b);
    this.K.push(this.k + 1); this.R.push(this.m[0], this.m[1]); this.S.push(this.s);
  }
  ucgen(a, b, c, na, nb, nc) { this.kose(a, na); this.kose(b, nb ?? na); this.kose(c, nc ?? na); }
  dortgen(a, b, c, d, n = null) {
    if (!n) {
      const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
      const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx, L = Math.hypot(nx, ny, nz) || 1;
      n = [nx / L, ny / L, nz / L];
    }
    this.ucgen(a, b, c, n); this.ucgen(a, c, d, n);
  }
  geo(g, mat = null) {
    const gg = g.index ? g.toNonIndexed() : g;
    if (mat) gg.applyMatrix4(mat);
    if (!gg.attributes.normal) gg.computeVertexNormals();
    const p = gg.attributes.position, n = gg.attributes.normal;
    for (let i = 0; i < p.count; i++) this.kose([p.getX(i), p.getY(i), p.getZ(i)], [n.getX(i), n.getY(i), n.getZ(i)]);
    if (gg !== g) gg.dispose();
    g.dispose();
    return this;
  }
  kutu(x0, x1, y0, y1, z0, z1) {
    const w = Math.abs(x1 - x0), h = Math.abs(y1 - y0), d = Math.abs(z1 - z0);
    if (w < 1e-4 || h < 1e-4 || d < 1e-4) return this;
    return this.geo(new THREE.BoxGeometry(w, h, d).translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2));
  }
  // Yuvarlatılmış kutu (köşe yarıçapı r); mat: isteğe bağlı dönüşüm
  yKutu(cx, cy, cz, w, h, d, r, seg = 2, mat = null) {
    r = Math.min(r, w * 0.5 - 1e-4, h * 0.5 - 1e-4, d * 0.5 - 1e-4);
    const g = new THREE.BoxGeometry(w, h, d, seg, seg, seg);
    const p = g.attributes.position, n = g.attributes.normal, hx = w / 2 - r, hy = h / 2 - r, hz = d / 2 - r;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
      const ix = Math.max(-hx, Math.min(hx, x)), iy = Math.max(-hy, Math.min(hy, y)), iz = Math.max(-hz, Math.min(hz, z));
      let dx = x - ix, dy = y - iy, dz = z - iz; const L = Math.hypot(dx, dy, dz);
      if (L > 1e-6) { dx /= L; dy /= L; dz /= L; } else { dx = n.getX(i); dy = n.getY(i); dz = n.getZ(i); }
      p.setXYZ(i, ix + dx * r, iy + dy * r, iz + dz * r); n.setXYZ(i, dx, dy, dz);
    }
    g.translate(cx, cy, cz);
    return this.geo(g, mat);
  }
  boru(a, b, r, seg = 8, r2 = r) {
    const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), L = A.distanceTo(B);
    if (L < 1e-4) return this;
    const g = new THREE.CylinderGeometry(r2, r, L, seg, 1, false);
    const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), B.clone().sub(A).normalize());
    return this.geo(g, new THREE.Matrix4().compose(A.add(B).multiplyScalar(0.5), q, new THREE.Vector3(1, 1, 1)));
  }
  // Yüzey üstünde şerit: noktalar + yüzey normalleri; gen genişlik, ofset normal yönünde kaldırma, kal kalınlık (yan yüzler)
  serit(noktalar, normaller, gen, ofset = 0.002, kal = 0) {
    const n = noktalar.length;
    if (n < 2) return this;
    if (!this.ince) { ofset += kal; kal = 0; }
    const sol = [], sag = [], solA = [], sagA = [];
    for (let i = 0; i < n; i++) {
      const p = noktalar[i], nn = normaller[i];
      const a = noktalar[Math.max(0, i - 1)], b = noktalar[Math.min(n - 1, i + 1)];
      let tx = b[0] - a[0], ty = b[1] - a[1], tz = b[2] - a[2];
      let sx = ty * nn[2] - tz * nn[1], sy = tz * nn[0] - tx * nn[2], sz = tx * nn[1] - ty * nn[0];
      const L = Math.hypot(sx, sy, sz) || 1; sx /= L; sy /= L; sz /= L;
      const o = ofset + kal, h = gen * 0.5;
      sol.push([p[0] + sx * h + nn[0] * o, p[1] + sy * h + nn[1] * o, p[2] + sz * h + nn[2] * o]);
      sag.push([p[0] - sx * h + nn[0] * o, p[1] - sy * h + nn[1] * o, p[2] - sz * h + nn[2] * o]);
      if (kal > 0) {
        solA.push([p[0] + sx * h + nn[0] * ofset, p[1] + sy * h + nn[1] * ofset, p[2] + sz * h + nn[2] * ofset]);
        sagA.push([p[0] - sx * h + nn[0] * ofset, p[1] - sy * h + nn[1] * ofset, p[2] - sz * h + nn[2] * ofset]);
      }
    }
    // sarım yönü: üçgen normali verilen yüzey normaliyle aynı yöne baksın
    const ters = (() => {
      const a = sol[0], b = sag[0], c = sag[1];
      const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
      const gx = uy * vz - uz * vy, gy = uz * vx - ux * vz, gz = ux * vy - uy * vx, n0 = normaller[0];
      return gx * n0[0] + gy * n0[1] + gz * n0[2] < 0;
    })();
    const L_ = ters ? sag : sol, R_ = ters ? sol : sag, LA = ters ? sagA : solA, RA = ters ? solA : sagA;
    for (let i = 0; i < n - 1; i++) {
      const na = normaller[i], nb = normaller[i + 1];
      this.ucgen(L_[i], R_[i], R_[i + 1], na, na, nb);
      this.ucgen(L_[i], R_[i + 1], L_[i + 1], na, nb, nb);
      if (kal > 0) {
        for (const [A, B] of [[LA, L_], [R_, RA]]) {
          this.dortgen(A[i], B[i], B[i + 1], A[i + 1]);
          this.dortgen(A[i], A[i + 1], B[i + 1], B[i]);
        }
      }
    }
    return this;
  }
  // Arac-ic.js Ag içeriğini aktar (renk eşleme, lamba kanalı ve malzeme)
  agAktar(ag, { esle = null, lamba = false, malzeme = null } = {}) {
    const anahtar = (r, g, b) => `${Math.round(r * 2000)},${Math.round(g * 2000)},${Math.round(b * 2000)}`;
    const tablo = new Map();
    if (esle) for (const [kaynak, hedef] of esle) { const c = C(kaynak); tablo.set(anahtar(c.r, c.g, c.b), { c: C(hedef[0]), m: hedef[1] }); }
    const varsM = malzeme ?? M.IC_VARSAYILAN;
    for (let i = 0, n = ag.P.length / 3; i < n; i++) {
      const r = ag.C[i * 3], g = ag.C[i * 3 + 1], b = ag.C[i * 3 + 2];
      const e = tablo.get(anahtar(r, g, b));
      this.P.push(ag.P[i * 3], ag.P[i * 3 + 1], ag.P[i * 3 + 2]);
      this.N.push(ag.N[i * 3], ag.N[i * 3 + 1], ag.N[i * 3 + 2]);
      if (e) this.C.push(e.c.r, e.c.g, e.c.b); else this.C.push(r, g, b);
      this.K.push(lamba ? ag.U[i * 2] + 1 : 0);
      const mm = e?.m ?? varsM; this.R.push(mm[0], mm[1]); this.S.push(0);
    }
    return this;
  }
  geometri({ sabit = false } = {}) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.P, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.N, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.C, 3));
    g.setAttribute('kanal', new THREE.Float32BufferAttribute(this.K, 1));
    g.setAttribute('pbr', new THREE.Float32BufferAttribute(this.R, 2));
    if (sabit) g.setAttribute('sabit', new THREE.Float32BufferAttribute(this.S, 1));
    g.computeBoundingSphere();
    return g;
  }
  get bos() { return this.P.length === 0; }
}

// ---------------------------------------------------------------------------------------------
// Malzemeler
// ---------------------------------------------------------------------------------------------
// Yer ve sokak örtüsü: gök ortamı ufukta ve ufuk altında da parlaktır; araç yan yüzleri ve altı gökyüzünü yansıtıp krom ya da
// soluk görünmesin. Yansıma vektörü yataya ve aşağıya döndükçe ortam ışığı azalır (yanlarda bina/sokak, altta yol ve gölge
// hissi; yukarı bakan kaput ve tavan gökyüzünü tam yansıtır)
const YER_ORTU = 'float yerOrtu( vec3 v ) { return mix( 0.12, 1.0, smoothstep( -0.2, 0.5, v.y ) ); }\n';
function yerYansimasi(sh) {
  const parca = THREE.ShaderChunk.envmap_physical_pars_fragment
    .replace('return envMapColor.rgb * envMapIntensity;', 'return envMapColor.rgb * envMapIntensity * yerOrtu( reflectVec );')
    .replace('return PI * envMapColor.rgb * envMapIntensity;', 'return PI * envMapColor.rgb * envMapIntensity * yerOrtu( worldNormal );');
  sh.fragmentShader = sh.fragmentShader.replace('#include <envmap_physical_pars_fragment>', YER_ORTU + parca);
}

// Köşe başına pürüzlülük/metallik (pbr) ve 10 kanallı lamba ışıması (kanal) — ayrıntı, lamba, iç mekân aynı çizimde
function ayrintiMalzemesi(uL, uSabit) {
  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6, metalness: 0.0 });
  mat.userData.outlineParameters = { visible: false };
  mat.onBeforeCompile = (sh) => {
    yerYansimasi(sh);
    sh.uniforms.uL = uL; sh.uniforms.uSabit = uSabit;
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nattribute float kanal;\nattribute vec2 pbr;\nvarying float vKanal;\nvarying vec2 vPbr;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvKanal = kanal;\nvPbr = pbr;');
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform float uL[7];\nuniform vec2 uSabit;\nvarying float vKanal;\nvarying vec2 vPbr;')
      .replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\nif (vPbr.x > 0.001) { roughnessFactor = vPbr.x; metalnessFactor = vPbr.y; }')
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
      {
        int li = int(floor(vKanal + 0.5)) - 1;
        float guc = 0.0;
        if (li >= 0) guc = li == 0 ? uL[0] : li == 1 ? uL[1] : li == 2 ? uL[2] : li == 3 ? uL[3] : li == 4 ? uL[4] : li == 5 ? uL[5] : li == 6 ? uL[6] : li == 7 ? uSabit.x : uSabit.y;
        totalEmissiveRadiance += diffuseColor.rgb * guc;
      }`);
  };
  mat.customProgramCacheKey = () => 'agrida-luks-ayrinti-v1';
  return mat;
}

// Tekerlek: 4 örnek tek çizim; dönme (x ekseni) ve direksiyon (y ekseni) gölgelendiricide (uTek[i] = açı, dönüş, genişlik, yan)
function tekerMalzemesi(uTek) {
  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6, metalness: 0.0 });
  mat.userData.outlineParameters = { visible: false };
  mat.onBeforeCompile = (sh) => {
    yerYansimasi(sh);
    sh.uniforms.uTek = uTek;
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', `#include <common>
attribute vec2 pbr;
attribute float sabit;
uniform vec4 uTek[4];
varying vec2 vPbr;
vec3 tekerDon(vec3 v, vec4 tk, bool nrm) {
  if (nrm) v.x /= tk.z; else v.x *= tk.z;
  if (sabit < 0.5) { float c = cos(tk.y), s = sin(tk.y); v = vec3(v.x, c * v.y - s * v.z, s * v.y + c * v.z); }
  if (tk.w < 0.0) v = vec3(-v.x, v.y, -v.z);
  float c2 = cos(tk.x), s2 = sin(tk.x);
  return vec3(c2 * v.x + s2 * v.z, v.y, -s2 * v.x + c2 * v.z);
}`)
      .replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\nobjectNormal = normalize(tekerDon(objectNormal, uTek[gl_InstanceID], true));')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\ntransformed = tekerDon(transformed, uTek[gl_InstanceID], false);\nvPbr = pbr;');
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec2 vPbr;')
      .replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\nif (vPbr.x > 0.001) { roughnessFactor = vPbr.x; metalnessFactor = vPbr.y; }');
  };
  mat.customProgramCacheKey = () => 'agrida-luks-teker-v1';
  return mat;
}

// Sahnede ortam yoksa (garaj önizlemesi): yumuşak stüdyo (degrade kubbe + ışık panelleri) → PMREM (çizici başına bir kez)
const YEDEK_ORTAM = new WeakMap();
function yedekOrtamIste(renderer) {
  if (YEDEK_ORTAM.has(renderer)) return YEDEK_ORTAM.get(renderer);
  YEDEK_ORTAM.set(renderer, null);
  setTimeout(() => { // çizim sırasında başka çizim başlatma
    try {
      const s = new THREE.Scene();
      const kubbe = new THREE.Mesh(new THREE.SphereGeometry(40, 32, 16), new THREE.ShaderMaterial({
        side: THREE.BackSide, depthWrite: false,
        vertexShader: 'varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
        fragmentShader: `varying vec3 vP; void main(){
          float y = vP.y;
          vec3 ust = vec3(0.55, 0.62, 0.72), ufuk = vec3(0.92, 0.9, 0.86), yer = vec3(0.07, 0.07, 0.075);
          vec3 c = y > 0.0 ? mix(ufuk, ust, pow(y, 0.6)) : mix(ufuk * 0.35, yer, pow(-y, 0.35));
          gl_FragColor = vec4(c, 1.0); }`,
      }));
      s.add(kubbe);
      const pm = new THREE.MeshBasicMaterial({ color: new THREE.Color(6, 6, 6), side: THREE.DoubleSide });
      const panel = (w, h, x, y, z, rx, ry) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), pm); m.position.set(x, y, z); m.rotation.set(rx, ry, 0); s.add(m); return m; };
      const ps = [panel(30, 6, 0, 18, 0, Math.PI / 2, 0), panel(5, 16, -22, 6, -4, 0, Math.PI / 2), panel(5, 16, 22, 6, 6, 0, -Math.PI / 2), panel(18, 3, 0, 8, -24, 0, 0)];
      const gen = new THREE.PMREMGenerator(renderer);
      YEDEK_ORTAM.set(renderer, gen.fromScene(s, 0.03).texture);
      gen.dispose();
      kubbe.geometry.dispose(); kubbe.material.dispose(); for (const p of ps) p.geometry.dispose(); pm.dispose();
    } catch (h) { /* ortamsız devam */ }
  }, 0);
  return null;
}
// Ortamı yalnız bu aracın malzemelerine bağla (sahne ortamı gündüz/gece değişir; yoğunluk ona göre)
function ortamBagla(mesh, liste) {
  mesh.onBeforeRender = (renderer, scene) => {
    let env = scene?.environment ?? null, guc = 1;
    if (env) guc = Math.min(1.15, Math.max(0.06, (scene.environmentIntensity ?? 1) * 7));
    else env = yedekOrtamIste(renderer);
    for (const [m, k] of liste) {
      if (!m.envMap !== !env) m.needsUpdate = true;
      m.envMap = env;
      m.envMapIntensity = guc * k;
    }
  };
}

function plakaYedekMalzeme(metin) {
  if (typeof document === 'undefined') return new THREE.MeshBasicMaterial({ color: '#f0eee6' });
  const c = document.createElement('canvas'); c.width = 256; c.height = 64;
  const x = c.getContext('2d');
  x.fillStyle = '#f5f4ee'; x.fillRect(0, 0, 256, 64);
  x.fillStyle = '#1b479e'; x.fillRect(0, 0, 32, 64);
  x.fillStyle = '#fff'; x.font = '700 16px Barlow SC, system-ui, Arial'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('TR', 16, 46);
  x.strokeStyle = '#181818'; x.lineWidth = 4; x.strokeRect(2, 2, 252, 60);
  x.fillStyle = '#141414'; x.font = '700 33px Barlow C, system-ui, Arial'; x.fillText(String(metin).slice(0, 12), 144, 34);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  return new THREE.MeshBasicMaterial({ map: t });
}

// ---------------------------------------------------------------------------------------------
// Izgara yüzey yardımcıları (konum dizisi + yumuşak normaller + hücre seçimi)
// ---------------------------------------------------------------------------------------------
function izgaraNormal(pos, satir, sutun, hucreler, ters) {
  const nor = new Float32Array(pos.length);
  const ekle = (a, b, c) => {
    const ax = pos[a * 3], ay = pos[a * 3 + 1], az = pos[a * 3 + 2];
    const ux = pos[b * 3] - ax, uy = pos[b * 3 + 1] - ay, uz = pos[b * 3 + 2] - az;
    const vx = pos[c * 3] - ax, vy = pos[c * 3 + 1] - ay, vz = pos[c * 3 + 2] - az;
    const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
    for (const i of [a, b, c]) { nor[i * 3] += nx; nor[i * 3 + 1] += ny; nor[i * 3 + 2] += nz; }
  };
  for (const [i, j] of hucreler) {
    const v00 = i * sutun + j, v01 = v00 + 1, v10 = v00 + sutun, v11 = v10 + 1;
    if (ters) { ekle(v00, v11, v10); ekle(v00, v01, v11); } else { ekle(v00, v10, v11); ekle(v00, v11, v01); }
  }
  for (let i = 0; i < nor.length; i += 3) {
    const L = Math.hypot(nor[i], nor[i + 1], nor[i + 2]);
    if (L > 1e-12) { nor[i] /= L; nor[i + 1] /= L; nor[i + 2] /= L; } else nor[i + 1] = 1;
  }
  return nor;
}
function hucreYaz(y, pos, nor, sutun, i, j, ters, ofset = 0, icTers = false) {
  const v = [i * sutun + j, i * sutun + j + 1, (i + 1) * sutun + j, (i + 1) * sutun + j + 1];
  const P = v.map((k) => [pos[k * 3] + nor[k * 3] * ofset, pos[k * 3 + 1] + nor[k * 3 + 1] * ofset, pos[k * 3 + 2] + nor[k * 3 + 2] * ofset]);
  const N = v.map((k) => (icTers ? [-nor[k * 3], -nor[k * 3 + 1], -nor[k * 3 + 2]] : [nor[k * 3], nor[k * 3 + 1], nor[k * 3 + 2]]));
  const t = ters !== icTers;
  if (t) { y.ucgen(P[0], P[3], P[2], N[0], N[3], N[2]); y.ucgen(P[0], P[1], P[3], N[0], N[1], N[3]); } else { y.ucgen(P[0], P[2], P[3], N[0], N[2], N[3]); y.ucgen(P[0], P[3], P[1], N[0], N[3], N[1]); }
}

// Ön / arka yüz: (x, y) → gövde yüzeyinde en önde / en arkada nokta ve yumuşak normal (ızgara, far, stop şeridi yüzeye oturur).
// Tam ışın-üçgen kesişimi (xy kovalarında), normal köşe normallerinden ağırlıklı → keskin kıvrımlarda bile pürüzsüz yerleşim
function yuzHaritasi(pos, nor, tris, onMu, zEsik) {
  const NX = 42, NY = 26, X0 = -1.1, X1 = 1.1, Y0 = 0.05, Y1 = 1.15;
  const kova = Array.from({ length: NX * NY }, () => []);
  const kx = (x) => Math.min(NX - 1, Math.max(0, Math.floor((x - X0) / (X1 - X0) * NX)));
  const ky = (y) => Math.min(NY - 1, Math.max(0, Math.floor((y - Y0) / (Y1 - Y0) * NY)));
  for (let t = 0; t < tris.length; t += 3) {
    const a = tris[t], b = tris[t + 1], c = tris[t + 2];
    const za = pos[a * 3 + 2], zb = pos[b * 3 + 2], zc = pos[c * 3 + 2];
    if (onMu ? Math.max(za, zb, zc) < zEsik : Math.min(za, zb, zc) > zEsik) continue;
    const xs = [pos[a * 3], pos[b * 3], pos[c * 3]], ys = [pos[a * 3 + 1], pos[b * 3 + 1], pos[c * 3 + 1]];
    for (let j = ky(Math.min(...ys)); j <= ky(Math.max(...ys)); j++) for (let i = kx(Math.min(...xs)); i <= kx(Math.max(...xs)); i++) kova[j * NX + i].push(t);
  }
  const vur = (x, y) => {
    let en = null, enZ = onMu ? -1e9 : 1e9;
    for (const t of kova[ky(y) * NX + kx(x)]) {
      const a = tris[t], b = tris[t + 1], c = tris[t + 2];
      const ax = pos[a * 3], ay = pos[a * 3 + 1], bx = pos[b * 3], by = pos[b * 3 + 1], cx = pos[c * 3], cy = pos[c * 3 + 1];
      const det = (by - cy) * (ax - cx) + (cx - bx) * (ay - cy);
      if (Math.abs(det) < 1e-12) continue;
      const l1 = ((by - cy) * (x - cx) + (cx - bx) * (y - cy)) / det, l2 = ((cy - ay) * (x - cx) + (ax - cx) * (y - cy)) / det, l3 = 1 - l1 - l2;
      if (l1 < -1e-6 || l2 < -1e-6 || l3 < -1e-6) continue;
      const z = l1 * pos[a * 3 + 2] + l2 * pos[b * 3 + 2] + l3 * pos[c * 3 + 2];
      if (onMu ? z > enZ : z < enZ) { enZ = z; en = [a, b, c, l1, l2, l3]; }
    }
    return en ? { z: enZ, h: en } : null;
  };
  const z = (x, y) => { const r = vur(x, y); return r ? r.z : (onMu ? Z_ON_KAP : Z_ARKA_KAP); };
  const nokta = (x, y) => {
    const r = vur(x, y);
    if (!r) return { p: [x, y, onMu ? Z_ON_KAP : Z_ARKA_KAP], n: [0, 0, onMu ? 1 : -1] };
    const [a, b, c, l1, l2, l3] = r.h;
    let n = [0, 1, 2].map((k) => l1 * nor[a * 3 + k] + l2 * nor[b * 3 + k] + l3 * nor[c * 3 + k]);
    const L = Math.hypot(...n) || 1; n = n.map((q) => q / L);
    return { p: [x, y, r.z], n };
  };
  return { z, nokta, vurur: (x, y) => !!vur(x, y) };
}

// ---------------------------------------------------------------------------------------------
// Tekerlek geometrisi (merkez orijinde, eksen X, jant yüzü +X; 21" çok kollu parlatılmış alaşım, alçak profil lastik)
// ---------------------------------------------------------------------------------------------
function tekerGeometrisi(mobil) {
  const y = new Yigin();
  const seg = mobil ? 14 : 40;
  const torna = (prof, renk, m, segS = seg) => { // prof: [r, x] çiftleri → x ekseni etrafında döndür
    y.ayar(renk, m);
    const g = new THREE.LatheGeometry(prof.map(([r, x]) => new THREE.Vector2(r, -x)), segS);
    g.rotateZ(Math.PI / 2); // eksen Y → X (profil y → -x)
    y.geo(g);
  };
  const W = 0.1375; // yarı lastik genişliği (ön 275 mm; arka örnekte ölçeklenir)
  // Lastik: yanak + omuz + diş; ince yanak (alçak profil)
  const lp = mobil
    ? [[0.272, -W * 0.9], [0.335, -W], [0.365, -W * 0.7], [0.365, W * 0.7], [0.335, W], [0.272, W * 0.9]]
    : [[0.271, -W * 0.9], [0.300, -W * 0.99], [0.336, -W * 1.02], [0.356, -W * 0.95], [0.364, -W * 0.82], [0.365, -W * 0.4], [0.365, W * 0.4], [0.364, W * 0.82], [0.356, W * 0.95], [0.336, W * 1.02], [0.300, W * 0.99], [0.271, W * 0.9]];
  // lastik normalleri dışa: LatheGeometry profil sırasına göre (alt→üst), x→-x dönüşümü yönü korur
  // profil ters sırada döndürülür: torna x eksenini çevirdiği için düz sırada lastik içten dışa dönük çiziliyor (yanak
  // arka yüz sayılıp atılıyor, lastiğin içi görünüyordu)
  torna(lp.slice().reverse(), LASTIK_R, M.LASTIK);
  // Jant dudağı (parlak) + jant içi (koyu işlenmiş) + arka disk (oyuk kollar arası koyu)
  torna(mobil ? [[0.250, W * 0.92], [0.276, W * 0.9], [0.268, W * 0.80]] : [[0.250, W * 0.92], [0.272, W * 0.95], [0.276, W * 0.86], [0.268, W * 0.80]], KROM_R, M.JANT);
  torna([[0.247, -W * 0.95], [0.247, W * 0.80]], '#4a4d52', M.JANT_KOYU, mobil ? 14 : 28);
  y.ayar('#26282c', M.JANT_KOYU);
  y.geo(new THREE.CircleGeometry(0.247, mobil ? 14 : 28).rotateY(Math.PI / 2).translate(-0.01, 0, 0));
  // Fren diski (döner) + kaliper (sabit, üstte: iki yanda aynı)
  y.ayar('#6b6e72', M.DISK);
  if (mobil) y.geo(new THREE.CircleGeometry(0.195, 12).rotateY(Math.PI / 2).translate(-0.02, 0, 0));
  else {
    y.geo(new THREE.CylinderGeometry(0.195, 0.195, 0.028, 30, 1, false).rotateZ(Math.PI / 2).translate(-0.035, 0, 0));
    y.ayar('#3d4045', M.DISK);
    y.geo(new THREE.CylinderGeometry(0.11, 0.11, 0.04, 18).rotateZ(Math.PI / 2).translate(-0.02, 0, 0));
  }
  y.s = 1;
  y.ayar('#25272b', M.KALIPER);
  if (mobil) y.kutu(-0.033, 0.017, 0.13, 0.205, -0.085, 0.085); else y.yKutu(-0.008, 0.17, 0, 0.05, 0.075, 0.17, 0.02, 2);
  y.ayar('#9a9da2', M.ALU);
  if (!mobil) y.kutu(0.017, 0.019, 0.155, 0.185, -0.04, 0.04);
  y.s = 0;
  // Kollar: 10 ince kol (5 çift), çanak biçiminde (göbekte içte, dudakta dışta), parlatılmış yüz + koyu yanlar
  const kolSay = 10;
  for (let i = 0; i < kolSay; i++) {
    const a = (i / kolSay) * Math.PI * 2 + (i % 2 ? 0.13 : -0.13);
    const ca = Math.cos(a), sa = Math.sin(a);
    const r0 = 0.07, r1 = 0.155, r2 = 0.252;
    const x0 = 0.088, x1 = 0.096, x2 = 0.118;
    const w0 = 0.026, w2 = 0.023, d = 0.045;
    // iki parçalı (kırık) kol: göbek → orta → dudak
    const parca = (ra, rb, xa, xb, wa, wb) => {
      const pa = [xa, ca * ra, sa * ra], pb = [xb, ca * rb, sa * rb];
      const tx = -sa, ty = ca; // teğet (yz düzleminde)
      // kesit köşeleri: ön (+x) yüz iki kenar, arka (-x) yüz iki kenar
      const q = (p, w, s, dx) => [p[0] + dx, p[1] + s * w * tx, p[2] + s * w * ty];
      const A1 = q(pa, wa, 1, 0), A2 = q(pa, wa, -1, 0), A3 = q(pa, wa * 0.8, -1, -d), A4 = q(pa, wa * 0.8, 1, -d);
      const B1 = q(pb, wb, 1, 0), B2 = q(pb, wb, -1, 0), B3 = q(pb, wb * 0.8, -1, -d), B4 = q(pb, wb * 0.8, 1, -d);
      y.ayar(KROM_R, M.JANT);
      y.dortgen(A1, B1, B2, A2); // ön yüz (parlak)
      y.ayar('#55585e', M.JANT_KOYU);
      y.dortgen(A2, B2, B3, A3);
      y.dortgen(A4, B4, B1, A1);
    };
    const wm = (w0 + w2) * 0.5;
    if (mobil) parca(r0, r2, x0, x2, w0, w2);
    else { parca(r0, r1, x0, x1, w0, wm); parca(r1, r2, x1, x2, wm, w2); }
  }
  // Göbek: koyu orta kapak (logo yok) + ince krom halka + 5 bijon
  y.ayar('#5d6168', M.JANT_KOYU);
  y.geo(new THREE.CylinderGeometry(0.072, 0.078, 0.03, mobil ? 8 : 24, 1, mobil).rotateZ(Math.PI / 2).translate(0.078, 0, 0));
  y.ayar('#121315', M.PARLAK_SIYAH);
  if (mobil) y.geo(new THREE.CircleGeometry(0.04, 8).rotateY(Math.PI / 2).translate(0.094, 0, 0));
  else y.geo(new THREE.CylinderGeometry(0.036, 0.036, 0.012, 20).rotateZ(Math.PI / 2).translate(0.096, 0, 0));
  if (!mobil) {
    y.ayar(KROM_R, M.KROM);
    y.geo(new THREE.TorusGeometry(0.037, 0.003, 4, 20).rotateY(Math.PI / 2).translate(0.1, 0, 0));
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2 + 0.31;
      y.geo(new THREE.CylinderGeometry(0.0085, 0.0085, 0.016, 6).rotateZ(Math.PI / 2).translate(0.096, Math.cos(a) * 0.055, Math.sin(a) * 0.055));
    }
  }
  return y.geometri({ sabit: true });
}

// ---------------------------------------------------------------------------------------------
// Ana kurucu
// ---------------------------------------------------------------------------------------------
export function luksArabaOlustur(sec = {}, bilgi = null) {
  const mobil = !!sec.mobil;
  const sade = sec.ic === false;
  const az = mobil || sade;
  const renk = sec.renk ?? bilgi?.varsayilanRenk ?? '#101a31';
  const plakaYazi = sec.plaka ?? bilgi?.varsayilanPlaka ?? '04 GT 04';
  const plakaMalz = typeof sec.plakaMalzemesi === 'function' ? sec.plakaMalzemesi : plakaYedekMalzeme;

  const grup = new THREE.Group();
  grup.rotation.order = 'YXZ';
  grup.name = 'luks';

  const lamba = lambaMalzemesiKur();
  const uSabit = { value: new THREE.Vector2(1.7, 1.0) }; // gündüz ışığı, ekran (her zaman yanık)
  const boyaM = new THREE.MeshPhysicalMaterial({
    color: C(renk), metalness: 0.4, roughness: 0.3, clearcoat: 0.9, clearcoatRoughness: 0.03,
  });
  boyaM.onBeforeCompile = yerYansimasi;
  boyaM.customProgramCacheKey = () => 'agrida-luks-boya-v1';
  const ayrM = ayrintiMalzemesi(lamba.uL, uSabit);
  const camM = new THREE.MeshPhysicalMaterial({
    vertexColors: true, transparent: true, roughness: 0.02, metalness: 0.0, depthWrite: false, side: THREE.DoubleSide,
  });
  camM.userData.outlineParameters = { visible: false };
  camM.onBeforeCompile = yerYansimasi;
  camM.customProgramCacheKey = () => 'agrida-luks-cam-v1';

  const boya = new Yigin(), ayr = new Yigin(), cam = [], ic = new Yigin();
  ayr.ince = ic.ince = !az;
  boya.ayar('#ffffff', [0, 0]);
  const camEkle = (p, n, rgba) => cam.push({ p, n, c: rgba });

  // ============================ 1) GÖVDE LOFT ============================
  const Nt = az ? 4 : 10, Ns = az ? 4 : 9, Nl = az ? 5 : 14;
  const yari = Nt + Ns + Nl, sutun = 2 * yari + 1;
  // satırlar: burun kapağı (uç → kapak başı), gövde (kapak başı → kuyruk kapağı), kuyruk kapağı
  const satirlar = [];
  const capSay = az ? 5 : 12;
  for (let i = 0; i < capSay; i++) {
    const f = (1 - i / capSay) * Math.PI * 0.5;
    satirlar.push({ kap: 'on', k: kuvvet(Math.cos(f), 2 / M_ON), z: Z_ON_KAP + RC_ON * kuvvet(Math.sin(f), 2 / M_ON) });
  }
  {
    const zs = [];
    let z = Z_ON_KAP;
    const adim = (zz) => {
      const yak = Math.min(Math.abs(zz - ON_AKS), Math.abs(zz - ARKA_AKS));
      const temel = yak < 0.5 ? 0.05 : 0.085;
      return temel * (az ? 2.2 : 1);
    };
    while (z > Z_ARKA_KAP + 1e-6) { zs.push(z); z -= adim(z); }
    zs.push(Z_ARKA_KAP);
    for (const tam of [Z_CAM_ON, Z_CAM_ARKA]) {
      let en = 0; for (let i = 1; i < zs.length; i++) if (Math.abs(zs[i] - tam) < Math.abs(zs[en] - tam)) en = i;
      zs[en] = tam;
    }
    for (const zz of zs) satirlar.push({ kap: null, k: 1, z: zz });
  }
  for (let i = 1; i <= capSay; i++) {
    const f = (i / capSay) * Math.PI * 0.5;
    satirlar.push({ kap: 'arka', k: kuvvet(Math.cos(f), 2 / M_ARKA), z: Z_ARKA_KAP - RC_ARKA * kuvvet(Math.sin(f), 2 / M_ARKA) });
  }
  const satir = satirlar.length;
  const kOn = kesit(Z_ON_KAP), kArka = kesit(Z_ARKA_KAP);
  const pos = new Float32Array(satir * sutun * 3);
  const itildi = new Int8Array(satir * sutun); // kemer: 0 yok, +1 öne, -1 arkaya, 2 radyal
  const kesitNoktasi = (k, j) => {
    const sol = j <= yari, jj = sol ? j : sutun - 1 - j;
    let p;
    if (jj <= Nt) p = ustN(k, 1 - jj / Nt);
    else if (jj <= Nt + Ns) p = yanN(k, 1 - (jj - Nt) / Ns);
    else p = altN(k, 1 - (jj - Nt - Ns) / Nl);
    return [sol ? p[0] : -p[0], p[1]];
  };
  const kemerUygun = (j) => {
    const jj = j <= yari ? j : sutun - 1 - j;
    if (jj < Nt || jj > yari) return false;
    if (jj <= Nt + Ns) return jj > Nt; // bel hariç omuz bandı
    return 1 - (jj - Nt - Ns) / Nl >= 0.19; // x/w ≥ ~0.64 (lastiğin iç yüzünden içeride)
  };
  for (let i = 0; i < satir; i++) {
    const s = satirlar[i];
    const k = s.kap === 'on' ? kOn : s.kap === 'arka' ? kArka : kesit(s.z);
    const ym = s.kap === 'on' ? YM_ON : YM_ARKA;
    for (let j = 0; j < sutun; j++) {
      let [x, y] = kesitNoktasi(k, j);
      let z = s.z;
      if (s.kap) { x *= s.k; y = ym + (y - ym) * s.k; }
      else if (kemerUygun(j)) {
        for (const km of KEMER) {
          const dz = z - km.zw, dy = y - R_TEKER;
          if (dz * dz + dy * dy < km.r * km.r) {
            if (dy >= 0) { const L = Math.hypot(dz, dy) || 1e-6; z = km.zw + dz / L * km.r; y = R_TEKER + dy / L * km.r; itildi[i * sutun + j] = 2; }
            else { const sg = dz >= 0 ? 1 : -1; z = km.zw + sg * Math.sqrt(km.r * km.r - dy * dy); itildi[i * sutun + j] = sg; }
          }
        }
      }
      const o = (i * sutun + j) * 3;
      pos[o] = x; pos[o + 1] = y; pos[o + 2] = z;
    }
  }
  // hücre seçimi: kabin bölgesinde üst bant yok (cam evi oturur), kemer içi hücreler yok
  const hucreler = [];
  const govdeTris = [];
  for (let i = 0; i < satir - 1; i++) {
    const zm = (satirlar[i].z + satirlar[i + 1].z) * 0.5;
    const kabinde = !satirlar[i].kap && !satirlar[i + 1].kap && zm < Z_CAM_ON && zm > Z_CAM_ARKA;
    for (let j = 0; j < sutun - 1; j++) {
      const ustBant = j < Nt || j >= sutun - 1 - Nt;
      if (kabinde && ustBant) continue;
      const vv = [i * sutun + j, i * sutun + j + 1, (i + 1) * sutun + j, (i + 1) * sutun + j + 1];
      const f = vv.map((q) => itildi[q]);
      if (f.includes(1) && f.includes(-1)) continue; // kemerin iki yanına gerilen hücre
      if (f.every((q) => q !== 0)) { // tümü çember üstünde: yay boyunca ince şerit kalsın, çemberi kesen geniş hücre atılsın
        let en = 0;
        for (let a = 0; a < 4; a++) for (let b = a + 1; b < 4; b++) en = Math.max(en, Math.hypot(pos[vv[a] * 3 + 1] - pos[vv[b] * 3 + 1], pos[vv[a] * 3 + 2] - pos[vv[b] * 3 + 2]));
        if (en > 0.09) continue;
      }
      hucreler.push([i, j]);
    }
  }
  // yön: satır z azalır, sütun soldan (+x) sağa → (v00, v10, v11) dışa bakar mı? sol yan orta köşeyle sına
  let ters = false;
  {
    const nTest = izgaraNormal(pos, satir, sutun, hucreler, false);
    const i = Math.floor(satir / 2), j = Nt + Ns; // sol en geniş nokta
    if (nTest[(i * sutun + j) * 3] < 0) ters = true;
  }
  const nor = izgaraNormal(pos, satir, sutun, hucreler, ters);
  // tavan/kaput orta dikişi: sol ve sağ ilk/son sütun normallerini ortala
  for (let i = 0; i < satir; i++) {
    const a = i * sutun * 3, b = (i * sutun + sutun - 1) * 3;
    const ny = (nor[a + 1] + nor[b + 1]) * 0.5, nz = (nor[a + 2] + nor[b + 2]) * 0.5, L = Math.hypot(ny, nz) || 1;
    nor[a] = nor[b] = 0; nor[a + 1] = nor[b + 1] = ny / L; nor[a + 2] = nor[b + 2] = nz / L;
  }
  // burun ve kuyruk uç noktası (kutup): tek yön normali
  for (const [i, nz] of [[0, 1], [satir - 1, -1]]) for (let j = 0; j < sutun; j++) { const o = (i * sutun + j) * 3; nor[o] = 0; nor[o + 1] = 0; nor[o + 2] = nz; }
  for (const [i, j] of hucreler) {
    hucreYaz(boya, pos, nor, sutun, i, j, ters);
    const v00 = i * sutun + j, v01 = v00 + 1, v10 = v00 + sutun, v11 = v10 + 1;
    govdeTris.push(v00, v10, v11, v00, v11, v01);
  }
  const onYuz = yuzHaritasi(pos, nor, govdeTris, true, Z_ON_KAP - 0.45);
  const arkaYuz = yuzHaritasi(pos, nor, govdeTris, false, Z_ARKA_KAP + 0.40);

  // Yan yüzey örnekleyici (x > 0; normal sonlu farklarla)
  const yanYuzey = (z, y, sag = false) => {
    const e = 0.01;
    const x0 = yanNokta(z, y), xz = yanNokta(z + e, y), xy = yanNokta(z, y + e);
    const t1 = [xz - x0, 0, e], t2 = [xy - x0, e, 0];
    let n = [t1[1] * t2[2] - t1[2] * t2[1], t1[2] * t2[0] - t1[0] * t2[2], t1[0] * t2[1] - t1[1] * t2[0]];
    if (n[0] < 0) n = n.map((q) => -q);
    const L = Math.hypot(...n); n = n.map((q) => q / L);
    return sag ? { p: [-x0, y, z], n: [-n[0], n[1], n[2]] } : { p: [x0, y, z], n };
  };
  const ustYuzey = (z, x) => {
    const e = 0.01, y0 = ustNokta(z, Math.abs(x)), yz = ustNokta(z + e, Math.abs(x)), yx = ustNokta(z, Math.abs(x) + e);
    const sx = Math.sign(x) || 1;
    let n = [-(yx - y0) / e * sx, 1, -(yz - y0) / e];
    const L = Math.hypot(...n); n = n.map((q) => q / L);
    return { p: [x, y0, z], n };
  };
  const seritYan = (y, noktaFn, adet, gen, ofset, kal = 0) => {
    for (const sag of [false, true]) {
      const P = [], N = [];
      for (let i = 0; i <= adet; i++) { const r = noktaFn(i / adet, sag); P.push(r.p); N.push(r.n); }
      y.serit(P, N, gen, ofset, kal);
    }
  };

  // Jant kemeri astarı (koyu, tekerleğe bakan yarım boru; dış kenar gövde yüzeyinin hemen içinde)
  for (const km of KEMER) {
    const n = az ? 12 : 26;
    for (const s of [1, -1]) {
      const P = [];
      for (let i = 0; i <= n; i++) {
        const a = -1.35 + (i / n) * 2.7; // ön alt → üst → arka alt (0 = tepe)
        const z = km.zw + Math.sin(a) * (km.r - 0.004), y = R_TEKER + Math.cos(a) * (km.r - 0.004);
        if (y < PR.ybot(z) - 0.01) { P.push(null); continue; }
        const xd = Math.max(0.62, yanNokta(z, Math.max(y, PR.ybot(z) + 0.005)) + 0.006);
        P.push({ z, y, xd, nz: -Math.sin(a), ny: -Math.cos(a) });
      }
      ayr.ayar('#0e0f10', M.SIYAH);
      for (let i = 0; i < n; i++) {
        const a = P[i], b = P[i + 1];
        if (!a || !b) continue;
        const n0 = [0, a.ny, a.nz], n1 = [0, b.ny, b.nz];
        const A0 = [s * 0.60, a.y, a.z], A1 = [s * a.xd, a.y, a.z], B0 = [s * 0.60, b.y, b.z], B1 = [s * b.xd, b.y, b.z];
        // tekerleğe (çember merkezine) bakan yüz
        if (s > 0) { ayr.ucgen(A0, A1, B1, n0, n0, n1); ayr.ucgen(A0, B1, B0, n0, n1, n1); }
        else { ayr.ucgen(A0, B1, A1, n0, n1, n0); ayr.ucgen(A0, B0, B1, n0, n1, n1); }
      }
    }
  }

  // Ön ve arka bölme (gövde boşluğundan kabin içi görünmesin)
  {
    ayr.ayar('#08090a', M.SIYAH);
    const zf = Z_CAM_ON + 0.02, kf = kesit(zf);
    const xf = kf.xb - 0.02, yf = kf.yb - 0.01;
    ayr.dortgen([-xf, 0.17, zf], [xf, 0.17, zf], [xf, yf, zf], [-xf, yf, zf], [0, 0, 1]);
    ayr.dortgen([-xf, 0.17, zf], [-xf, yf, zf], [xf, yf, zf], [xf, 0.17, zf], [0, 0, -1]);
    const zr = Z_CAM_ARKA - 0.02, kr = kesit(zr);
    const xr = kr.xb - 0.02, yr = kr.yb - 0.01;
    ayr.dortgen([-xr, 0.2, zr], [-xr, yr, zr], [xr, yr, zr], [xr, 0.2, zr], [0, 0, -1]);
  }

  // Jant havuzu iç duvarı (havuzu içeriden kapatır: kemerden kabin içi ya da karşı taraf görünmez)
  for (const km of KEMER) {
    const n = az ? 10 : 22;
    for (const s of [1, -1]) {
      const O = [s * 0.60, 0.2, km.zw];
      ayr.ayar('#0a0b0c', M.SIYAH);
      for (let i = 0; i < n; i++) {
        const a0 = -1.35 + (i / n) * 2.7, a1 = -1.35 + ((i + 1) / n) * 2.7;
        const P0 = [s * 0.60, R_TEKER + Math.cos(a0) * km.r, km.zw + Math.sin(a0) * km.r];
        const P1 = [s * 0.60, R_TEKER + Math.cos(a1) * km.r, km.zw + Math.sin(a1) * km.r];
        if (s > 0) ayr.ucgen(O, P0, P1, [1, 0, 0]); else ayr.ucgen(O, P1, P0, [-1, 0, 0]);
      }
    }
  }

  // ============================ 2) KABİN (CAM EVİ) ============================
  {
    const zs = [];
    const adim = az ? 0.13 : 0.045;
    for (let z = Z_CAM_ON; z > Z_CAM_ARKA + 1e-6; z -= adim) zs.push(z);
    zs.push(Z_CAM_ARKA);
    for (const tam of [Z_CAM_UST, Z_TAVAN_ON, Z_BOLME + 0.012, Z_BOLME - 0.012, Z_TAVAN_ARKA, Z_ARKA_CAM_UST]) {
      let en = 1; for (let i = 1; i < zs.length - 1; i++) if (Math.abs(zs[i] - tam) < Math.abs(zs[en] - tam)) en = i;
      if (Math.abs(zs[en] - tam) < adim * 0.5) zs[en] = tam; else zs.push(tam);
    }
    zs.sort((a, b) => b - a);
    // bantlar: 0 bel kromu, 1 yan cam, 2 krom çerçeve, 3 boya (direk/ray), 4 üst (ön cam / tavan / arka cam)
    const BS = [1, az ? 2 : 6, 1, az ? 2 : 3, az ? 4 : 9];
    const yh = BS.reduce((a, b) => a + b, 0), ks = 2 * yh + 1;
    const R = zs.length;
    const kp = new Float32Array(R * ks * 3);
    const bantSinir = []; // satır başına t sınırları
    for (let i = 0; i < R; i++) {
      const z = zs[i], k = kesit(z), ycl = PR.ycl(z), ag = PR.ag(z), beta = kabinBeta(z);
      const f = (t) => kabinN(k, ycl, ag, beta, t);
      const tY = (yh0) => { let lo = 0, hi = 1; if (f(1)[1] <= yh0) return 1; for (let q = 0; q < 24; q++) { const m = (lo + hi) / 2; if (f(m)[1] < yh0) lo = m; else hi = m; } return (lo + hi) / 2; };
      const tX = (xh) => { let lo = 0, hi = 1; if (f(0)[0] <= xh) return 0; for (let q = 0; q < 24; q++) { const m = (lo + hi) / 2; if (f(m)[0] > xh) lo = m; else hi = m; } return (lo + hi) / 2; };
      const xt3 = PR.xt3(z);
      const yA = f(tX(xt3 + 0.068))[1];
      const yTav = ycl - 0.10;
      const yC = k.yb + (z - (-1.30)) * 1.1;
      let yW = yumusakMin(yumusakMin(yA, yTav, 0.018), yC, 0.022);
      const y1 = k.yb + 0.02;
      const t1 = tY(y1), t2 = tY(Math.max(yW, y1)), t2c = tY(Math.max(yW + 0.011, y1));
      const t3 = Math.max(t2c, tX(xt3));
      const sinir = [0, t1, t2, t2c, t3, 1];
      bantSinir.push(sinir);
      let jj = 0;
      const tler = [];
      for (let b = 0; b < 5; b++) for (let q = 0; q < BS[b]; q++) tler.push(sinir[b] + (sinir[b + 1] - sinir[b]) * (q / BS[b]));
      tler.push(1);
      for (let j = 0; j < ks; j++) {
        const sol = j <= yh; jj = sol ? j : ks - 1 - j;
        const p = f(tler[jj]);
        const o = (i * ks + j) * 3;
        kp[o] = sol ? p[0] : -p[0]; kp[o + 1] = p[1]; kp[o + 2] = z;
      }
    }
    // sütun → bant
    const bantOf = (j) => { const jj = j < yh ? j : ks - 2 - j; let s = 0; for (let b = 0; b < 5; b++) { if (jj < s + BS[b]) return b; s += BS[b]; } return 4; };
    const kh = [];
    for (let i = 0; i < R - 1; i++) for (let j = 0; j < ks - 1; j++) kh.push([i, j]);
    let kters = false;
    {
      const nT = izgaraNormal(kp, R, ks, kh, false);
      const i = Math.floor(R / 2), j = 3;
      if (nT[(i * ks + j) * 3] < 0) kters = true;
    }
    const kn = izgaraNormal(kp, R, ks, kh, kters);
    for (let i = 0; i < R; i++) { // tavan orta dikişi
      const a = (i * ks + yh) * 3; kn[a] = 0; const L = Math.hypot(kn[a + 1], kn[a + 2]) || 1; kn[a + 1] /= L; kn[a + 2] /= L;
    }
    const CAM_ON = [0.06, 0.075, 0.09, 0.26], CAM_YAN = [0.04, 0.05, 0.06, 0.40], CAM_TAVAN = [0.015, 0.02, 0.028, 0.84], CAM_ARKA = [0.035, 0.045, 0.055, 0.46];
    const camHucre = (i, j, rgba) => {
      const v = [i * ks + j, i * ks + j + 1, (i + 1) * ks + j, (i + 1) * ks + j + 1];
      const P = v.map((q) => [kp[q * 3], kp[q * 3 + 1], kp[q * 3 + 2]]), N = v.map((q) => [kn[q * 3], kn[q * 3 + 1], kn[q * 3 + 2]]);
      const tri = kters ? [[0, 3, 2], [0, 1, 3]] : [[0, 2, 3], [0, 3, 1]];
      for (const t of tri) for (const q of t) camEkle(P[q], N[q], rgba);
    };
    for (const [i, j] of kh) {
      const b = bantOf(j), zm = (zs[i] + zs[i + 1]) * 0.5;
      const sinA = bantSinir[i], sinB = bantSinir[i + 1];
      const bosMu = (bb) => (sinA[bb + 1] - sinA[bb]) < 1e-5 && (sinB[bb + 1] - sinB[bb]) < 1e-5;
      if (bosMu(b)) continue;
      let tur = 'boya';
      if (b === 0 || b === 2) tur = 'krom';
      else if (b === 1) tur = (zm < Z_BOLME + 0.012 && zm > Z_BOLME - 0.012) ? 'koyu' : 'cam_yan';
      else if (b === 4) {
        if (zm > Z_CAM_UST) tur = 'cam_on';
        else if (zm > Z_TAVAN_ON) tur = 'boya';
        else if (zm > Z_TAVAN_ARKA) tur = 'cam_tavan';
        else if (zm > Z_ARKA_CAM_UST) tur = 'boya';
        else tur = 'cam_arka';
      }
      if (tur === 'cam_on') camHucre(i, j, CAM_ON);
      else if (tur === 'cam_yan') camHucre(i, j, CAM_YAN);
      else if (tur === 'cam_tavan') camHucre(i, j, CAM_TAVAN);
      else if (tur === 'cam_arka') camHucre(i, j, CAM_ARKA);
      else if (tur === 'boya') hucreYaz(boya, kp, kn, ks, i, j, kters);
      else if (tur === 'krom') { ayr.ayar(KROM_R, M.KROM); hucreYaz(ayr, kp, kn, ks, i, j, kters, 0.0015); }
      else { ayr.ayar('#101114', M.PARLAK_SIYAH); hucreYaz(ayr, kp, kn, ks, i, j, kters, 0.001); }
      // iç döşeme (direk ve raylar içeriden; camlar hariç)
      if (!tur.startsWith('cam') && !sade) { ic.ayar(ALKANTARA, M.KUMAS); hucreYaz(ic, kp, kn, ks, i, j, kters, -0.012, true); }
    }
    // ön cam tabanı kaporta ızgarası (koyu) + silecekler
    {
      const P = [], N = [];
      const n = az ? 10 : 24;
      for (let q = 0; q <= n; q++) { const x = -0.80 + 1.6 * q / n; const r = ustYuzey(Z_CAM_ON + 0.035, x); P.push(r.p); N.push(r.n); }
      ayr.ayar('#0d0e10', M.SIYAH);
      ayr.serit(P, N, 0.07, 0.0025);
      ayr.ayar('#141517', M.SIYAH);
      for (const [x0, x1] of [[0.62, -0.05], [-0.10, -0.72]]) {
        const a = ustYuzey(Z_CAM_ON + 0.02, x0), b = ustYuzey(Z_CAM_ON + 0.035, x1);
        ayr.boru([a.p[0], a.p[1] + 0.012, a.p[2] - 0.01], [b.p[0], b.p[1] + 0.02, b.p[2] - 0.035], 0.006, 5);
      }
    }
    // üçüncü stop lambası (arka cam üst kenarı) ve kabin yan ayna kökleri için bel noktaları
    {
      const z = Z_ARKA_CAM_UST - 0.02, k = kesit(z), ycl = PR.ycl(z);
      const f = (t) => kabinN(k, ycl, PR.ag(z), kabinBeta(z), t);
      ayr.ayar('#8a0c10', M.LENS, K.STOP);
      const sP = [], sN = [];
      for (let q = 8; q >= 0; q--) { const p = f(0.86 + 0.14 * (q / 8)); sP.push([-p[0], p[1] + 0.003, z]); sN.push([0, 0.9, -0.43]); }
      for (let q = 1; q <= 8; q++) { const p = f(0.86 + 0.14 * (q / 8)); sP.push([p[0], p[1] + 0.003, z]); sN.push([0, 0.9, -0.43]); }
      ayr.serit(sP, sN, 0.012, 0.0, 0);
    }
  }

  // ============================ 3) YAN AYRINTILAR ============================
  // Kapı çizgileri (ince koyu şerit), eşik bıçağı (karbon), gömme kapı kolu (krom), çamurluk hava çıkışı, yakıt kapağı
  const kapiOn = 0.44, kapiArka = -0.86, yEsik = 0.30;
  {
    ayr.ayar('#08090a', M.SIYAH);
    const g = 0.0042;
    seritYan(ayr, (u, sag) => yanYuzey(kapiOn - 0.03 * u, yEsik + (PR.yb(kapiOn) - 0.012 - yEsik) * u, sag), az ? 4 : 10, g, 0.0012);
    seritYan(ayr, (u, sag) => yanYuzey(kapiArka + 0.05 * u, yEsik + (PR.yb(kapiArka) - 0.012 - yEsik) * u, sag), az ? 4 : 10, g, 0.0012);
    seritYan(ayr, (u, sag) => yanYuzey(kapiOn + (kapiArka - kapiOn) * u, yEsik, sag), az ? 6 : 16, g, 0.0012);
    if (!az) {
      const zc = -0.97, yc = 0.80, r = 0.052;
      const P = [], N = [];
      for (let q = 0; q <= 20; q++) { const a = (q / 20) * Math.PI * 2; const sY = yanYuzey(zc + Math.cos(a) * r, yc + Math.sin(a) * r * 0.95, true); P.push(sY.p); N.push(sY.n); }
      ayr.serit(P, N, 0.004, 0.0012);
    }
  }
  {
    // eşik bıçağı (karbon) + ince krom çizgi
    const n = az ? 8 : 20;
    ayr.ayar('#16171a', M.KARBON);
    seritYan(ayr, (u, sag) => yanYuzey(1.04 - 2.0 * u, 0.215, sag), n, 0.07, 0.004, 0.006);
    ayr.ayar(KROM_R, M.KROM);
    seritYan(ayr, (u, sag) => yanYuzey(1.02 - 1.96 * u, 0.256, sag), n, 0.007, 0.011);
    // gömme kapı kolları (krom çıta + gölge çizgisi)
    seritYan(ayr, (u, sag) => yanYuzey(-0.44 - 0.21 * u, 0.80, sag), az ? 3 : 8, 0.022, 0.0025, 0.003);
    ayr.ayar('#0a0b0c', M.SIYAH);
    seritYan(ayr, (u, sag) => yanYuzey(-0.44 - 0.21 * u, 0.785, sag), az ? 3 : 8, 0.004, 0.0015);
    // ön çamurluk hava çıkışı (koyu yarık + üstte krom çizgi), arka tekerlek önünde ince karakter çizgisi yok (sade yan yüz)
    ayr.ayar('#0a0b0c', M.PARLAK_SIYAH);
    seritYan(ayr, (u, sag) => yanYuzey(1.02 - 0.30 * u, 0.56 + 0.012 * u, sag), az ? 4 : 10, 0.026, 0.002);
    ayr.ayar(KROM_R, M.KROM);
    seritYan(ayr, (u, sag) => yanYuzey(1.03 - 0.33 * u, 0.582 + 0.012 * u, sag), az ? 4 : 10, 0.006, 0.003, 0.002);
  }
  // Kaput birleşim çizgileri (çamurluk tepesi boyunca + burunda enine) ve bagaj kapağı çizgisi
  {
    ayr.ayar('#08090a', M.SIYAH);
    const zOnK = 2.12;
    for (const s of [1, -1]) {
      const P = [], N = [];
      const n = az ? 8 : 20;
      for (let q = 0; q <= n; q++) {
        const z = Z_CAM_ON + 0.07 + (zOnK - Z_CAM_ON - 0.07) * (q / n);
        const r = ustYuzey(z, (kesit(z).xb - 0.035) * s); P.push(r.p); N.push(r.n);
      }
      ayr.serit(P, N, 0.004, 0.0012);
    }
    const P = [], N = [];
    const xm = kesit(zOnK).xb - 0.035;
    for (let q = 0; q <= 16; q++) { const r = ustYuzey(zOnK, -xm + 2 * xm * (q / 16)); P.push(r.p); N.push(r.n); }
    ayr.serit(P, N, 0.004, 0.0012);
    const zB = Z_CAM_ARKA - 0.04, zB2 = Z_ARKA_KAP + 0.02;
    for (const s of [1, -1]) {
      const P2 = [], N2 = [];
      for (let q = 0; q <= 10; q++) { const z = zB + (zB2 - zB) * (q / 10); const r = ustYuzey(z, (kesit(z).xb - 0.03) * s); P2.push(r.p); N2.push(r.n); }
      ayr.serit(P2, N2, 0.004, 0.0012);
    }
    const P3 = [], N3 = [];
    const xb3 = kesit(zB).xb - 0.03;
    for (let q = 0; q <= 14; q++) { const r = ustYuzey(zB, -xb3 + 2 * xb3 * (q / 14)); P3.push(r.p); N3.push(r.n); }
    ayr.serit(P3, N3, 0.004, 0.0012);
  }
  // Yan aynalar: kapıya oturan ince ayak, gövde renginde aerodinamik kapak, arkada ayna camı, ön alt kenarda sinyal şeridi
  for (const s of [1, -1]) {
    const zA = 0.27, k = kesit(zA), bx = k.xb, by = k.yb;
    const m = new THREE.Matrix4().compose(new THREE.Vector3(s * (bx + 0.15), by + 0.105, zA), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, s * 0.08, 0)), new THREE.Vector3(1, 1, 1));
    boya.yKutu(0, 0, 0, 0.21, 0.092, 0.095, 0.042, az ? 1 : 3, m);
    ayr.ayar('#0d0e10', M.PARLAK_SIYAH);
    ayr.yKutu(s * (bx + 0.035), by + 0.035, zA + 0.005, 0.07, 0.03, 0.065, 0.012, 1);
    ayr.ayar('#0d0e10', M.PARLAK_SIYAH);
    ayr.yKutu(0, 0, -0.045, 0.19, 0.075, 0.012, 0.03, az ? 1 : 2, m);
    ayr.ayar('#a9b4c0', M.KROM);
    ayr.yKutu(0, 0, -0.051, 0.175, 0.062, 0.004, 0.026, az ? 1 : 2, m);
    ayr.ayar('#ff9a24', M.LED, s > 0 ? K.SOL : K.SAG);
    ayr.yKutu(s * 0.045, -0.04, 0.03, 0.10, 0.006, 0.012, 0.0028, 1, m);
  }

  // ============================ 4) ÖN YÜZ (ızgara, farlar, tampon) ============================
  const yuzeyIzgara = (y, yuz, x0, x1, ya, yb_, nu, nv, ofset, sinirFn = null) => {
    // yüz üzerinde dikdörtgen yama (x0..x1, ya..yb), isteğe bağlı satır başına x sınırı
    const P = [];
    for (let iv = 0; iv <= nv; iv++) {
      const yy = ya + (yb_ - ya) * iv / nv;
      const row = [];
      const [xa, xb] = sinirFn ? sinirFn(yy) : [x0, x1];
      for (let iu = 0; iu <= nu; iu++) { const xx = xa + (xb - xa) * iu / nu; const r = yuz.nokta(xx, yy); row.push({ p: [r.p[0] + r.n[0] * ofset, r.p[1] + r.n[1] * ofset, r.p[2] + r.n[2] * ofset], n: r.n }); }
      P.push(row);
    }
    const onMu = yuz === onYuz;
    for (let iv = 0; iv < nv; iv++) for (let iu = 0; iu < nu; iu++) {
      const a = P[iv][iu], b = P[iv][iu + 1], c = P[iv + 1][iu + 1], d = P[iv + 1][iu];
      if (onMu) { y.ucgen(a.p, b.p, c.p, a.n, b.n, c.n); y.ucgen(a.p, c.p, d.p, a.n, c.n, d.n); }
      else { y.ucgen(a.p, c.p, b.p, a.n, c.n, b.n); y.ucgen(a.p, d.p, c.p, a.n, d.n, c.n); }
    }
  };
  const yuzSerit = (y, yuz, noktalar, gen, ofset, kal = 0) => {
    const P = [], N = [];
    for (const [x, yy] of noktalar) { const r = yuz.nokta(x, yy); P.push(r.p); N.push(r.n); }
    y.serit(P, N, gen, ofset, kal);
  };
  // Izgara: geniş, alçak, yuvarlak köşeli; parlak siyah zemin + yatay ince krom çıtalar + krom çerçeve (marka/amblem yok)
  {
    const gx = 0.58, gy0 = 0.37, gy1 = 0.51, rk = 0.06;
    const sinir = (yy) => {
      const ym = Math.min(yy - gy0, gy1 - yy);
      const dx = ym < rk ? rk - Math.sqrt(Math.max(0, rk * rk - (rk - ym) * (rk - ym))) : 0;
      return [-gx + dx, gx - dx];
    };
    ayr.ayar('#050607', M.PARLAK_SIYAH);
    yuzeyIzgara(ayr, onYuz, 0, 0, gy0 + 0.003, gy1 - 0.003, az ? 10 : 26, az ? 3 : 6, 0.004, sinir);
    ayr.ayar(KROM_R, M.KROM);
    const cs = az ? 3 : 6;
    for (let q = 1; q <= cs; q++) {
      const yy = gy0 + (gy1 - gy0) * q / (cs + 1);
      const [xa, xb] = sinir(yy);
      const pts = []; const n = az ? 8 : 22;
      for (let u = 0; u <= n; u++) pts.push([xa + 0.012 + (xb - xa - 0.024) * u / n, yy]);
      yuzSerit(ayr, onYuz, pts, 0.0055, 0.009, 0.004);
    }
    const pts = [];
    const n = az ? 16 : 72;
    for (let q = 0; q <= n; q++) {
      const a = (q / n) * Math.PI * 2, ex_ = 5.2, cx = Math.cos(a), sy_ = Math.sin(a);
      pts.push([gx * Math.sign(cx) * Math.pow(Math.abs(cx), 2 / ex_), (gy0 + gy1) / 2 + (gy1 - gy0) / 2 * Math.sign(sy_) * Math.pow(Math.abs(sy_), 2 / ex_)]);
    }
    yuzSerit(ayr, onYuz, pts, 0.012, 0.007, 0.005);
  }
  // Farlar: ince, yatay LED gövdeler (koyu krom), üç projektör (far), alt kenar boyunca gündüz ışığı çizgisi ve iç uçta
  // iki kısa dikey çizgi (özgün imza), dış uçta sinyal
  const farNoktalari = [];
  {
    const x0 = 0.44, x1 = 0.87;
    const ust = (x) => 0.668 + (x - x0) * 0.04, alt = (x) => 0.598 + (x - x0) * 0.07;
    for (const s of [1, -1]) {
      const nu = az ? 6 : 24;
      const P = [];
      for (let iv = 0; iv <= 2; iv++) {
        const row = [];
        for (let iu = 0; iu <= nu; iu++) {
          const x = x0 + (x1 - x0) * iu / nu, yy = alt(x) + (ust(x) - alt(x)) * iv / 2;
          const r = onYuz.nokta(x, yy); row.push({ p: [s * (r.p[0] + r.n[0] * 0.004), r.p[1] + r.n[1] * 0.004, r.p[2] + r.n[2] * 0.004], n: [s * r.n[0], r.n[1], r.n[2]] });
        }
        P.push(row);
      }
      ayr.ayar('#101215', M.KROM);
      for (let iv = 0; iv < 2; iv++) for (let iu = 0; iu < nu; iu++) {
        const a = P[iv][iu], b = P[iv][iu + 1], c = P[iv + 1][iu + 1], d = P[iv + 1][iu];
        if (s > 0) { ayr.ucgen(a.p, b.p, c.p, a.n, b.n, c.n); ayr.ucgen(a.p, c.p, d.p, a.n, c.n, d.n); }
        else { ayr.ucgen(a.p, c.p, b.p, a.n, c.n, b.n); ayr.ucgen(a.p, d.p, c.p, a.n, d.n, c.n); }
      }
      const seritS = (pts, gen, ofs, renkL, m, kanal) => {
        ayr.ayar(renkL, m, kanal);
        const PP = [], NN = [];
        for (const [x, yy] of pts) { const r = onYuz.nokta(x, yy); PP.push([s * r.p[0], r.p[1], r.p[2]]); NN.push([s * r.n[0], r.n[1], r.n[2]]); }
        ayr.serit(PP, NN, gen, ofs, 0.001);
      };
      const gpts = []; for (let q = 0; q <= nu; q++) { const x = 0.465 + 0.35 * q / nu; gpts.push([x, alt(x) + 0.009]); }
      seritS(gpts, 0.0065, 0.0048, '#eaf3ff', M.LED, K.GUNDUZ);
      for (const xt of [0.47, 0.49]) seritS([[xt, alt(xt) + 0.009], [xt, alt(xt) + 0.030], [xt, alt(xt) + 0.052]], 0.005, 0.0048, '#eaf3ff', M.LED, K.GUNDUZ);
      for (let q = 0; q < 3; q++) {
        const x = 0.545 + q * 0.085, yy = (ust(x) + alt(x)) * 0.5 + 0.005;
        const r = onYuz.nokta(x, yy);
        const p = new THREE.Vector3(s * r.p[0], r.p[1], r.p[2]), n = new THREE.Vector3(s * r.n[0], r.n[1], r.n[2]);
        const mt = new THREE.Matrix4().compose(p.clone().addScaledVector(n, 0.0055), new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), n), new THREE.Vector3(1, 1, 1));
        ayr.ayar('#2a2d31', M.KROM);
        if (!az) ayr.geo(new THREE.CylinderGeometry(0.019, 0.019, 0.006, 16).rotateX(Math.PI / 2), mt);
        ayr.ayar('#e4ebf2', M.LENS, K.FAR);
        ayr.geo(new THREE.CircleGeometry(az ? 0.017 : 0.014, az ? 6 : 16).translate(0, 0, 0.0032), mt);
      }
      const spts = []; for (let q = 0; q <= 4; q++) { const x = 0.80 + 0.06 * q / 4; spts.push([x, (ust(x) + alt(x)) * 0.5 + 0.008]); }
      seritS(spts, 0.016, 0.0045, '#ff9a24', M.LED, s > 0 ? K.SOL : K.SAG);
      const fm = onYuz.nokta(0.62, 0.635);
      farNoktalari.push({ x: s * 0.62, y: 0.635, z: fm.p[2] + 0.02 });
    }
  }
  // Alt tampon: yanlarda ince hava girişleri (koyu + üstte krom bıçak), altta karbon dudak (splitter)
  {
    for (const s of [1, -1]) {
      ayr.ayar('#08090a', M.PARLAK_SIYAH);
      const pts = []; for (let q = 0; q <= 8; q++) { const x = 0.63 + 0.20 * q / 8; pts.push([s * x, 0.30 + 0.018 * q / 8]); }
      yuzSerit(ayr, onYuz, pts, 0.045, 0.004);
      ayr.ayar(KROM_R, M.KROM);
      yuzSerit(ayr, onYuz, pts.map(([x, yy]) => [x, yy + 0.028]), 0.006, 0.006, 0.003);
    }
    ayr.ayar('#0b0c0d', M.KARBON);
    const pts = []; const n = az ? 12 : 30;
    for (let q = 0; q <= n; q++) pts.push([-0.84 + 1.68 * q / n, 0.238]);
    yuzSerit(ayr, onYuz, pts, 0.024, 0.006, 0.012);
  }

  // ============================ 5) ARKA YÜZ (LED şerit, difüzör, egzozlar) ============================
  const stopNoktalari = [];
  {
    const yS = 0.875;
    let lo = 0.5, hi = 1.05; // şeridin yüzeyde kalan en geniş yarı genişliği
    for (let q = 0; q < 18; q++) { const m = (lo + hi) / 2; if (arkaYuz.vurur(m, yS)) lo = m; else hi = m; }
    const xM = lo * 0.985;
    const n = az ? 16 : 40;
    const ptsG = []; for (let q = 0; q <= n; q++) ptsG.push([xM - 2 * xM * q / n, yS]);
    ayr.ayar('#140709', M.LENS);
    yuzSerit(ayr, arkaYuz, ptsG, 0.046, 0.003);
    const ptsL = []; for (let q = 0; q <= n; q++) ptsL.push([(xM - 0.012) - 2 * (xM - 0.012) * q / n, yS + 0.005]);
    if (!az) { ayr.ayar('#5a0509', M.LENS, K.STOP); yuzSerit(ayr, arkaYuz, ptsL, 0.03, 0.0045); } // yumuşak hale (gece parlar)
    ayr.ayar('#ff1d26', M.LED, K.STOP);
    yuzSerit(ayr, arkaYuz, ptsL, 0.014, 0.0058, 0.001);
    for (const s of [1, -1]) {
      const p = []; for (let q = 0; q <= 5; q++) p.push([s * (xM - 0.25 + 0.24 * q / 5), yS - 0.012]);
      ayr.ayar('#ff9a24', M.LED, s > 0 ? K.SOL : K.SAG);
      yuzSerit(ayr, arkaYuz, p, 0.008, 0.0055, 0.001);
      stopNoktalari.push({ x: s * 0.72, y: yS, z: arkaYuz.z(0.72, yS) - 0.02 });
    }
    // alt valans (koyu) + geri vites lambaları
    ayr.ayar('#0e0f11', M.KARBON);
    yuzeyIzgara(ayr, arkaYuz, -0.86, 0.86, 0.305, 0.40, az ? 8 : 24, 2, 0.003);
    for (const s of [1, -1]) {
      const p = []; for (let q = 0; q <= 3; q++) p.push([s * (0.30 + 0.10 * q / 3), 0.385]);
      ayr.ayar('#f4f4f2', M.LED, K.GERI);
      yuzSerit(ayr, arkaYuz, p, 0.014, 0.006, 0.002);
    }
    // difüzör: arkaya doğru yükselen koyu taban + dikey kanatlar
    const zU = arkaYuz.z(0, 0.32), zO = Z_ARKA_KAP + 0.42;
    ayr.ayar('#0d0e10', M.KARBON);
    ayr.dortgen([-0.80, 0.150, zO], [0.80, 0.150, zO], [0.80, 0.31, zU + 0.01], [-0.80, 0.31, zU + 0.01], [0, -0.75, -0.66]);
    if (!az) for (let q = -3; q <= 3; q++) {
      if (q === 0) continue;
      const x = q * 0.115;
      for (const sY of [1, -1]) {
        const a = [x, 0.150, zO + 0.05], b = [x, 0.31, zU + 0.01], c = [x, 0.255, zU + 0.01], d = [x, 0.135, zO + 0.05];
        if (sY > 0) ayr.dortgen(a, b, c, d, [1, 0, 0]); else ayr.dortgen(a, d, c, b, [-1, 0, 0]);
      }
    }
    // dörtlü yuvarlak egzoz (krom dış, koyu iç), valans üstünde
    for (const s of [1, -1]) for (const x of [0.49, 0.63]) {
      const yy = 0.335, zz = arkaYuz.z(x, yy) - 0.035;
      const prof = [[0.044, 0.0], [0.047, 0.004], [0.047, 0.11], [0.041, 0.11], [0.039, 0.006]].map(([r, d]) => new THREE.Vector2(r, d));
      ayr.ayar(KROM_R, M.KROM);
      ayr.geo(new THREE.LatheGeometry(az ? [prof[0], prof[2], prof[3]] : prof, az ? 8 : 22).rotateX(Math.PI / 2).translate(s * x, yy, zz));
      ayr.ayar('#050505', M.SIYAH);
      ayr.geo(new THREE.CircleGeometry(0.039, az ? 8 : 20).rotateY(Math.PI).translate(s * x, yy, zz + 0.03));
    }
    // ördek kuyruk dudağı boyunca ince krom
    if (!az) {
      ayr.ayar(KROM_R, M.KROM);
      const pK = []; for (let q = 0; q <= n; q++) pK.push([0.7 - 1.4 * q / n, 0.945]);
      yuzSerit(ayr, arkaYuz, pK, 0.005, 0.003, 0.002);
    }
  }

  // ============================ 6) PLAKALAR ============================
  const plakaYerleri = [];
  {
    const yOn = 0.30, yAr = 0.52;
    const zOn = Math.max(onYuz.z(0, yOn), onYuz.z(0.25, yOn + 0.055), onYuz.z(0.25, yOn - 0.055)) + 0.008;
    plakaYerleri.push({ x: 0, y: yOn, z: zOn, arka: false });
    const zAr = Math.min(arkaYuz.z(0, yAr), arkaYuz.z(0.25, yAr + 0.055), arkaYuz.z(0.25, yAr - 0.055)) - 0.008;
    plakaYerleri.push({ x: 0, y: yAr, z: zAr, arka: true });
    ayr.ayar('#0b0c0d', M.SIYAH);
    for (const pl of plakaYerleri) {
      const dz = pl.arka ? -1 : 1;
      ayr.kutu(-0.265, 0.265, pl.y - 0.062, pl.y + 0.062, Math.min(pl.z - dz * 0.04, pl.z - dz * 0.002), Math.max(pl.z - dz * 0.04, pl.z - dz * 0.002));
    }
    ayr.ayar('#fff6e0', M.LED, K.PLAKA);
    ayr.kutu(-0.12, 0.12, yAr + 0.066, yAr + 0.072, zAr - 0.002, zAr + 0.025);
  }
  const plakaGeo = (() => {
    const P = [], N = [], U = [];
    for (const { x, y, z, arka } of plakaYerleri) {
      const hw = 0.25, hh = 0.055;
      const a = arka ? [x + hw, y - hh, z] : [x - hw, y - hh, z], b = arka ? [x - hw, y - hh, z] : [x + hw, y - hh, z];
      const c = arka ? [x - hw, y + hh, z] : [x + hw, y + hh, z], d = arka ? [x + hw, y + hh, z] : [x - hw, y + hh, z];
      P.push(...a, ...b, ...c, ...a, ...c, ...d);
      for (let i = 0; i < 6; i++) N.push(0, 0, arka ? -1 : 1);
      U.push(0, 0, 1, 0, 1, 1, 0, 0, 1, 1, 0, 1);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2));
    g.computeBoundingSphere();
    return g;
  })();

  // ============================ 7) İÇ MEKÂN ============================
  const [ex, ey, ez] = GOZ;
  const yTaban = 0.24;
  const korunan = new Set();
  const icAg = new Ag(), lamAg = new Ag();
  const icSon = aracIciKur(grup, korunan, icAg, lamAg, ayrM, lamba.mat, {
    tur: 'luks', goz: GOZ, en: 1.66, yTaban, yCamAlt: 0.875, yTavan: 1.285, zOnCamAlt: 0.46, zOnCamUst: -0.30, zArka: -0.98,
    arkaKoltukZ: null, direksiyonR: 0.182, direksiyonIleri: 0.58, direksiyonAsagi: 0.32, kadranAsagi: 0.25, kolonEgim: 0.40,
    maxKmh: 320, maxRpm: 7500, ceketRenk: '#25272c', koltukRenk: KONYAK, koltuklarDisarda: true, tavansiz: true,
  }, sec);
  // direksiyon: deri simit, alüminyum kollar, espresso göbek (arac-ic.js simidinin köşe renkleri)
  {
    const g = icSon.direksiyon?.geometry, col = g?.attributes?.color;
    if (col) {
      const esle = [[C('#2d3139'), C('#7d8288')], [C('#23262d'), C(ESPRESSO)], [C('#8d939d'), C('#d9dce0')]];
      for (let i = 0; i < col.count; i++) {
        for (const [a, b] of esle) if (Math.abs(col.getX(i) - a.r) < 1e-4 && Math.abs(col.getY(i) - a.g) < 1e-4 && Math.abs(col.getZ(i) - a.b) < 1e-4) { col.setXYZ(i, b.r, b.g, b.b); break; }
      }
      col.needsUpdate = true;
    }
  }
  const sz = ez + 0.58, gz = sz + 0.16, gy = ey - 0.25, sy = ey - 0.32;
  const zTorpArka = gz + 0.032, yTorpUst = gy + 0.082, yTunel = yTaban + 0.14, zVites = sz - 0.06, zSirt = ez - 0.16;
  // ekonomi araç parçalarını ayıkla: düz vites kolu ve el freni (yerine lüks konsol)
  if (!sade) {
    const ayikla = (ag, kutular) => {
      const P = [], N = [], Cc = [], U = [];
      for (let t = 0; t < ag.P.length / 9; t++) {
        let cx = 0, cy = 0, cz = 0;
        for (let v = 0; v < 3; v++) { cx += ag.P[t * 9 + v * 3]; cy += ag.P[t * 9 + v * 3 + 1]; cz += ag.P[t * 9 + v * 3 + 2]; }
        cx /= 3; cy /= 3; cz /= 3;
        if (kutular.some((b) => cx > b[0] && cx < b[1] && cy > b[2] && cy < b[3] && cz > b[4] && cz < b[5])) continue;
        for (let v = 0; v < 3; v++) { const i = t * 3 + v; P.push(ag.P[i * 3], ag.P[i * 3 + 1], ag.P[i * 3 + 2]); N.push(ag.N[i * 3], ag.N[i * 3 + 1], ag.N[i * 3 + 2]); Cc.push(ag.C[i * 3], ag.C[i * 3 + 1], ag.C[i * 3 + 2]); U.push(ag.U[i * 2], ag.U[i * 2 + 1]); }
      }
      ag.P = P; ag.N = N; ag.C = Cc; ag.U = U;
    };
    ayikla(icAg, [
      [-0.08, 0.08, yTunel + 0.005, yTunel + 0.36, zVites - 0.08, zVites + 0.09],   // vites kolu
      [-0.07, 0.01, yTunel - 0.01, yTunel + 0.14, zSirt + 0.08, zSirt + 0.36],       // el freni
      [-0.13, 0.13, yTaban + 0.02, yTunel + 0.01, zSirt - 0.06, zTorpArka + 0.15],   // eski tünel (yeni konsol kaplar)
    ]);
  }
  // iç mekân paleti: espresso deri üst torpido, konyak deri alt yüzeyler ve kapılar, piyano siyahı konsol, alüminyum
  const ESLE = [
    ['#23262c', [ESPRESSO, M.DERI]], ['#32363f', [KONYAK_KOYU, M.DERI]], ['#1d2026', ['#0c0d0f', M.PARLAK_SIYAH]],
    ['#2f333c', [ESPRESSO, M.DERI]], ['#181a1f', [HALI_R, M.HALI]], ['#20232a', [ESPRESSO, M.DERI]], ['#282c34', [ESPRESSO, M.DERI]],
    ['#3a3f4a', [ALU_R, M.ALU]], ['#6c727c', [ALU_R, M.ALU]], ['#22252c', [KONYAK, M.DERI]], ['#0e1015', ['#040506', M.EKRAN]],
    ['#14161b', ['#0c0d0f', M.PARLAK_SIYAH]], ['#a9a295', [ALKANTARA, M.KUMAS]], ['#1b1d22', ['#141416', M.DERI]],
    ['#111317', ['#0a0b0c', M.SIYAH]], ['#121418', ['#0a0b0c', M.SIYAH]], ['#2f343d', [ALU_R, M.ALU_MAT]], ['#191b20', ['#141416', M.SIYAH]],
    ['#101318', ['#030405', M.EKRAN]], ['#6d7480', ['#9aa0a8', M.ALU]], ['#2e333c', ['#26282c', M.ALU_MAT]],
  ];
  if (az && !sade) { // telefonda küçük yakıt/hararet göstergelerinin ışıklı çizgileri (üçgen bütçesi)
    const k = C('#d8e6f4'), P = [], N = [], Cc = [], U = [];
    for (let t = 0; t < lamAg.P.length / 9; t++) {
      const i0 = t * 3;
      if (Math.abs(lamAg.C[i0 * 3] - k.r) < 1e-4 && Math.abs(lamAg.C[i0 * 3 + 1] - k.g) < 1e-4 && Math.abs(lamAg.C[i0 * 3 + 2] - k.b) < 1e-4) continue;
      for (let v = 0; v < 3; v++) { const i = i0 + v; P.push(lamAg.P[i * 3], lamAg.P[i * 3 + 1], lamAg.P[i * 3 + 2]); N.push(lamAg.N[i * 3], lamAg.N[i * 3 + 1], lamAg.N[i * 3 + 2]); Cc.push(lamAg.C[i * 3], lamAg.C[i * 3 + 1], lamAg.C[i * 3 + 2]); U.push(lamAg.U[i * 2], lamAg.U[i * 2 + 1]); }
    }
    lamAg.P = P; lamAg.N = N; lamAg.C = Cc; lamAg.U = U;
  }
  ic.agAktar(icAg, { esle: ESLE });
  ayr.agAktar(lamAg, { lamba: true, malzeme: M.LENS, esle: [['#4ce0a8', ['#8cc2ff', M.EKRAN]]] });

  if (!sade) {
    // --- Lüks koltuklar (konyak deri, krem dikişler, yanak destekleri, tümleşik başlık) ---
    const koltuk = (cx, { zS, yT, olcek = 1, arka = false }) => {
      const sg = az ? 1 : 3;
      ic.ayar(KONYAK, M.DERI);
      // oturak
      ic.yKutu(cx, yT + 0.09, zS + 0.25, 0.46 * olcek, 0.13, 0.50, 0.05, sg);
      for (const s of [-1, 1]) ic.yKutu(cx + s * 0.20 * olcek, yT + 0.15, zS + 0.25, 0.08, 0.10, 0.48, 0.035, sg);
      // sırtlık (geriye 14°) + yanak destekleri + başlık
      const egim = new THREE.Matrix4().makeRotationX(-0.24);
      const kok = new THREE.Matrix4().makeTranslation(cx, yT + 0.14, zS + 0.02);
      const m = (dx, dy, dz) => kok.clone().multiply(egim).multiply(new THREE.Matrix4().makeTranslation(dx, dy, dz));
      const sh = arka ? 0.50 : 0.62;
      ic.yKutu(0, sh / 2, -0.03, 0.44 * olcek, sh, 0.10, 0.045, sg, m(0, 0, 0));
      for (const s of [-1, 1]) ic.yKutu(0, 0, 0, 0.075, sh - 0.12, 0.15, 0.035, sg, m(s * 0.195 * olcek, sh / 2 - 0.04, 0.0));
      if (!arka) ic.yKutu(0, 0, 0, 0.27, 0.19, 0.10, 0.045, sg, m(0, 0.72, -0.04));
      if (!az) {
        // orta panel kapitone dikişleri (yatay krem çizgiler) + kenar dikişi
        ic.ayar(DIKIS, M.DERI_MAT);
        for (let q = 0; q < (arka ? 4 : 5); q++) { const yy = 0.10 + q * 0.085; ic.geo(new THREE.BoxGeometry(0.25 * olcek, 0.004, 0.004), m(0, yy, 0.022)); }
        for (const s of [-1, 1]) ic.geo(new THREE.BoxGeometry(0.004, sh - 0.10, 0.004), m(s * 0.135 * olcek, sh / 2, 0.022));
        for (let q = 0; q < 4; q++) ic.kutu(cx - 0.12 * olcek, cx + 0.12 * olcek, yT + 0.157, yT + 0.159, zS + 0.07 + q * 0.11, zS + 0.074 + q * 0.11);
        // koyu konyak orta panel
        ic.ayar(KONYAK_KOYU, M.DERI);
        ic.geo(new THREE.BoxGeometry(0.26 * olcek, sh - 0.16, 0.006), m(0, sh / 2 - 0.02, 0.019));
        ic.kutu(cx - 0.125 * olcek, cx + 0.125 * olcek, yT + 0.152, yT + 0.157, zS + 0.05, zS + 0.46);
      }
    };
    for (const cx of [ex, -ex]) koltuk(cx, { zS: zSirt - 0.04, yT: yTaban + 0.06 });
    // 2+2 arka koltuklar (alçak, iki ayrı kova) + aralarında konsol
    for (const cx of [0.35, -0.35]) koltuk(cx, { zS: -1.36, yT: yTaban + 0.0, olcek: 0.86, arka: true });
    ic.ayar(ESPRESSO, M.DERI);
    ic.yKutu(0, yTaban + 0.17, -1.18, 0.16, 0.30, 0.46, 0.04, az ? 1 : 2);
    // arka taban (iki tekerlek havuzu arası) + tekerlek havuzu kapakları
    ic.ayar(HALI_R, M.HALI);
    ic.kutu(-0.60, 0.60, yTaban, yTaban + 0.03, -1.50, -0.96);
    // arka raf + arka koltuk arkası paneli (arka camdan görünür)
    ic.ayar(ESPRESSO, M.DERI_MAT);
    {
      const zr0 = -1.50, zr1 = Z_CAM_ARKA + 0.02;
      const yr = 0.905;
      const k0 = kesit(zr0), k1 = kesit(zr1);
      ic.dortgen([k0.xb - 0.05, yr, zr0], [-(k0.xb - 0.05), yr, zr0], [-(k1.xb - 0.05), yr + 0.03, zr1], [k1.xb - 0.05, yr + 0.03, zr1], [0, 1, 0]);
      // koltuk arkası paneli: havuz yüksekliğine kadar iki havuz arası, üstünde tam genişlik (tekerlek havuzuna girmez)
      const yHv = R_TEKER + KEMER[1].r + 0.03;
      ic.kutu(-0.58, 0.58, yTaban, yHv, zr0 - 0.02, zr0);
      ic.kutu(-(k0.xb - 0.05), k0.xb - 0.05, yHv, yr, zr0 - 0.02, zr0);
    }
    // --- Orta konsol: geniş deri konsol, ceviz üst panel, alüminyum çerçeve, otomatik vites seçici, döner kumanda, kolçak ---
    {
      const zk0 = zSirt - 0.05, zk1 = zTorpArka + 0.06, yk = yTaban + 0.30;
      ic.ayar(ESPRESSO, M.DERI);
      ic.yKutu(0, (yTaban + yk) / 2, (zk0 + zk1) / 2, 0.24, yk - yTaban, zk1 - zk0, 0.03, az ? 1 : 2);
      ic.ayar(CEVIZ, M.AHSAP);
      ic.kutu(-0.10, 0.10, yk, yk + 0.006, zSirt + 0.24, zk1 - 0.02);
      if (!az) {
        ic.ayar(CEVIZ_ACIK, M.AHSAP);
        for (let q = 0; q < 6; q++) { const x = -0.085 + q * 0.034; ic.kutu(x, x + 0.004, yk + 0.0062, yk + 0.0066, zSirt + 0.26, zk1 - 0.04); }
      }
      ic.ayar(ALU_R, M.ALU);
      ic.kutu(-0.122, -0.112, yk - 0.01, yk + 0.008, zk0 + 0.04, zk1);
      ic.kutu(0.112, 0.122, yk - 0.01, yk + 0.008, zk0 + 0.04, zk1);
      // vites seçici (kısa alüminyum + deri)
      ic.ayar(ALU_R, M.ALU);
      ic.yKutu(0, yk + 0.03, zVites + 0.02, 0.05, 0.05, 0.09, 0.018, az ? 1 : 2);
      ic.ayar(ESPRESSO, M.DERI);
      ic.yKutu(0, yk + 0.068, zVites + 0.015, 0.046, 0.03, 0.08, 0.014, az ? 1 : 2);
      // döner kumanda + düğmeler
      ic.ayar(ALU_R, M.ALU);
      ic.geo(new THREE.CylinderGeometry(0.03, 0.032, 0.022, az ? 10 : 20).translate(0, yk + 0.017, zVites - 0.12));
      if (!az) for (let q = 0; q < 4; q++) ic.yKutu(-0.06 + q * 0.04, yk + 0.01, zVites + 0.13, 0.026, 0.008, 0.02, 0.003, 1);
      // kolçak (ön koltuklar arası)
      ic.ayar(KONYAK, M.DERI);
      ic.yKutu(0, yk + 0.04, zSirt + 0.10, 0.20, 0.07, 0.30, 0.03, az ? 1 : 2);
      // ortam aydınlatması: konsol yanlarında ince amber çizgi
      if (!az) { ayr.ayar('#8a5528', M.LED, K.IC); for (const s of [-1, 1]) ayr.kutu(s * 0.121, s * 0.123, yk - 0.03, yk - 0.024, zk0 + 0.05, zk1 - 0.02); }
    }
    // --- Torpido yüzü: ceviz şerit (yolcu tarafı ve orta), alüminyum çıta, ortam ışığı ---
    {
      const yw0 = yTorpUst - 0.074, yw1 = yTorpUst - 0.046, zf = zTorpArka + 0.002;
      ic.ayar(CEVIZ, M.AHSAP);
      ic.kutu(-0.83, ex - 0.235, yw0, yw1, zf - 0.012, zf + 0.004);
      if (!az) {
        ic.ayar(CEVIZ_ACIK, M.AHSAP);
        for (let q = 0; q < 3; q++) ic.kutu(-0.83, ex - 0.235, yw0 + 0.007 + q * 0.007, yw0 + 0.008 + q * 0.007, zf - 0.0125, zf - 0.012);
      }
      ic.ayar(ALU_R, M.ALU);
      ic.kutu(-0.83, ex - 0.235, yw1, yw1 + 0.004, zf - 0.013, zf + 0.004);
      ayr.ayar('#8a5528', M.LED, K.IC);
      ayr.kutu(-0.83, ex - 0.235, yw0 - 0.006, yw0 - 0.002, zf - 0.010, zf - 0.004);
      // geniş dijital ekran: gösterge yuvasından ortaya uzanan tek cam yüzey (kadranlar sanal göstergeler gibi gömülü)
      const xs0 = ex + 0.205, xs1 = -0.21, ys0 = gy - 0.085, ys1 = gy + 0.075, zs_ = zTorpArka - 0.006;
      ic.ayar('#030405', M.EKRAN);
      ic.kutu(xs1, xs0, ys0, ys1, zs_ - 0.004, zs_ + 0.02);
      ic.ayar(ALU_R, M.ALU);
      ic.kutu(xs1 - 0.006, xs0 + 0.006, ys0 - 0.006, ys0, zs_ - 0.005, zs_ + 0.02);
      // orta bölüm: harita / medya arayüzü (her zaman yanık ekran kanalı)
      const zE = zs_ - 0.0055;
      const kare = (x0, x1, y0, y1, renkE) => { ayr.ayar(renkE, M.EKRAN, K.EKRAN); ayr.dortgen([x0, y0, zE], [x1, y0, zE], [x1, y1, zE], [x0, y1, zE], [0, 0, -1]); };
      const xa = ex - 0.215, xb = xs1 + 0.012; // orta ekran x aralığı (xa > xb)
      kare(xa, xb, ys0 + 0.012, ys1 - 0.012, '#0b1a2c');
      if (!az) {
        const kz = zE - 0.0006;
        const yol = (x0, y0, x1, y1, g, renkE) => {
          ayr.ayar(renkE, M.EKRAN, K.EKRAN);
          const dx = x1 - x0, dy = y1 - y0, L = Math.hypot(dx, dy) || 1, nx = -dy / L * g / 2, ny = dx / L * g / 2;
          ayr.dortgen([x0 - nx, y0 - ny, kz], [x1 - nx, y1 - ny, kz], [x1 + nx, y1 + ny, kz], [x0 + nx, y0 + ny, kz], [0, 0, -1]);
        };
        const X = (u) => xa + (xb - xa) * u, Y = (v) => ys0 + 0.012 + (ys1 - ys0 - 0.024) * v;
        yol(X(0.05), Y(0.2), X(0.95), Y(0.35), 0.004, '#3a5878');
        yol(X(0.3), Y(0.0), X(0.42), Y(1.0), 0.004, '#3a5878');
        yol(X(0.62), Y(0.05), X(0.75), Y(0.95), 0.003, '#2c4560');
        yol(X(0.05), Y(0.72), X(0.95), Y(0.62), 0.003, '#2c4560');
        yol(X(0.36), Y(0.28), X(0.68), Y(0.66), 0.006, '#46a8ff');
        yol(X(0.68), Y(0.66), X(0.86), Y(0.64), 0.006, '#46a8ff');
        // üst durum çubuğu ve sağda medya karoları
        kare(X(0.0) - 0.0, X(1.0), Y(0.9), Y(1.0), '#14283e');
        for (let q = 0; q < 3; q++) kare(X(0.78), X(0.97), Y(0.08 + q * 0.26), Y(0.28 + q * 0.26), q === 0 ? '#c88a3c' : '#25476a');
      }
      // gösterge tarafı: kadranların çevresinde ince mavi halka çizgisi (dijital görünüm)
      ayr.ayar('#2a6ab0', M.EKRAN, K.EKRAN);
      ayr.dortgen([ex + 0.19, ys0 + 0.006, zE], [ex - 0.19, ys0 + 0.006, zE], [ex - 0.19, ys0 + 0.009, zE], [ex + 0.19, ys0 + 0.009, zE], [0, 0, -1]);
      // ekran altı: ince alüminyum dokunmatik düğme sırası
      if (!az) { ic.ayar(ALU_R, M.ALU); for (let q = 0; q < 7; q++) { const x = -0.19 + q * 0.055; ic.yKutu(x, ys0 - 0.022, zs_ + 0.004, 0.036, 0.012, 0.012, 0.004, 1); } }
    }
    // --- Kapı iç panelleri + kabin iç duvarları (pencere altından tabana; arka camdan da görünür) ---
    {
      const n = az ? 6 : 14;
      const z0 = Z_CAM_ON - 0.04, z1 = Z_CAM_ARKA + 0.04;
      // arka tekerlek havuzu bölgesi (duvar havuzun üstünde biter; bölge sınırları tam dilim sınırı)
      const hvOn = KEMER[1].zw + KEMER[1].r + 0.07, hvArka = Math.max(z1, KEMER[1].zw - KEMER[1].r - 0.07), hvY = R_TEKER + KEMER[1].r + 0.03;
      const zler = [];
      for (let q = 0; q <= n; q++) zler.push(z0 + (z1 - z0) * q / n);
      zler.push(hvOn, hvArka);
      zler.sort((a, b) => b - a);
      for (let q = zler.length - 1; q > 0; q--) if (zler[q - 1] - zler[q] < 0.02) zler.splice(q, 1);
      for (const s of [1, -1]) {
        for (let q = 0; q < zler.length - 1; q++) {
          const za = zler[q], zb = zler[q + 1];
          const ka = kesit(za), kb = kesit(zb);
          const xa = s * (ka.xb - 0.035), xbb = s * (kb.xb - 0.035);
          const nn = [-s, 0, 0];
          const quad = (p0, p1, p2, p3, renkQ, m) => { ic.ayar(renkQ, m); if (s > 0) ic.dortgen(p0, p1, p2, p3, nn); else ic.dortgen(p0, p3, p2, p1, nn); };
          const ya0 = ka.yb - 0.012, yb0 = kb.yb - 0.012;
          // arka tekerlek havuzu: duvar havuzun üstünde biter, havuz kapağı içe doğru
          const icinde = (za + zb) / 2 < hvOn && (za + zb) / 2 > hvArka;
          const altA = icinde ? hvY : yTaban, altB = altA;
          // bel kapağı (dıştan içe)
          ic.ayar(ESPRESSO, M.DERI);
          const ust = [s * ka.xb, ka.yb - 0.002, za], ust2 = [s * kb.xb, kb.yb - 0.002, zb];
          if (s > 0) ic.dortgen(ust, ust2, [xbb, yb0, zb], [xa, ya0, za], [0, 1, 0]); else ic.dortgen(ust, [xa, ya0, za], [xbb, yb0, zb], ust2, [0, 1, 0]);
          // espresso üst bant, ceviz şerit, konyak alt panel
          quad([xa, ya0, za], [xbb, yb0, zb], [xbb, yb0 - 0.09, zb], [xa, ya0 - 0.09, za], ESPRESSO, M.DERI);
          quad([xa, ya0 - 0.09, za], [xbb, yb0 - 0.09, zb], [xbb, yb0 - 0.125, zb], [xa, ya0 - 0.125, za], CEVIZ, M.AHSAP);
          const yk0 = Math.max(altA, ya0 - 0.36), yk1 = Math.max(altB, yb0 - 0.36);
          quad([xa, ya0 - 0.125, za], [xbb, yb0 - 0.125, zb], [xbb, Math.max(yk1, yb0 - 0.16), zb], [xa, Math.max(yk0, ya0 - 0.16), za], ESPRESSO, M.DERI);
          if (yk0 < ya0 - 0.16 || yk1 < yb0 - 0.16) quad([xa, ya0 - 0.16, za], [xbb, yb0 - 0.16, zb], [xbb, yk1, zb], [xa, yk0, za], KONYAK, M.DERI);
          quad([xa, yk0, za], [xbb, yk1, zb], [xbb, altB, zb], [xa, altA, za], ESPRESSO, M.DERI_MAT);
          if (altA > yTaban + 0.01 || altB > yTaban + 0.01) {
            const xi = s * 0.585;
            ic.ayar(KONYAK_KOYU, M.DERI);
            if (s > 0) ic.dortgen([xi, altA, za], [xi, altB, zb], [xbb, altB, zb], [xa, altA, za], [0, 1, 0]); else ic.dortgen([xi, altA, za], [xa, altA, za], [xbb, altB, zb], [xi, altB, zb], [0, 1, 0]);
            quad([xi + 0, altA, za], [xi, altB, zb], [xi, yTaban, zb], [xi, yTaban, za], KONYAK_KOYU, M.DERI);
            // havuz uç kapakları (kabine bakan)
            for (const [zz, xw, yon] of [[za, xa, 1], [zb, xbb, -1]]) {
              if (Math.abs(zz - hvOn) > 1e-6 && Math.abs(zz - hvArka) > 1e-6) continue;
              const P = [[xi, yTaban, zz], [xw, yTaban, zz], [xw, hvY, zz], [xi, hvY, zz]], nz = [0, 0, -yon];
              ic.ayar(KONYAK_KOYU, M.DERI);
              if ((s > 0) === (yon > 0)) ic.dortgen(P[0], P[3], P[2], P[1], nz); else ic.dortgen(P[0], P[1], P[2], P[3], nz);
            }
          }
          if (!az) {
            ayr.ayar('#8a5528', M.LED, K.IC);
            const o = -s * 0.002;
            if (s > 0) ayr.dortgen([xa + o, ya0 - 0.127, za], [xbb + o, yb0 - 0.127, zb], [xbb + o, yb0 - 0.131, zb], [xa + o, ya0 - 0.131, za], nn);
            else ayr.dortgen([xa + o, ya0 - 0.127, za], [xa + o, ya0 - 0.131, za], [xbb + o, yb0 - 0.131, zb], [xbb + o, yb0 - 0.127, zb], nn);
          }
        }
      }
      // ön cam altı kaporta tavası (torpido önü ile cam tabanı arası): torpidonun ön kenarından (y 0,924) kaputun cam
      // tabanındaki arka kenarına (y ~0,95) yükselir. Eskiden 0,874'te düz ve yüzü aşağı dönüktü (köşe sırası): gözden
      // bakınca çizilmiyordu, torpido ile kaput arasındaki aralıktan kaputun altı (arka yüzler) ve yol görünüyordu
      ic.ayar('#121212', M.SIYAH);
      ic.dortgen([-0.82, 0.924, 0.36], [-0.82, 0.952, Z_CAM_ON + 0.03], [0.82, 0.952, Z_CAM_ON + 0.03], [0.82, 0.924, 0.36], [0, 0.984, -0.177]);
      // tavanın arka kenarından aşağı ön duvar (kabine bakar): torpidonun alçak ön kısmının (y 0,85) üstünden ve tavanın
      // altından geçen bakış (iki yanda, direk diplerine doğru) kaputun altına girmesin
      ic.dortgen([-0.80, 0.60, 0.36], [-0.80, 0.925, 0.36], [0.80, 0.925, 0.36], [0.80, 0.60, 0.36], [0, 0, -1]);
    }
  } else {
    // sade iç: koyu koltuk blokları + iç duvar
    ic.ayar(KONYAK, M.DERI);
    for (const cx of [ex, -ex]) { ic.kutu(cx - 0.22, cx + 0.22, yTaban + 0.05, yTaban + 0.24, zSirt, zSirt + 0.45); ic.kutu(cx - 0.21, cx + 0.21, yTaban + 0.2, ey - 0.05, zSirt - 0.08, zSirt + 0.02); }
    ic.ayar(ESPRESSO, M.DERI);
    for (const s of [1, -1]) ic.kutu(s * 0.80, s * 0.84, 0.40, 0.86, -0.95, 0.44);
    ic.kutu(-0.70, 0.70, yTaban, 0.90, -1.8, -1.36);
  }

  // ============================ 8) TEKERLEKLER (tek InstancedMesh) ============================
  const uTek = { value: [new THREE.Vector4(0, 0, 1, 1), new THREE.Vector4(0, 0, 1, -1), new THREE.Vector4(0, 0, 1.13, 1), new THREE.Vector4(0, 0, 1.13, -1)] };
  const tekerM = tekerMalzemesi(uTek);
  const tekerIM = new THREE.InstancedMesh(tekerGeometrisi(az), tekerM, 4);
  tekerIM.name = 'luks_tekerler';
  const yerler = [[IZ_ON, ON_AKS], [-IZ_ON, ON_AKS], [IZ_ARKA, ARKA_AKS], [-IZ_ARKA, ARKA_AKS]];
  const _m = new THREE.Matrix4();
  yerler.forEach(([x, z], i) => { tekerIM.setMatrixAt(i, _m.makeTranslation(x, R_TEKER, z)); });
  tekerIM.instanceMatrix.needsUpdate = true;
  tekerIM.computeBoundingBox(); tekerIM.computeBoundingSphere();
  tekerIM.frustumCulled = false;
  tekerIM.castShadow = !mobil; tekerIM.receiveShadow = true;
  grup.add(tekerIM);
  // Dönme vekilleri (oyun döngüsü rotation.x / rotation.y yazar; gölgelendirici her çizimde okur)
  const vekilGeo = new THREE.BufferGeometry();
  const vekil = () => { const m = new THREE.Mesh(vekilGeo, tekerM); m.visible = false; m.userData.yaricap = R_TEKER; return m; };
  const onlar = [], tekerler = [];
  for (const [x, z] of yerler.slice(0, 2)) {
    const mil = new THREE.Group(); mil.position.set(x, R_TEKER, z); grup.add(mil);
    const v = vekil(); mil.add(v); onlar.push(mil); tekerler.push(v);
  }
  { const v = vekil(); v.position.set(0, R_TEKER, ARKA_AKS); grup.add(v); tekerler.push(v); }
  tekerIM.onBeforeRender = () => {
    const [a, b] = onlar, [sa, sb, sr] = tekerler;
    const u = uTek.value;
    u[0].x = a.rotation.y; u[0].y = sa.rotation.x;
    u[1].x = b.rotation.y; u[1].y = -sb.rotation.x;
    u[2].x = 0; u[2].y = sr.rotation.x;
    u[3].x = 0; u[3].y = -sr.rotation.x;
  };

  // ============================ 9) ÇİZİMLER ============================
  const boyaMesh = new THREE.Mesh(boya.geometri(), boyaM);
  boyaMesh.name = 'luks_boya'; boyaMesh.castShadow = true; boyaMesh.receiveShadow = true;
  // tek ayrıntı çizimi: dış ayrıntılar + lambalar + iç mekân
  const birlesik = new Yigin();
  for (const y of [ayr, ic]) {
    birlesik.P.push(...y.P); birlesik.N.push(...y.N); birlesik.C.push(...y.C); birlesik.K.push(...y.K); birlesik.R.push(...y.R); birlesik.S.push(...y.S);
  }
  const ayrMesh = new THREE.Mesh(birlesik.geometri(), ayrM);
  ayrMesh.name = 'luks_ayrinti'; ayrMesh.castShadow = !mobil; ayrMesh.receiveShadow = true;
  const camGeo = (() => {
    const P = new Float32Array(cam.length * 3), N = new Float32Array(cam.length * 3), Cc = new Float32Array(cam.length * 4);
    cam.forEach((v, i) => { P.set(v.p, i * 3); N.set(v.n, i * 3); Cc.set(v.c, i * 4); });
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(P, 3));
    g.setAttribute('normal', new THREE.BufferAttribute(N, 3));
    g.setAttribute('color', new THREE.BufferAttribute(Cc, 4));
    g.computeBoundingSphere();
    return g;
  })();
  const camMesh = new THREE.Mesh(camGeo, camM);
  camMesh.name = 'luks_cam'; camMesh.renderOrder = 2; camMesh.castShadow = false; camMesh.receiveShadow = false;
  const plakaMesh = new THREE.Mesh(plakaGeo, plakaMalz(plakaYazi));
  plakaMesh.name = 'luks_plaka'; plakaMesh.castShadow = false;
  grup.add(boyaMesh, ayrMesh, camMesh, plakaMesh);
  ortamBagla(boyaMesh, [[boyaM, 1.0], [ayrM, 1.0], [camM, 2.2], [tekerM, 1.0]]);

  const farlar = (gece) => lamba.guncelle({ far: gece ? 1 : 0, ic: !!gece });
  lamba.guncelle({});

  return {
    grup,
    tekerler,
    onlar,
    // teker teması (teker-temas.js): dört teker tek InstancedMesh olduğu için yükseklikleri örnek matrislerinden
    tekerNoktalari: yerler.map(([x, z]) => [x, z]),
    tekerYaricap: R_TEKER,
    tekerOfsetAyarla: (dy) => {
      yerler.forEach(([x, z], i) => tekerIM.setMatrixAt(i, _m.makeTranslation(x, R_TEKER + (dy[i] || 0), z)));
      tekerIM.instanceMatrix.needsUpdate = true;
    },
    direksiyon: icSon.direksiyon,
    ibreler: icSon.ibreler,
    kabinGoz: icSon.kabinGoz,
    icGorunum: icSon.icGorunum,
    farNoktalari,
    stopNoktalari,
    surusAyar: { ...(bilgi?.surusAyar ?? LUKS_SURUS) },
    renkAyarla(css) { if (css) boyaM.color.copy(C(css)); },
    plakaAyarla(yazi) {
      const temiz = String(yazi ?? plakaYazi).toUpperCase().trim().slice(0, 12) || plakaYazi;
      plakaMesh.material = plakaMalz(temiz);
    },
    lambalar(durum) { lamba.guncelle(durum); },
    farlar,
  };
}
