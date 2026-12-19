// Hatchback (5 kapılı kompakt şehir arabası): markasız, özgün tasarım, Lüks GT (arac-luks.js) yöntemiyle gerçekçi yeniden yapım
// (Claude-Hatch). Logo, amblem ya da tanınır bir marka/model ayrıntısı yok: genel 2000'ler–2010'lar kompakt hatchback
// oranları (kısa eğimli kaput, 31° ön cam, uzun tavan, 54° arka cam ve tavan spoyleri, kalın C direği, yükselen bel çizgisi).
// Gövde: kesitlerden pürüzsüz loft (alt süperelips + omuz ve kaput Bezier eğrileri, G1 sürekli), burun ve kuyruk süperelips
// kapaklarla kapanır; jant kemerleri gövdeden oyulur; cam evi aynı yüzeyden bölgelere ayrılır (ön cam, siyah B direği ve arka
// kapı çerçevesi, ön/arka kapı ve kelebek camları, boya direkler, arka cam; camlarda siyah seramik kenar). Gövde altı ve
// tampon altları koyu plastik. Ayrıntı: kapı ve tampon birleşim çizgileri, gövde renkli kapı kolları ve aynalar (ayna sinyali),
// yakıt kapağı, kaput çizgileri, silecekler (arka silecek dahil), ön ve arka plaka, köpekbalığı anteni.
// Ön: kanatlara doğru süpürülen farlar (projektör, uzun far, LED gündüz ışığı "L"si, sinyal, şeffaf kapak), ince üst ızgara,
// petek desenli alt ızgara, sis farları, siyah alt dudak. Arka: köşeye sarılan stoplar (LED "C" ışık kılavuzu, sinyal, geri
// vites, şeffaf kapak), spoylerde üçüncü stop, bagaj kapağı kolu ve plaka lambası, siyah difüzör bandı, reflektörler, tek egzoz.
// Malzemeler (Lüks GT ile aynı yaklaşım): boya MeshPhysicalMaterial (metalik, vernik), ayrıntı tek malzeme (köşe başına
// pürüzlülük/metallik + 9 lamba kanalı), cam köşe saydamlıklı, tekerlekler tek InstancedMesh (dönme ve direksiyon açısı
// gölgelendiricide; kaliper dönmez); ortam yansıması sahnenin ortamından (garajda stüdyo PMREM), yataya ve aşağıya dönen
// yansımalarda sokak/yer örtüsü.
// İç: arac-ic.js aracIciKur (sürücü, direksiyon, 9-3 eller, ön kollar, kadranlar, torpido, konsol, düz vites, el freni) +
// kumaş koltuklar (ayrı başlıklar, krom çubuklar), 60/40 arka sıra (üç başlık), kapı döşemeleri, tavan döşemesi, bagaj rafı,
// torpido üstünde dokunmatik ekran.
// Çizim: boya, ayrıntı (dış + lamba + iç), cam, tekerlek (4 örnek), plaka, direksiyon, eller, 2 ön kol, kafa = 10
// (kabinde kafa yerine ibreler). Üçgen: bilgisayarda ~35,6 bin, telefonda ~9,9 bin. Sade (sec.ic === false: trafik, park,
// galeri): boya + ayrıntı (camlar koyu opak, tekerlekler ve plaka ayrıntıda) = 2 çizim, ~4,8 bin (telefonda ~2,4 bin) üçgen.
// Sözleşme (araclar-modeller.js ile aynı):
//   hatchbackOlustur({ mobil, renk, plaka, ic, plakaMalzemesi }, bilgi?) →
//   { grup, tekerler, onlar, tekerNoktalari, tekerYaricap, tekerOfsetAyarla, renkAyarla, plakaAyarla, lambalar(durum),
//     farlar(gece), farNoktalari, stopNoktalari, kabinGoz(v), direksiyon, ibreler, icGorunum, kollariGuncelle, surusAyar }
// Yerel eksenler: +Z ileri, +X sol (sürücü), +Y yukarı; lastiklerin altı tam y = 0.
import * as THREE from './lib/three.module.js';
import { Ag, C, LAMBA, lambaMalzemesiKur, aracIciKur } from './arac-ic.js';

// Hafif (1.040 kg), atik şehir arabası (garaj kataloğundaki değerler: araclar-modeller.js ARAC_TURLERI hatchback)
export const HATCH_SURUS = { maxHiz: 31.0, ivme: 9.8, fren: 17.5, donus: 1.14, agirlik: 1040, yerdenYukseklik: 0.16, tekerYaricap: 0.315, aks: 2.48 };

// ---------------------------------------------------------------------------------------------
// Ölçüler (m): boy ~3,95, en 1,73, yükseklik 1,47, dingil mesafesi 2,48, iz 1,49, 195/55 R16
// ---------------------------------------------------------------------------------------------
const ON_AKS = 1.24, ARKA_AKS = -1.24, R_TEKER = 0.315;
const IZ_ON = 0.745, IZ_ARKA = 0.742;
const KEMER = [{ zw: ON_AKS, r: 0.368, xi: 0.54 }, { zw: ARKA_AKS, r: 0.362, xi: 0.58 }];
const Z_ON_KAP = 1.98, RC_ON = 0.07, M_ON = 5.0, YM_ON = 0.55;         // burun: neredeyse dik, sıkı kenarlı ön yüz        // burun kapağı → uç z = 2.06
const Z_ARKA_KAP = -1.80, RC_ARKA = 0.08, M_ARKA = 4.0, YM_ARKA = 0.60; // kuyruk kapağı → uç z = -1.88
const Z_CAM_ON = 0.72, Z_CAM_ARKA = -1.68;                              // ön cam tabanı, arka cam tabanı
const Z_CAM_UST = -0.06, Z_TAVAN = -0.50, Z_ARKA_CAM_UST = -1.40;      // ön cam üstü, (cam tavan yok), arka cam üstü
const BOLMELER = [{ z: -0.52, w: 0.075 }, { z: -1.11, w: 0.03 }];       // siyah B direği, arka kapı / kelebek cam ayırıcı
const Z_C = -1.42, EGIM_C = 1.75;                                        // C direği: yan cam üst sınırı (öne yükselen çizgi)
const GOZ = [0.37, 1.16, -0.42];

// Köşe başına malzeme: [pürüzlülük, metallik]
const M = {
  KROM: [0.08, 1], ALU: [0.22, 1], ALU_MAT: [0.4, 0.85], JANT: [0.26, 0.85], JANT_KOYU: [0.42, 0.7], DISK: [0.45, 0.9],
  PARLAK_SIYAH: [0.12, 0.05], SIYAH: [0.62, 0], DOKULU: [0.82, 0], LASTIK: [0.93, 0], LENS: [0.06, 0.35], LED: [0.2, 0],
  REFLEKTOR: [0.14, 1], KUMAS: [0.9, 0], PLASTIK: [0.72, 0], YUMUSAK: [0.66, 0], EKRAN: [0.05, 0.1], KALIPER: [0.35, 0.3],
  HALI: [0.95, 0], IC_VARSAYILAN: [0.72, 0],
};
// Lamba kanalları (kanal özniteliği = kanal + 1; 0 = lamba değil). 0-6 arac-ic.js LAMBA ile aynı (ortak uL dizisi)
const K = { YOK: -1, FAR: LAMBA.FAR, STOP: LAMBA.STOP, GERI: LAMBA.GERI, SOL: LAMBA.SOL_SINYAL, SAG: LAMBA.SAG_SINYAL, PLAKA: LAMBA.PLAKA, IC: LAMBA.IC, GUNDUZ: 7, EKRAN: 8 };

// Renkler
const KROM_R = '#dfe2e6', SIYAH_R = '#0c0d0f', LASTIK_R = '#0f1012', JANT_R = '#c3c7cc';
const TORP = '#2a2c30', TORP_ALT = '#2e3034', PLASTIK_R = '#25272a', KUMAS_R = '#3b3e43', KUMAS_DESEN = '#2b2e33', DIKIS = '#8c9096';
const TAVAN_R = '#b3afa7', DIREK_R = '#55544f', HALI_R = '#1c1d1f', GUMUS = '#a3a8ae';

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
  w: egri([[-1.80, 0.832], [-1.62, 0.852], [-1.40, 0.864], [-1.24, 0.868], [-0.90, 0.864], [-0.30, 0.860], [0.40, 0.861], [0.90, 0.864], [1.24, 0.866], [1.55, 0.858], [1.75, 0.843], [1.88, 0.818], [1.98, 0.778]]),
  yc: egri([[-1.80, 0.76], [-1.50, 0.73], [-1.0, 0.69], [-0.3, 0.66], [0.5, 0.635], [1.2, 0.60], [1.98, 0.56]]),
  ybot: egri([[-1.80, 0.33], [-1.62, 0.25], [-1.40, 0.185], [-1.0, 0.165], [1.0, 0.162], [1.45, 0.18], [1.70, 0.215], [1.98, 0.262]]),
  ins: egri([[-1.80, 0.17], [-1.65, 0.12], [-1.45, 0.085], [-1.0, 0.07], [-0.3, 0.066], [0.4, 0.07], [0.72, 0.082], [0.95, 0.088], [1.3, 0.092], [1.7, 0.096], [1.98, 0.10]]),
  yb: egri([[-1.80, 0.972], [-1.60, 0.985], [-1.30, 0.975], [-0.80, 0.955], [-0.20, 0.934], [0.40, 0.916], [0.72, 0.902], [1.0, 0.878], [1.40, 0.848], [1.70, 0.822], [1.90, 0.798], [1.98, 0.772]]),
  al: egri([[-1.80, 1.0], [-1.68, 0.85], [-1.55, 0.55], [-1.35, 0.32], [-0.8, 0.22], [0.3, 0.22], [0.6, 0.30], [0.85, 0.50], [1.1, 0.60], [1.6, 0.64], [1.98, 0.70]]),
  yt: egri([[-1.80, 0.985], [-1.72, 0.995], [-1.60, 1.0], [-1.0, 1.0], [0.5, 0.965], [0.72, 0.938], [0.95, 0.918], [1.25, 0.89], [1.55, 0.865], [1.80, 0.84], [1.92, 0.822], [1.98, 0.80]]),
  // kesit biçimi: alt süperelips üssü (önde köşeli), omuz ve kaput Bezier kontrol uzunlukları (önde keskin çamurluk omzu)
  nl: egri([[-1.80, 7.0], [-1.5, 5.5], [-1.0, 5.0], [1.0, 5.0], [1.5, 6.5], [1.98, 9.0]]),
  lu: egri([[-1.80, 0.16], [0.6, 0.16], [0.95, 0.08], [1.98, 0.06]]),
  yk: egri([[-1.80, 0.42], [0.6, 0.42], [0.95, 0.30], [1.98, 0.28]]),
  // kabin
  ycl: egri([[-1.68, 0.995], [-1.62, 1.085], [-1.55, 1.19], [-1.48, 1.295], [-1.41, 1.38], [-1.32, 1.428], [-1.15, 1.452], [-0.80, 1.468], [-0.45, 1.468], [-0.20, 1.452], [-0.05, 1.42], [0.10, 1.345], [0.30, 1.222], [0.50, 1.093], [0.72, 0.938]]),
  ag: egri([[-1.68, 0.62], [-1.50, 0.42], [-1.30, 0.26], [-0.8, 0.19], [0.0, 0.18], [0.5, 0.22], [0.72, 0.32]]),
  xt3: egri([[-1.68, 0.60], [-1.50, 0.595], [-1.30, 0.585], [-0.60, 0.585], [-0.10, 0.60], [0.30, 0.665], [0.72, 0.725]]),
};

function kesit(z) {
  const w = PR.w(z), ins = PR.ins(z);
  return { z, w, yc: PR.yc(z), ybot: PR.ybot(z), xb: w - ins, yb: PR.yb(z), al: PR.al(z), yt: PR.yt(z), nl: PR.nl(z), lu: PR.lu(z), yk: PR.yk(z) };
}
// Alt süperelips: a = 0 alt orta → a = 1 en geniş nokta (dik teğet)
function altN(k, a) {
  const th = (1 - a) * Math.PI * 0.5, p = 2 / k.nl;
  return [k.w * kuvvet(Math.sin(a * Math.PI * 0.5), p), k.yc - (k.yc - k.ybot) * kuvvet(Math.sin(th), p)];
}
// Yan (omuz): a = 0 en geniş nokta (dik) → a = 1 bel çizgisi (teğet açısı al)
function yanN(k, a) {
  const h = k.yb - k.yc, sa = Math.sin(k.al), ca = Math.cos(k.al), L = Math.hypot(k.w - k.xb, h) * k.yk;
  return bez([k.w, k.yc], [k.w, k.yc + h * 0.45], [k.xb + sa * L, k.yb - ca * L], [k.xb, k.yb], a);
}
// Üst (kaput / bagaj): a = 0 bel çizgisi (aynı teğet) → a = 1 orta (yatay)
function ustN(k, a) {
  const sa = Math.sin(k.al), ca = Math.cos(k.al), L = k.xb * k.lu;
  return bez([k.xb, k.yb], [k.xb - sa * L, k.yb + ca * L], [k.xb * 0.52, k.yt], [0, k.yt], a);
}
// Kabin (cam evi): t = 0 bel → t = 1 tavan ortası; uçlarda kaput/bagaj eğrisine karışır (β)
function kabinBeta(z) { return Math.min(yumusak(Z_CAM_ON, Z_CAM_ON - 0.10, z), yumusak(Z_CAM_ARKA, Z_CAM_ARKA + 0.10, z)); }
function kabinN(k, ycl, ag, beta, t) {
  const u = ustN(k, t);
  if (beta <= 0) return u;
  const h = Math.max(0.001, ycl - k.yb), sa = Math.sin(ag), ca = Math.cos(ag);
  const c = bez([k.xb, k.yb], [k.xb - sa * 0.92 * h, k.yb + ca * 0.92 * h], [k.xb * 0.62, ycl], [0, ycl], t);
  return [u[0] + (c[0] - u[0]) * beta, u[1] + (c[1] - u[1]) * beta];
}
const kabinNokta = (z, t) => kabinN(kesit(z), PR.ycl(z), PR.ag(z), kabinBeta(z), t);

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
      const tx = b[0] - a[0], ty = b[1] - a[1], tz = b[2] - a[2];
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
  // Başka yığını (isteğe bağlı dönüşümle) ekle
  ekle(y, mat = null) {
    if (!mat) { this.P.push(...y.P); this.N.push(...y.N); }
    else {
      const v = new THREE.Vector3(), nm = new THREE.Matrix3().getNormalMatrix(mat);
      for (let i = 0; i < y.P.length; i += 3) {
        v.set(y.P[i], y.P[i + 1], y.P[i + 2]).applyMatrix4(mat); this.P.push(v.x, v.y, v.z);
        v.set(y.N[i], y.N[i + 1], y.N[i + 2]).applyMatrix3(nm).normalize(); this.N.push(v.x, v.y, v.z);
      }
    }
    this.C.push(...y.C); this.K.push(...y.K); this.R.push(...y.R); this.S.push(...y.S);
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
// Yer ve sokak örtüsü: araç yan yüzleri ve altı gökyüzünü yansıtıp krom ya da soluk görünmesin; yansıma vektörü yataya ve
// aşağıya döndükçe ortam ışığı azalır (yukarı bakan kaput ve tavan gökyüzünü tam yansıtır)
const YER_ORTU = 'float yerOrtu( vec3 v ) { return mix( 0.12, 1.0, smoothstep( -0.2, 0.5, v.y ) ); }\n';
function yerYansimasi(sh) {
  const parca = THREE.ShaderChunk.envmap_physical_pars_fragment
    .replace('return envMapColor.rgb * envMapIntensity;', 'return envMapColor.rgb * envMapIntensity * yerOrtu( reflectVec );')
    .replace('return PI * envMapColor.rgb * envMapIntensity;', 'return PI * envMapColor.rgb * envMapIntensity * yerOrtu( worldNormal );');
  sh.fragmentShader = sh.fragmentShader.replace('#include <envmap_physical_pars_fragment>', YER_ORTU + parca);
}

// Köşe başına pürüzlülük/metallik (pbr) ve 9 kanallı lamba ışıması (kanal) — ayrıntı, lamba, iç mekân aynı çizimde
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
  mat.customProgramCacheKey = () => 'agrida-hatch-ayrinti-v1';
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
  mat.customProgramCacheKey = () => 'agrida-hatch-teker-v1';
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

// Ön / arka yüz: (x, y) → gövde yüzeyinde en önde / en arkada nokta ve yumuşak normal (ızgara, far, stop yüzeye oturur).
// Tam ışın-üçgen kesişimi (xy kovalarında), normal köşe normallerinden ağırlıklı
function yuzHaritasi(pos, nor, tris, onMu, zEsik) {
  const NX = 42, NY = 26, X0 = -1.0, X1 = 1.0, Y0 = 0.1, Y1 = 1.1;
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
// Tekerlek (merkez orijinde, eksen X, jant yüzü +X): 195/55 R16 lastik, 5 çift kollu gümüş boyalı alaşım jant, fren diski
// ve kaliper. L: 2 ayrıntılı, 1 telefon, 0 sade (trafik)
// ---------------------------------------------------------------------------------------------
function tekerYigini(L) {
  const y = new Yigin();
  const seg = [10, 12, 36][L];
  const torna = (prof, renk, m, segS = seg) => { // prof: [r, x] çiftleri → x ekseni etrafında döndür
    y.ayar(renk, m);
    const g = new THREE.LatheGeometry(prof.map(([r, x]) => new THREE.Vector2(r, -x)), segS);
    g.rotateZ(Math.PI / 2); // eksen Y → X (profil y → -x)
    y.geo(g);
  };
  const W = 0.0975; // yarı lastik genişliği (195 mm)
  const RJ = 0.203; // jant yarıçapı (16")
  const lp = L === 2
    ? [[RJ + 0.002, -W * 0.92], [0.232, -W * 0.99], [0.268, -W * 1.035], [0.296, -W * 0.98], [0.310, -W * 0.85], [0.315, -W * 0.45], [0.315, W * 0.45], [0.310, W * 0.85], [0.296, W * 0.98], [0.268, W * 1.035], [0.232, W * 0.99], [RJ + 0.002, W * 0.92]]
    : [[RJ + 0.002, -W * 0.92], [0.268, -W * 1.03], [0.315, -W * 0.6], [0.315, W * 0.6], [0.268, W * 1.03], [RJ + 0.002, W * 0.92]];
  // profil ters sırada döndürülür: torna x eksenini çevirdiği için düz sırada lastik içten dışa dönük çiziliyor (yanak
  // arka yüz sayılıp atılıyor, lastiğin içi görünüyordu)
  torna(lp.slice().reverse(), LASTIK_R, M.LASTIK);
  // jant dudağı (gümüş) + jant içi (koyu) + arka disk
  torna(L === 2 ? [[RJ - 0.012, W * 0.92], [RJ - 0.001, W * 0.96], [RJ + 0.004, W * 0.88], [RJ - 0.004, W * 0.80]] : [[RJ - 0.012, W * 0.92], [RJ + 0.004, W * 0.9], [RJ - 0.004, W * 0.8]], JANT_R, M.JANT);
  torna([[RJ - 0.006, -W * 0.95], [RJ - 0.006, W * 0.80]], '#45484d', M.JANT_KOYU, [8, 12, 24][L]);
  y.ayar('#232528', M.JANT_KOYU);
  y.geo(new THREE.CircleGeometry(RJ - 0.006, [8, 12, 24][L]).rotateY(Math.PI / 2).translate(-0.01, 0, 0));
  // fren diski (döner) + kaliper (sabit, arkada üstte)
  y.ayar('#6a6d71', M.DISK);
  if (L < 2) y.geo(new THREE.CircleGeometry(0.135, L ? 12 : 8).rotateY(Math.PI / 2).translate(-0.02, 0, 0));
  else {
    y.geo(new THREE.CylinderGeometry(0.135, 0.135, 0.022, 28, 1, false).rotateZ(Math.PI / 2).translate(-0.03, 0, 0));
    y.ayar('#3b3e42', M.DISK);
    y.geo(new THREE.CylinderGeometry(0.075, 0.075, 0.034, 16).rotateZ(Math.PI / 2).translate(-0.018, 0, 0));
  }
  if (L > 0) {
    y.s = 1;
    y.ayar('#2a2c30', M.KALIPER);
    if (L === 1) y.kutu(-0.04, 0.0, 0.085, 0.15, -0.115, -0.03); else y.yKutu(-0.02, 0.115, -0.07, 0.042, 0.06, 0.11, 0.016, 2);
    y.s = 0;
  }
  // 5 çift kol (V biçiminde), çanak: göbekte içte, dudakta dışta; gümüş yüz + koyu yanlar
  const kolSay = 5;
  const x0 = 0.058, x1 = 0.066, x2 = 0.080, d = 0.03;
  for (let i = 0; i < kolSay; i++) {
    const a0 = (i / kolSay) * Math.PI * 2;
    for (const yan of (L === 0 ? [0] : [-1, 1])) {
      const aGobek = a0 + yan * 0.07, aDudak = a0 + yan * 0.20;
      const parca = (ra, rb, aa, ab, xa, xb, wa, wb) => {
        const ca = Math.cos(aa), sa = Math.sin(aa), cb = Math.cos(ab), sb = Math.sin(ab);
        const pa = [xa, ca * ra, sa * ra], pb = [xb, cb * rb, sb * rb];
        const ta = [-sa, ca], tb = [-sb, cb];
        const q = (p, t, w, s, dx) => [p[0] + dx, p[1] + s * w * t[0], p[2] + s * w * t[1]];
        const A1 = q(pa, ta, wa, 1, 0), A2 = q(pa, ta, wa, -1, 0), A3 = q(pa, ta, wa * 0.8, -1, -d), A4 = q(pa, ta, wa * 0.8, 1, -d);
        const B1 = q(pb, tb, wb, 1, 0), B2 = q(pb, tb, wb, -1, 0), B3 = q(pb, tb, wb * 0.8, -1, -d), B4 = q(pb, tb, wb * 0.8, 1, -d);
        y.ayar(JANT_R, M.JANT);
        y.dortgen(A1, B1, B2, A2);
        if (L > 0) {
          y.ayar('#5d6065', M.JANT_KOYU);
          y.dortgen(A2, B2, B3, A3);
          y.dortgen(A4, B4, B1, A1);
        }
      };
      const g = L === 0 ? 0.022 : 0.012;
      const am = (aGobek + aDudak) / 2;
      if (L === 2) { parca(0.055, 0.13, aGobek, am, x0, x1, g, g * 0.95); parca(0.13, RJ - 0.004, am, aDudak, x1, x2, g * 0.95, g * 0.9); }
      else parca(0.055, RJ - 0.004, aGobek, aDudak, x0, x2, g, g * 0.9);
    }
  }
  // göbek: koyu kapak (logo yok) + 5 bijon
  y.ayar('#55585e', M.JANT_KOYU);
  y.geo(new THREE.CylinderGeometry(0.058, 0.062, 0.024, [8, 10, 22][L], 1, L < 2).rotateZ(Math.PI / 2).translate(0.05, 0, 0));
  if (L === 2) {
    y.ayar('#1a1b1e', M.PARLAK_SIYAH);
    y.geo(new THREE.CylinderGeometry(0.028, 0.028, 0.01, 18).rotateZ(Math.PI / 2).translate(0.064, 0, 0));
    y.ayar(KROM_R, M.KROM);
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2 + 0.63;
      y.geo(new THREE.CylinderGeometry(0.007, 0.007, 0.012, 6).rotateZ(Math.PI / 2).translate(0.062, Math.cos(a) * 0.043, Math.sin(a) * 0.043));
    }
  }
  return y;
}

// ---------------------------------------------------------------------------------------------
// Ana kurucu
// ---------------------------------------------------------------------------------------------
export function hatchbackOlustur(sec = {}, bilgi = null) {
  if (typeof window !== 'undefined' && window.__hatchEski) return null; // deneme: eski modelle A/B (araclar/hatchback-dene.mjs)
  const mobil = !!sec.mobil;
  const sade = sec.ic === false;
  const L = sade ? (mobil ? 0 : 1) : (mobil ? 1 : 2); // ayrıntı düzeyi
  const az = L < 2;
  const renk = sec.renk ?? bilgi?.varsayilanRenk ?? '#2b6396';
  const plakaYazi = sec.plaka ?? bilgi?.varsayilanPlaka ?? '04 DB 418';
  const plakaMalz = typeof sec.plakaMalzemesi === 'function' ? sec.plakaMalzemesi : plakaYedekMalzeme;

  const grup = new THREE.Group();
  grup.rotation.order = 'YXZ';
  grup.name = 'hatchback';

  const lamba = lambaMalzemesiKur();
  const uSabit = { value: new THREE.Vector2(1.5, 1.0) }; // gündüz ışığı, ekran (her zaman yanık)
  const boyaM = sade && mobil
    ? new THREE.MeshStandardMaterial({ color: C(renk), metalness: 0.3, roughness: 0.36 })
    : new THREE.MeshPhysicalMaterial({ color: C(renk), metalness: 0.28, roughness: 0.36, clearcoat: 0.85, clearcoatRoughness: 0.06 });
  boyaM.onBeforeCompile = yerYansimasi;
  boyaM.customProgramCacheKey = () => 'agrida-hatch-boya-v1';
  const ayrM = ayrintiMalzemesi(lamba.uL, uSabit);
  const camM = sade ? null : new THREE.MeshPhysicalMaterial({
    vertexColors: true, transparent: true, roughness: 0.02, metalness: 0.0, depthWrite: false, side: THREE.DoubleSide,
  });
  if (camM) {
    camM.userData.outlineParameters = { visible: false };
    camM.onBeforeCompile = yerYansimasi;
    camM.customProgramCacheKey = () => 'agrida-hatch-cam-v1';
  }

  const boya = new Yigin(), ayr = new Yigin(), cam = [], ic = new Yigin();
  ayr.ince = ic.ince = !az;
  boya.ayar('#ffffff', [0, 0]);
  // sade sürümde camlar koyu, parlak ve opak (ayrıntı çiziminde; içerisi görünmez)
  const camEkle = (p, n, rgba) => cam.push({ p, n, c: rgba });

  // ============================ 1) GÖVDE LOFT ============================
  const Nt = [3, 4, 9][L], Ns = [3, 4, 8][L], Nl = [3, 4, 13][L];
  const yari = Nt + Ns + Nl, sutun = 2 * yari + 1;
  const satirlar = [];
  const capSay = [3, 4, 11][L];
  for (let i = 0; i < capSay; i++) {
    const f = (1 - i / capSay) * Math.PI * 0.5;
    satirlar.push({ kap: 'on', k: kuvvet(Math.cos(f), 2 / M_ON), z: Z_ON_KAP + RC_ON * kuvvet(Math.sin(f), 2 / M_ON) });
  }
  {
    const zs = [];
    let z = Z_ON_KAP;
    const carpan = [3.4, 2.4, 1][L];
    const adim = (zz) => {
      const yak = Math.min(Math.abs(zz - ON_AKS), Math.abs(zz - ARKA_AKS));
      return (yak < 0.48 ? 0.05 : 0.085) * carpan;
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
    if (jj <= Nt + Ns) return jj > Nt;
    return 1 - (jj - Nt - Ns) / Nl >= 0.19;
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
            if (dy >= 0) { const Lr = Math.hypot(dz, dy) || 1e-6; z = km.zw + dz / Lr * km.r; y = R_TEKER + dy / Lr * km.r; itildi[i * sutun + j] = 2; }
            else { const sg = dz >= 0 ? 1 : -1; z = km.zw + sg * Math.sqrt(km.r * km.r - dy * dy); itildi[i * sutun + j] = sg; }
          }
        }
      }
      const o = (i * sutun + j) * 3;
      pos[o] = x; pos[o + 1] = y; pos[o + 2] = z;
    }
  }
  // Ön yüz eğimi: burunda (z > 1.70) üst kısım (far ve kaput kenarı) geriye, tampon altı hafif içe yatar → tampon öne çıkar
  {
    const zUc = Z_ON_KAP + RC_ON;
    for (let q = 0; q < satir * sutun; q++) {
      const y = pos[q * 3 + 1], z = pos[q * 3 + 2];
      if (z <= 1.70) continue;
      const t = yumusak(1.70, zUc, z);
      pos[q * 3 + 2] = z - t * (0.30 * Math.max(0, y - 0.56) + 0.30 * Math.max(0, 0.34 - y));
    }
  }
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
      if (f.includes(1) && f.includes(-1)) continue;
      if (f.every((q) => q !== 0)) {
        let en = 0;
        for (let a = 0; a < 4; a++) for (let b = a + 1; b < 4; b++) en = Math.max(en, Math.hypot(pos[vv[a] * 3 + 1] - pos[vv[b] * 3 + 1], pos[vv[a] * 3 + 2] - pos[vv[b] * 3 + 2]));
        if (en > 0.09 * (L === 2 ? 1 : 2.2)) continue;
      }
      hucreler.push([i, j]);
    }
  }
  let ters = false;
  {
    const nTest = izgaraNormal(pos, satir, sutun, hucreler, false);
    const i = Math.floor(satir / 2), j = Nt + Ns;
    if (nTest[(i * sutun + j) * 3] < 0) ters = true;
  }
  const nor = izgaraNormal(pos, satir, sutun, hucreler, ters);
  for (let i = 0; i < satir; i++) {
    const a = i * sutun * 3, b = (i * sutun + sutun - 1) * 3;
    const ny = (nor[a + 1] + nor[b + 1]) * 0.5, nz = (nor[a + 2] + nor[b + 2]) * 0.5, Ln = Math.hypot(ny, nz) || 1;
    nor[a] = nor[b] = 0; nor[a + 1] = nor[b + 1] = ny / Ln; nor[a + 2] = nor[b + 2] = nz / Ln;
  }
  for (const [i, nz] of [[0, 1], [satir - 1, -1]]) for (let j = 0; j < sutun; j++) { const o = (i * sutun + j) * 3; nor[o] = 0; nor[o + 1] = 0; nor[o + 2] = nz; }
  // gövde altı ve tampon altları koyu plastik (boya değil)
  for (const [i, j] of hucreler) {
    const vv = [i * sutun + j, i * sutun + j + 1, (i + 1) * sutun + j, (i + 1) * sutun + j + 1];
    let ym = 0; for (const q of vv) ym += pos[q * 3 + 1]; ym /= 4;
    const s = satirlar[i], zz = s.z;
    const esik = Math.max(PR.ybot(Math.max(Z_ARKA_KAP, Math.min(Z_ON_KAP, zz))) + 0.05, s.kap === 'on' ? 0.285 : 0, s.kap === 'arka' ? 0.36 : 0);
    if (ym < esik) { ayr.ayar('#111214', M.DOKULU); hucreYaz(ayr, pos, nor, sutun, i, j, ters); }
    else hucreYaz(boya, pos, nor, sutun, i, j, ters);
    const v00 = i * sutun + j, v01 = v00 + 1, v10 = v00 + sutun, v11 = v10 + 1;
    govdeTris.push(v00, v10, v11, v00, v11, v01);
  }
  const onYuz = yuzHaritasi(pos, nor, govdeTris, true, Z_ON_KAP - 0.45);
  const arkaYuz = yuzHaritasi(pos, nor, govdeTris, false, Z_ARKA_KAP + 0.40);
  // Gövde içindeki bir noktadan dışa ışın (Möller–Trumbore, uç üçgenleri): far ve stoplar ön/arka yüzden köşeyi dolaşıp yana
  // kesintisiz sarılır (z izdüşümü köşede kayar ve uzar)
  const isinKur = (filtre) => {
    const T = [];
    for (let t = 0; t < govdeTris.length; t += 3) { const a = govdeTris[t], b = govdeTris[t + 1], c = govdeTris[t + 2]; if (filtre(pos[a * 3 + 2], pos[b * 3 + 2], pos[c * 3 + 2])) T.push(a, b, c); }
    return (o, dr) => {
      let enT = Infinity, en = null;
      for (let i = 0; i < T.length; i += 3) {
        const a = T[i] * 3, b = T[i + 1] * 3, c = T[i + 2] * 3;
        const e1x = pos[b] - pos[a], e1y = pos[b + 1] - pos[a + 1], e1z = pos[b + 2] - pos[a + 2];
        const e2x = pos[c] - pos[a], e2y = pos[c + 1] - pos[a + 1], e2z = pos[c + 2] - pos[a + 2];
        const px = dr[1] * e2z - dr[2] * e2y, py = dr[2] * e2x - dr[0] * e2z, pz = dr[0] * e2y - dr[1] * e2x;
        const det = e1x * px + e1y * py + e1z * pz;
        if (Math.abs(det) < 1e-12) continue;
        const inv = 1 / det, sx = o[0] - pos[a], sy = o[1] - pos[a + 1], sz = o[2] - pos[a + 2];
        const u = (sx * px + sy * py + sz * pz) * inv; if (u < -1e-6 || u > 1 + 1e-6) continue;
        const qx = sy * e1z - sz * e1y, qy = sz * e1x - sx * e1z, qz = sx * e1y - sy * e1x;
        const v = (dr[0] * qx + dr[1] * qy + dr[2] * qz) * inv; if (v < -1e-6 || u + v > 1 + 1e-6) continue;
        const t = (e2x * qx + e2y * qy + e2z * qz) * inv;
        if (t > 1e-5 && t < enT) { enT = t; en = [a, b, c, u, v]; }
      }
      if (!en) return null;
      const [a, b, c, u, v] = en, w0 = 1 - u - v;
      let n = [0, 1, 2].map((k) => w0 * nor[a + k] + u * nor[b + k] + v * nor[c + k]);
      const Ln = Math.hypot(...n) || 1; n = n.map((q) => q / Ln);
      return { p: [o[0] + dr[0] * enT, o[1] + dr[1] * enT, o[2] + dr[2] * enT], n };
    };
  };
  const onIsin = isinKur((a, b, c) => Math.max(a, b, c) > 1.35);
  const arkaIsin = isinKur((a, b, c) => Math.min(a, b, c) < -1.3);
  // (φ, y) → yüzey noktası: merkez (cx, y, cz), yatay yön (sin φ, 0, ±cos φ); s: yan (+1 sol, -1 sağ)
  const isinNokta = (isin, cx, cz, yon, fi, y, s, ofs = 0) => {
    const r = isin([s * cx, y, cz], [s * Math.sin(fi), 0, yon * Math.cos(fi)]);
    if (!r) return null;
    return { p: [r.p[0] + r.n[0] * ofs, r.p[1] + r.n[1] * ofs, r.p[2] + r.n[2] * ofs], n: r.n };
  };
  // (φ, v) ızgarası: φ0..φ1 boyunca, her φ'de y alt(φ)..üst(φ); yüz dışa bakar
  const isinYama = (y, isin, cx, cz, yon, s, f0, f1, alt, ust, v0, v1, nu, nv, ofs, renkY, m, kanal = K.YOK, camR = null) => {
    const P = [];
    for (let iv = 0; iv <= nv; iv++) {
      const row = [];
      for (let iu = 0; iu <= nu; iu++) { const fi = f0 + (f1 - f0) * iu / nu, vv = v0 + (v1 - v0) * iv / nv; row.push(isinNokta(isin, cx, cz, yon, fi, alt(fi) + (ust(fi) - alt(fi)) * vv, s, ofs)); }
      P.push(row);
    }
    // sarım: (φ artan, v artan) çapraz çarpımı normalle aynı yönde mi?
    const sira = (a, b, c) => { const ux = b.p[0] - a.p[0], uy = b.p[1] - a.p[1], uz = b.p[2] - a.p[2], vx = c.p[0] - a.p[0], vy = c.p[1] - a.p[1], vz = c.p[2] - a.p[2]; return (uy * vz - uz * vy) * a.n[0] + (uz * vx - ux * vz) * a.n[1] + (ux * vy - uy * vx) * a.n[2] > 0; };
    if (!camR) y.ayar(renkY, m, kanal);
    for (let iv = 0; iv < nv; iv++) for (let iu = 0; iu < nu; iu++) {
      const a = P[iv][iu], b = P[iv][iu + 1], c = P[iv + 1][iu + 1], d = P[iv + 1][iu];
      if (!a || !b || !c || !d) continue;
      const q = sira(a, b, c) ? [a, b, c, a, c, d] : [a, c, b, a, d, c];
      if (camR) { for (const k of q) camEkle(k.p, k.n, camR); continue; }
      y.ucgen(q[0].p, q[1].p, q[2].p, q[0].n, q[1].n, q[2].n); y.ucgen(q[3].p, q[4].p, q[5].p, q[3].n, q[4].n, q[5].n);
    }
  };
  // (φ, y) yolu boyunca yüzeyde şerit
  const isinSerit = (y, isin, cx, cz, yon, s, yol, gen, ofs, kal = 0) => {
    const P = [], N = [];
    for (const [fi, yy] of yol) { const r = isinNokta(isin, cx, cz, yon, fi, yy, s); if (r) { P.push(r.p); N.push(r.n); } }
    y.serit(P, N, gen, ofs, kal);
  };

  // Yan yüzey örnekleyici (x > 0; normal sonlu farklarla)
  const yanYuzey = (z, y, sag = false) => {
    const e = 0.01;
    const x0 = yanNokta(z, y), xz = yanNokta(z + e, y), xy = yanNokta(z, y + e);
    const t1 = [xz - x0, 0, e], t2 = [xy - x0, e, 0];
    let n = [t1[1] * t2[2] - t1[2] * t2[1], t1[2] * t2[0] - t1[0] * t2[2], t1[0] * t2[1] - t1[1] * t2[0]];
    if (n[0] < 0) n = n.map((q) => -q);
    const Ln = Math.hypot(...n); n = n.map((q) => q / Ln);
    return sag ? { p: [-x0, y, z], n: [-n[0], n[1], n[2]] } : { p: [x0, y, z], n };
  };
  const ustYuzey = (z, x) => {
    const e = 0.01, y0 = ustNokta(z, Math.abs(x)), yz = ustNokta(z + e, Math.abs(x)), yx = ustNokta(z, Math.abs(x) + e);
    const sx = Math.sign(x) || 1;
    let n = [-(yx - y0) / e * sx, 1, -(yz - y0) / e];
    const Ln = Math.hypot(...n); n = n.map((q) => q / Ln);
    return { p: [x, y0, z], n };
  };
  const seritYan = (y, noktaFn, adet, gen, ofset, kal = 0) => {
    for (const sag of [false, true]) {
      const P = [], N = [];
      for (let i = 0; i <= adet; i++) { const r = noktaFn(i / adet, sag); P.push(r.p); N.push(r.n); }
      y.serit(P, N, gen, ofset, kal);
    }
  };
  const yolYan = (y, yol, adetCarpan, gen, ofset, kal = 0, yanlar = [false, true]) => { // yol: [[z, y], ...]
    for (const sag of yanlar) {
      const P = [], N = [];
      for (let q = 0; q < yol.length - 1; q++) {
        const [za, ya] = yol[q], [zb, yb] = yol[q + 1];
        const n = Math.max(1, Math.round(Math.hypot(zb - za, yb - ya) / 0.04 * adetCarpan));
        for (let u = (q === 0 ? 0 : 1); u <= n; u++) { const r = yanYuzey(za + (zb - za) * u / n, ya + (yb - ya) * u / n, sag); P.push(r.p); N.push(r.n); }
      }
      y.serit(P, N, gen, ofset, kal);
    }
  };

  // Jant kemeri astarı (koyu, tekerleğe bakan yarım boru; dış kenar gövde yüzeyinin hemen içinde)
  for (const km of KEMER) {
    const n = [8, 12, 26][L];
    for (const s of [1, -1]) {
      const P = [];
      for (let i = 0; i <= n; i++) {
        const a = -1.35 + (i / n) * 2.7;
        const z = km.zw + Math.sin(a) * (km.r - 0.004), y = R_TEKER + Math.cos(a) * (km.r - 0.004);
        if (y < PR.ybot(z) - 0.01) { P.push(null); continue; }
        const xd = Math.max(km.xi + 0.02, yanNokta(z, Math.max(y, PR.ybot(z) + 0.005)) + 0.006);
        P.push({ z, y, xd, nz: -Math.sin(a), ny: -Math.cos(a) });
      }
      ayr.ayar('#0e0f10', M.DOKULU);
      for (let i = 0; i < n; i++) {
        const a = P[i], b = P[i + 1];
        if (!a || !b) continue;
        const n0 = [0, a.ny, a.nz], n1 = [0, b.ny, b.nz];
        const A0 = [s * km.xi, a.y, a.z], A1 = [s * a.xd, a.y, a.z], B0 = [s * km.xi, b.y, b.z], B1 = [s * b.xd, b.y, b.z];
        if (s > 0) { ayr.ucgen(A0, A1, B1, n0, n0, n1); ayr.ucgen(A0, B1, B0, n0, n1, n1); }
        else { ayr.ucgen(A0, B1, A1, n0, n1, n0); ayr.ucgen(A0, B0, B1, n0, n1, n1); }
      }
    }
  }
  // Ön ve arka bölme (gövde boşluğundan kabin içi görünmesin): torpido önü ve bagaj kapağı iç yüzü
  {
    ayr.ayar('#08090a', M.SIYAH);
    const zf = Z_CAM_ON + 0.02, kf = kesit(zf);
    const xf = kf.xb - 0.02, yf = kf.yb - 0.01;
    ayr.dortgen([-xf, 0.17, zf], [xf, 0.17, zf], [xf, yf, zf], [-xf, yf, zf], [0, 0, 1]);
    ayr.dortgen([-xf, 0.17, zf], [-xf, yf, zf], [xf, yf, zf], [xf, 0.17, zf], [0, 0, -1]);
    const zr = Z_CAM_ARKA - 0.025, kr = kesit(zr);
    const xr = kr.xb - 0.02, yr = kr.yb - 0.01;
    ayr.ayar('#2a2c2f', M.PLASTIK);
    ayr.dortgen([-xr, 0.36, zr], [xr, 0.36, zr], [xr, yr, zr], [-xr, yr, zr], [0, 0, 1]);
  }
  // Jant havuzu iç duvarı
  for (const km of KEMER) {
    const n = [6, 10, 22][L];
    for (const s of [1, -1]) {
      const O = [s * km.xi, 0.2, km.zw];
      ayr.ayar('#0a0b0c', M.DOKULU);
      for (let i = 0; i < n; i++) {
        const a0 = -1.35 + (i / n) * 2.7, a1 = -1.35 + ((i + 1) / n) * 2.7;
        const P0 = [s * km.xi, R_TEKER + Math.cos(a0) * km.r, km.zw + Math.sin(a0) * km.r];
        const P1 = [s * km.xi, R_TEKER + Math.cos(a1) * km.r, km.zw + Math.sin(a1) * km.r];
        if (s > 0) ayr.ucgen(O, P0, P1, [1, 0, 0]); else ayr.ucgen(O, P1, P0, [-1, 0, 0]);
      }
    }
  }

  // ============================ 2) KABİN (CAM EVİ) ============================
  {
    const zs = [];
    const adim = [0.2, 0.14, 0.045][L];
    for (let z = Z_CAM_ON; z > Z_CAM_ARKA + 1e-6; z -= adim) zs.push(z);
    zs.push(Z_CAM_ARKA);
    const isaretler = [Z_CAM_UST, Z_ARKA_CAM_UST];
    for (const b of BOLMELER) isaretler.push(b.z + b.w / 2, b.z - b.w / 2);
    for (const tam of isaretler) {
      let en = 1; for (let i = 1; i < zs.length - 1; i++) if (Math.abs(zs[i] - tam) < Math.abs(zs[en] - tam)) en = i;
      if (Math.abs(zs[en] - tam) < adim * 0.3) zs[en] = tam; else zs.push(tam);
    }
    zs.sort((a, b) => b - a);
    // bantlar: 0 bel fitili (siyah), 1 yan cam, 2 siyah cam çerçevesi, 3 boya (direk/ray), 4 üst (ön cam / tavan / arka cam)
    const BS = [[1, 1, 1, 1, 3], [1, 2, 1, 2, 4], [1, 6, 1, 3, 9]][L];
    const yh = BS.reduce((a, b) => a + b, 0), ks = 2 * yh + 1;
    const R = zs.length;
    const kp = new Float32Array(R * ks * 3);
    const bantSinir = [];
    for (let i = 0; i < R; i++) {
      const z = zs[i], k = kesit(z), ycl = PR.ycl(z), ag = PR.ag(z), beta = kabinBeta(z);
      const f = (t) => kabinN(k, ycl, ag, beta, t);
      const tY = (yh0) => { let lo = 0, hi = 1; if (f(1)[1] <= yh0) return 1; for (let q = 0; q < 24; q++) { const m = (lo + hi) / 2; if (f(m)[1] < yh0) lo = m; else hi = m; } return (lo + hi) / 2; };
      const tX = (xh) => { let lo = 0, hi = 1; if (f(0)[0] <= xh) return 0; for (let q = 0; q < 24; q++) { const m = (lo + hi) / 2; if (f(m)[0] > xh) lo = m; else hi = m; } return (lo + hi) / 2; };
      const xt3 = PR.xt3(z);
      const yA = f(tX(xt3 + 0.068))[1];
      const yTav = ycl - 0.078;
      const yC = k.yb + (z - Z_C) * EGIM_C;
      const yW = yumusakMin(yumusakMin(yA, yTav, 0.018), yC, 0.022);
      const y1 = k.yb + 0.022;
      const t1 = tY(y1), t2 = tY(Math.max(yW, y1)), t2c = tY(Math.max(yW + 0.012, y1));
      const t3 = Math.max(t2c, tX(xt3));
      const sinir = [0, t1, t2, t2c, t3, 1];
      bantSinir.push(sinir);
      const tler = [];
      for (let b = 0; b < 5; b++) for (let q = 0; q < BS[b]; q++) tler.push(sinir[b] + (sinir[b + 1] - sinir[b]) * (q / BS[b]));
      tler.push(1);
      for (let j = 0; j < ks; j++) {
        const sol = j <= yh, jj = sol ? j : ks - 1 - j;
        const p = f(tler[jj]);
        const o = (i * ks + j) * 3;
        kp[o] = sol ? p[0] : -p[0]; kp[o + 1] = p[1]; kp[o + 2] = z;
      }
    }
    const bantOf = (j) => { const jj = j < yh ? j : ks - 2 - j; let s = 0; for (let b = 0; b < 5; b++) { if (jj < s + BS[b]) return b; s += BS[b]; } return 4; };
    const ustIlk = BS[0] + BS[1] + BS[2] + BS[3]; // üst bandın ilk sütunu (sol)
    const kh = [];
    for (let i = 0; i < R - 1; i++) for (let j = 0; j < ks - 1; j++) kh.push([i, j]);
    let kters = false;
    {
      const nT = izgaraNormal(kp, R, ks, kh, false);
      const i = Math.floor(R / 2), j = 3;
      if (nT[(i * ks + j) * 3] < 0) kters = true;
    }
    const kn = izgaraNormal(kp, R, ks, kh, kters);
    for (let i = 0; i < R; i++) {
      const a = (i * ks + yh) * 3; kn[a] = 0; const Ln = Math.hypot(kn[a + 1], kn[a + 2]) || 1; kn[a + 1] /= Ln; kn[a + 2] /= Ln;
    }
    const CAM_ON = [0.06, 0.075, 0.085, 0.24], CAM_YAN = [0.045, 0.055, 0.06, 0.38], CAM_KOYU = [0.025, 0.03, 0.035, 0.62];
    const CAM_ARKA = [0.03, 0.035, 0.04, 0.58], FRIT = [0.012, 0.012, 0.014, 0.94];
    const camHucre = (i, j, rgba) => {
      const v = [i * ks + j, i * ks + j + 1, (i + 1) * ks + j, (i + 1) * ks + j + 1];
      const P = v.map((q) => [kp[q * 3], kp[q * 3 + 1], kp[q * 3 + 2]]), N = v.map((q) => [kn[q * 3], kn[q * 3 + 1], kn[q * 3 + 2]]);
      const tri = kters ? [[0, 3, 2], [0, 1, 3]] : [[0, 2, 3], [0, 3, 1]];
      if (sade) { // opak koyu cam (ayrıntı çizimi)
        ayr.ayar(rgba[3] > 0.5 ? '#0c0f12' : '#1a232b', M.LENS);
        for (const t of tri) ayr.ucgen(P[t[0]], P[t[1]], P[t[2]], N[t[0]], N[t[1]], N[t[2]]);
        return;
      }
      for (const t of tri) for (const q of t) camEkle(P[q], N[q], rgba);
    };
    for (const [i, j] of kh) {
      const b = bantOf(j), zm = (zs[i] + zs[i + 1]) * 0.5;
      const sinA = bantSinir[i], sinB = bantSinir[i + 1];
      const bosMu = (bb) => (sinA[bb + 1] - sinA[bb]) < 1e-5 && (sinB[bb + 1] - sinB[bb]) < 1e-5;
      if (bosMu(b)) continue;
      const jj = j < yh ? j : ks - 2 - j;
      let tur = 'boya';
      if (b === 0) tur = 'bel';
      else if (b === 2) tur = 'cerceve';
      else if (b === 1) {
        if (BOLMELER.some((q) => zm < q.z + q.w / 2 && zm > q.z - q.w / 2)) tur = 'koyu';
        else tur = zm > BOLMELER[0].z ? 'cam_yan' : 'cam_yan_arka';
      } else if (b === 4) {
        if (zm > Z_CAM_UST) tur = 'cam_on';
        else if (zm > Z_ARKA_CAM_UST) tur = 'boya';
        else tur = 'cam_arka';
      }
      if (tur === 'cam_on' || tur === 'cam_arka') {
        // siyah seramik kenar (frit): camın kenar sütunu ve uç sıraları
        const on = tur === 'cam_on';
        const kenar = (!on && jj === ustIlk) || (on ? (zs[i] > Z_CAM_ON - 0.05 || zs[i + 1] < Z_CAM_UST + 0.035) : (zs[i] > Z_ARKA_CAM_UST - 0.03 || zs[i + 1] < Z_CAM_ARKA + 0.04));
        camHucre(i, j, L === 2 && kenar ? FRIT : on ? CAM_ON : CAM_ARKA);
      } else if (tur === 'cam_yan') camHucre(i, j, CAM_YAN);
      else if (tur === 'cam_yan_arka') camHucre(i, j, CAM_KOYU);
      else if (tur === 'boya') hucreYaz(boya, kp, kn, ks, i, j, kters);
      else if (tur === 'bel') { ayr.ayar('#101113', M.SIYAH); hucreYaz(ayr, kp, kn, ks, i, j, kters, 0.0015); }
      else if (tur === 'cerceve') { ayr.ayar('#0c0d0f', M.PARLAK_SIYAH); hucreYaz(ayr, kp, kn, ks, i, j, kters, 0.0012); }
      else { ayr.ayar('#0b0c0e', M.PARLAK_SIYAH); hucreYaz(ayr, kp, kn, ks, i, j, kters, 0.001); }
      // iç döşeme (direk, ray ve tavan içeriden; camlar hariç)
      if (!tur.startsWith('cam') && !sade) { ic.ayar(b === 4 ? TAVAN_R : DIREK_R, M.KUMAS); hucreYaz(ic, kp, kn, ks, i, j, kters, -0.012, true); }
    }
    // ön cam tabanı kaporta ızgarası (koyu) + silecekler
    {
      const P = [], N = [];
      const n = [6, 10, 24][L];
      for (let q = 0; q <= n; q++) { const x = -0.74 + 1.48 * q / n; const r = ustYuzey(Z_CAM_ON + 0.035, x); P.push(r.p); N.push(r.n); }
      ayr.ayar('#0d0e10', M.DOKULU);
      ayr.serit(P, N, 0.07, 0.0025);
      if (L > 0) {
        ayr.ayar('#141517', M.SIYAH);
        for (const [x0, x1] of [[0.58, -0.04], [-0.08, -0.66]]) {
          const a = ustYuzey(Z_CAM_ON + 0.02, x0), b = ustYuzey(Z_CAM_ON + 0.035, x1);
          ayr.boru([a.p[0], a.p[1] + 0.012, a.p[2] - 0.01], [b.p[0], b.p[1] + 0.02, b.p[2] - 0.035], 0.006, 5);
        }
      }
    }
    // tavan spoyleri (gövde renginde) + üçüncü stop lambası; köpekbalığı anteni; arka silecek
    {
      // spoyler: tavan kesitini izleyen ince dudak (üstü boya, altı ve arka kenarı koyu); altında üçüncü stop
      const z0 = Z_ARKA_CAM_UST + 0.025, kz = kesit(z0), ycl0 = PR.ycl(z0), ag0 = PR.ag(z0), b0 = kabinBeta(z0);
      const f0 = (t) => kabinN(kz, ycl0, ag0, b0, t);
      const tKen = (() => { let lo = 0, hi = 1; for (let q = 0; q < 22; q++) { const mm = (lo + hi) / 2; if (f0(mm)[0] > PR.xt3(z0) + 0.03) lo = mm; else hi = mm; } return lo; })();
      const n = [3, 5, 12][L], uzun = 0.095, dus = 0.018, kal = 0.03;
      const ust = [], arka = [], alt = [];
      for (let q = -n; q <= n; q++) {
        const t = tKen + (1 - tKen) * (1 - Math.abs(q) / n), p = f0(t), x = Math.sign(q) * p[0];
        ust.push([x, p[1] + 0.004, z0]); arka.push([x * 0.985, p[1] - dus, z0 - uzun]); alt.push([x * 0.985, p[1] - dus - kal, z0 - uzun + 0.012]);
      }
      for (let q = 0; q < ust.length - 1; q++) {
        boya.dortgen(ust[q], ust[q + 1], arka[q + 1], arka[q]);
        ayr.ayar('#0b0c0d', M.PARLAK_SIYAH);
        ayr.dortgen(arka[q], arka[q + 1], alt[q + 1], alt[q]);
        ayr.dortgen(alt[q], alt[q + 1], [alt[q + 1][0], ust[q + 1][1] - 0.02, z0 - 0.01], [alt[q][0], ust[q][1] - 0.02, z0 - 0.01]);
      }
      for (const [A, B, Cc] of [[ust[0], arka[0], alt[0]], [ust[ust.length - 1], alt[alt.length - 1], arka[arka.length - 1]]]) { ayr.ayar('#0b0c0d', M.PARLAK_SIYAH); ayr.ucgen(A, B, Cc, [Math.sign(A[0]), 0, 0]); }
      const yLed = f0(1)[1] - dus - kal * 0.55;
      ayr.ayar('#ff2228', M.LED, K.STOP);
      ayr.dortgen([-0.15, yLed - 0.005, z0 - uzun + 0.003], [-0.15, yLed + 0.005, z0 - uzun - 0.001], [0.15, yLed + 0.005, z0 - uzun - 0.001], [0.15, yLed - 0.005, z0 - uzun + 0.003], [0, 0, -1]);
      if (L > 0) {
        const zA = -1.24, yA = PR.ycl(zA);
        ayr.ayar('#0d0e10', M.PARLAK_SIYAH);
        ayr.geo(new THREE.ConeGeometry(0.03, 0.16, az ? 6 : 12, 1).scale(0.7, 1, 1).rotateX(-Math.PI / 2).translate(0, yA - 0.004, zA)); // alt yarısı tavanın içinde
      }
      // arka silecek: arka cam tabanında ortada mafsal, kol cam boyunca sola yatık
      if (L > 0) {
        const t = (x) => { const k = kesit(Z_CAM_ARKA + 0.05); let lo = 0.5, hi = 1; for (let q = 0; q < 20; q++) { const mm = (lo + hi) / 2; if (kabinNokta(Z_CAM_ARKA + 0.05, mm)[0] > x) lo = mm; else hi = mm; } return lo; };
        const pz = Z_CAM_ARKA + 0.06;
        const p0 = kabinNokta(pz, 1), p1 = kabinNokta(pz + 0.02, t(0.42));
        ayr.ayar('#121315', M.SIYAH);
        ayr.yKutu(0, p0[1] + 0.014, pz - 0.012, 0.045, 0.03, 0.04, 0.01, 1);
        ayr.boru([0, p0[1] + 0.02, pz - 0.006], [p1[0], p1[1] + 0.022, pz + 0.014], 0.006, 5);
      }
    }
  }

  // ============================ 3) YAN AYRINTILAR ============================
  // Kapı birleşim çizgileri (ön kapı, B direği altı, arka kapı + kemer çevresi, eşik), kollar, yakıt kapağı, aynalar
  {
    ayr.ayar('#07080a', M.SIYAH);
    const g = 0.0042, c = [0.5, 0.7, 1][L];
    const ybAt = (z) => PR.yb(z) - 0.014;
    if (L > 0) {
      yolYan(ayr, [[0.70, ybAt(0.70)], [0.75, 0.62], [0.80, 0.27]], c, g, 0.0012); // ön kapı ön kenarı
      yolYan(ayr, [[-0.50, ybAt(-0.50)], [-0.50, 0.27]], c, g, 0.0012);           // ön / arka kapı arası
      const yay = [[-1.11, ybAt(-1.11)], [-1.11, 0.749]];
      for (let q = 1; q <= 10; q++) { const f = 0.27 + (1.671 - 0.27) * q / 10; yay.push([ARKA_AKS + 0.45 * Math.sin(f), R_TEKER + 0.45 * Math.cos(f)]); }
      yolYan(ayr, yay, c, g, 0.0012);                                              // arka kapı arka kenarı, kemer çevresi
      yolYan(ayr, [[0.80, 0.27], [-0.79, 0.27]], c, g, 0.0012);                    // kapı altları
      // ön tampon ve arka tampon yan birleşimleri
      yolYan(ayr, [[1.70, 0.725], [1.69, 0.30]], c, g, 0.0012);
      yolYan(ayr, [[-1.67, 0.585], [-1.67, 0.37]], c, g, 0.0012);
    }
    // kapı kolları: gövde renginde çekme kolu (boya) + arkasında koyu oyuk
    for (const [za, zb] of [[-0.29, -0.43], [-0.91, -1.05]]) {
      const yk = PR.yb((za + zb) / 2) - 0.085;
      ayr.ayar('#08090a', M.SIYAH);
      seritYan(ayr, (u, sag) => yanYuzey(za + (zb - za) * u, yk, sag), L === 2 ? 6 : 2, 0.036, 0.0012);
      seritYan(boya, (u, sag) => yanYuzey(za + 0.006 + (zb - za - 0.012) * u, yk + 0.003, sag), L === 2 ? 6 : 2, 0.026, 0.002, az ? 0 : 0.012);
    }
    // yakıt kapağı (sağ arka çamurluk)
    if (L === 2) {
      const zc = -1.50, yc = 0.80, rr = 0.055;
      const P = [], N = [];
      for (let q = 0; q <= 24; q++) {
        const a = (q / 24) * Math.PI * 2, ca = Math.cos(a), sa = Math.sin(a);
        const e = Math.pow(Math.abs(ca), 0.55) * Math.sign(ca), f = Math.pow(Math.abs(sa), 0.55) * Math.sign(sa);
        const sY = yanYuzey(zc + e * rr, yc + f * rr * 0.92, true); P.push(sY.p); N.push(sY.n);
      }
      ayr.serit(P, N, 0.0035, 0.0012);
    }
    // eşik altı ince koyu plastik bant (kapı altı)
    ayr.ayar('#141517', M.DOKULU);
    seritYan(ayr, (u, sag) => yanYuzey(0.82 - 1.64 * u, 0.215, sag), [3, 6, 20][L], 0.055, 0.003, az ? 0 : 0.004);
  }
  // Kaput birleşim çizgileri (çamurluk tepesi boyunca) + bagaj kapağı yan çizgileri (arka yüzde)
  if (L > 0) {
    ayr.ayar('#08090a', M.SIYAH);
    const zOnK = 1.95;
    for (const s of [1, -1]) {
      const P = [], N = [];
      const n = [0, 8, 20][L];
      for (let q = 0; q <= n; q++) {
        const z = Z_CAM_ON + 0.07 + (zOnK - Z_CAM_ON - 0.07) * (q / n);
        const r = ustYuzey(z, (kesit(z).xb - 0.03) * s); P.push(r.p); N.push(r.n);
      }
      ayr.serit(P, N, 0.004, 0.0012);
    }
    if (L === 2) for (const s of [1, -1]) { // yıkama memeleri
      const r = ustYuzey(Z_CAM_ON + 0.16, 0.26 * s);
      ayr.ayar('#101113', M.PARLAK_SIYAH);
      ayr.yKutu(r.p[0], r.p[1] + 0.004, r.p[2], 0.02, 0.01, 0.026, 0.004, 1);
    }
  }
  // Yan aynalar: siyah üçgen kök (yan camın ön alt köşesi), gövde renkli kapak, ayna camı, ön alt kenarda sinyal
  for (const s of [1, -1]) {
    const zA = 0.60, k = kesit(zA), bx = k.xb, by = k.yb;
    ayr.ayar('#0d0e10', M.PARLAK_SIYAH);
    ayr.yKutu(s * (bx - 0.005), by + 0.06, zA + 0.03, 0.03, 0.11, 0.11, 0.008, 1);
    const m = new THREE.Matrix4().compose(new THREE.Vector3(s * (bx + 0.105), by + 0.085, zA - 0.01), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, s * 0.12, 0)), new THREE.Vector3(1, 1, 1));
    ayr.ayar('#0d0e10', M.PARLAK_SIYAH);
    ayr.yKutu(s * (bx + 0.03), by + 0.07, zA - 0.005, 0.07, 0.03, 0.055, 0.01, 1);
    boya.yKutu(0, 0, 0, 0.18, 0.105, 0.09, 0.038, az ? 1 : 3, m);
    ayr.ayar('#0d0e10', M.PARLAK_SIYAH);
    ayr.yKutu(0, 0, -0.042, 0.165, 0.088, 0.012, 0.03, az ? 1 : 2, m);
    ayr.ayar('#a9b4c0', M.KROM);
    ayr.yKutu(0, 0, -0.048, 0.15, 0.074, 0.004, 0.026, az ? 1 : 2, m);
    ayr.ayar('#ff9a24', M.LED, s > 0 ? K.SOL : K.SAG);
    ayr.yKutu(s * 0.045, -0.046, 0.025, 0.08, 0.006, 0.014, 0.0028, 1, m);
  }

  // ============================ 4) ÖN YÜZ (farlar, ızgaralar, sis farları) ============================
  const yuzeyIzgara = (y, yuz, x0, x1, ya, yb_, nu, nv, ofset, sinirFn = null) => {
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
    return P;
  };
  const yuzSerit = (y, yuz, noktalar, gen, ofset, kal = 0) => {
    const P = [], N = [];
    for (const [x, yy] of noktalar) { const r = yuz.nokta(x, yy); P.push(r.p); N.push(r.n); }
    y.serit(P, N, gen, ofset, kal);
  };
  // yüz üstünde dörtgen yamayı (x0..x1 × y0..y1) şeffaf kapakla ört
  const yuzCam = (yuz, sinirFn, ya, yb_, nu, nv, ofset, rgba) => {
    if (sade) return;
    for (let iv = 0; iv < nv; iv++) for (let iu = 0; iu < nu; iu++) {
      const q = [[iu, iv], [iu + 1, iv], [iu + 1, iv + 1], [iu, iv + 1]].map(([a, b]) => {
        const yy = ya + (yb_ - ya) * b / nv, [xa, xb] = sinirFn(yy), xx = xa + (xb - xa) * a / nu, r = yuz.nokta(xx, yy);
        return { p: [r.p[0] + r.n[0] * ofset, r.p[1] + r.n[1] * ofset, r.p[2] + r.n[2] * ofset], n: r.n };
      });
      const sira = yuz === onYuz ? [0, 1, 2, 0, 2, 3] : [0, 2, 1, 0, 3, 2];
      for (const t of sira) camEkle(q[t].p, q[t].n, rgba);
    }
  };
  const aynala = (r, s) => ({ p: [s * r.p[0], r.p[1], r.p[2]], n: [s * r.n[0], r.n[1], r.n[2]] });
  // Işın merkezi (gövde içinde): φ = 0 ileri, φ = π/2 yana; ön yüzden köşeyi dolaşıp çamurluk yanına kesintisiz
  const OC = { cx: 0.22, cz: 1.50 };
  const onN = (fi, yy, s, ofs = 0) => isinNokta(onIsin, OC.cx, OC.cz, 1, fi, yy, s, ofs);
  const onYama = (s, f0, f1, alt, ust, v0, v1, nu, nv, ofs, renkY, m, kanal = K.YOK, camR = null) => isinYama(ayr, onIsin, OC.cx, OC.cz, 1, s, f0, f1, alt, ust, v0, v1, nu, nv, ofs, renkY, m, kanal, camR);
  const onSerit = (y, s, yol, gen, ofs, kal = 0) => isinSerit(y, onIsin, OC.cx, OC.cz, 1, s, yol, gen, ofs, kal);
  const yuzYol = (yuz, noktalar) => { const P = [], N = []; for (const [x, yy] of noktalar) { const r = yuz.nokta(x, yy); P.push(r.p); N.push(r.n); } return [P, N]; };
  const isinYol = (s, yol) => { const P = [], N = []; for (const [fi, yy] of yol) { const r = onN(fi, yy, s); if (r) { P.push(r.p); N.push(r.n); } } return [P, N]; };
  // Kaput–ön yüz birleşim çizgisi: farların hemen üstünde boydan boya, köşeden çamurluğa döner
  if (L > 0) {
    const yH = 0.776, n = [0, 8, 18][L];
    const orta = []; for (let q = 0; q <= n; q++) orta.push([-0.50 + 1.0 * q / n, yH]);
    const [Po, No] = yuzYol(onYuz, orta);
    ayr.ayar('#07080a', M.SIYAH);
    ayr.serit(Po, No, 0.0045, 0.0015);
    for (const s of [1, -1]) {
      const yol = []; for (let q = 0; q <= n; q++) { const fi = 0.52 + (1.12 - 0.52) * q / n; yol.push([fi, yH + Math.max(0, fi - 0.9) * 0.08]); }
      const [P, N] = isinYol(s, yol);
      ayr.serit(P, N, 0.0045, 0.0015);
    }
  }
  // Farlar: ön yüzden köşeyi dolaşıp çamurluğa uzanan gövde; içi gümüş yansıtıcı, üstte koyu kaş, büyük projektör (kısa far),
  // uzun far çanağı, iç uçta ve alt kenarda LED gündüz ışığı, dış (yan) kısımda sinyal; üstte şeffaf kapak
  const farNoktalari = [];
  {
    const F0 = 0.235, F1 = 1.22; // iç kenar (ön yüzde x ≈ 0.33) → dış uç (yanda z ≈ 1.70)
    const ust = (fi) => 0.766 - Math.max(0, fi - 0.75) * 0.05;
    const alt = (fi) => 0.642 + Math.min(1, Math.max(0, (fi - F0) / (F1 - F0))) * 0.088;
    const nu = [3, 6, 22][L], nv = [1, 2, 4][L];
    for (const s of [1, -1]) {
      onYama(s, F0, F1, alt, ust, 0, 1, nu, nv, 0.003, '#9ba2aa', [0.18, 1]);                // gümüş yansıtıcı
      onYama(s, F0, F1, alt, ust, 0.78, 1, nu, 1, 0.0045, '#121416', M.PARLAK_SIYAH);        // üst kaş
      if (L === 2) onYama(s, F0 + 0.02, 0.80, alt, ust, 0.18, 0.74, 10, 2, 0.0038, '#2b2f34', [0.2, 1]); // projektör bölmesi (koyu krom)
      const mercek = (fi, vv, r0, cevre) => {
        const yy = alt(fi) + (ust(fi) - alt(fi)) * vv, h = onN(fi, yy, s);
        if (!h) return null;
        const p = new THREE.Vector3(...h.p), n = new THREE.Vector3(...h.n);
        const mt = new THREE.Matrix4().compose(p.clone().addScaledVector(n, 0.0055), new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), n), new THREE.Vector3(1, 1, 1));
        if (L === 2) {
          ayr.ayar(cevre, cevre === '#101214' ? M.PARLAK_SIYAH : M.REFLEKTOR);
          ayr.geo(new THREE.RingGeometry(r0, r0 + 0.012, 22).translate(0, 0, 0.0008), mt);
          ayr.ayar('#c9ced4', M.REFLEKTOR);
          ayr.geo(new THREE.RingGeometry(r0 + 0.012, r0 + 0.02, 22).translate(0, 0, 0.0004), mt);
        }
        ayr.ayar('#e2eaf3', M.LENS, K.FAR);
        ayr.geo(new THREE.CircleGeometry(r0, [6, 10, 22][L]).translate(0, 0, 0.002), mt);
        return h;
      };
      const pr = mercek(0.42, 0.46, 0.030, '#101214');                                        // projektör
      mercek(0.62, 0.50, 0.021, '#c9ced4');                                                   // uzun far
      // LED gündüz ışığı: iç uçta dik, alt kenar boyunca dışa doğru
      const nL = [3, 6, 18][L], yol = [];
      for (let q = 0; q <= nL; q++) { const v = 0.74 - 0.62 * q / nL, fi = F0 + 0.03; yol.push([fi, alt(fi) + (ust(fi) - alt(fi)) * v]); }
      for (let q = 1; q <= nL; q++) { const fi = F0 + 0.03 + (F1 - 0.10 - F0 - 0.03) * q / nL; yol.push([fi, alt(fi) + (ust(fi) - alt(fi)) * 0.14]); }
      ayr.ayar('#eef4ff', M.LED, K.GUNDUZ);
      onSerit(ayr, s, yol, 0.0075, 0.0058, 0.001);
      onYama(s, 0.86, 1.10, alt, ust, 0.36, 0.70, 3, 1, 0.0048, '#ff9a24', M.LED, s > 0 ? K.SOL : K.SAG); // sinyal
      if (L === 2) onYama(s, F0, F1, alt, ust, 0, 1, 16, 3, 0.012, null, null, K.YOK, [0.86, 0.9, 0.95, 0.12]); // şeffaf kapak
      if (pr) farNoktalari.push({ x: pr.p[0], y: pr.p[1], z: pr.p[2] + 0.02 });
    }
  }
  // Üst ızgara: iki farı birleştiren parlak siyah bant (farların iç kenarına kadar) + alt kenarında ince krom çıta (amblem yok)
  {
    const gx = 0.335, gy0 = 0.692, gy1 = 0.762;
    ayr.ayar('#060708', M.PARLAK_SIYAH);
    yuzeyIzgara(ayr, onYuz, -gx, gx, gy0, gy1, [4, 8, 20][L], [1, 2, 3][L], 0.0035);
    if (L > 0) {
      ayr.ayar(KROM_R, M.KROM);
      const pts = []; const n = [0, 8, 20][L];
      for (let q = 0; q <= n; q++) pts.push([-gx + 0.01 + (2 * gx - 0.02) * q / n, gy0 + 0.006]);
      yuzSerit(ayr, onYuz, pts, 0.005, 0.006, 0.002);
    }
  }
  // Tampon kıvrımı: plaka bölgesinin üstünde boydan boya gövde renkli sırt + altında gölge çizgisi
  if (L > 0) {
    const n = [0, 8, 20][L], yR = 0.578;
    const sirt = []; for (let q = 0; q <= n; q++) sirt.push([-0.50 + 1.0 * q / n, yR]);
    const [P, N] = yuzYol(onYuz, sirt);
    boya.serit(P, N, 0.03, 0.002, L === 2 ? 0.009 : 0);
    ayr.ayar('#08090a', M.SIYAH);
    const [P2, N2] = yuzYol(onYuz, sirt.map(([x, yy]) => [x, yy - 0.018]));
    ayr.serit(P2, N2, 0.004, 0.0015);
  }
  // Alt ızgara: plakanın altında geniş yamuk; koyu zemin + petek desen + parlak siyah çerçeve; altta siyah dudak
  {
    const yA = 0.295, yB = 0.405;
    const sinir = (yy) => { const h = 0.42 + (yB - yy) * 0.55; return [-h, h]; };
    ayr.ayar('#0a0b0c', M.DOKULU);
    yuzeyIzgara(ayr, onYuz, 0, 0, yA, yB, [4, 8, 22][L], [1, 2, 4][L], 0.003, sinir);
    if (L === 2) {
      ayr.ayar('#1b1c1f', M.PARLAK_SIYAH);
      for (let r = 0; r < 3; r++) {
        const yy = yA + 0.022 + r * 0.032, [xa, xb] = sinir(yy);
        for (let x = xa + 0.03 + (r % 2) * 0.02; x < xb - 0.025; x += 0.04) {
          const P = [[x, yy - 0.011], [x + 0.016, yy], [x, yy + 0.011], [x - 0.016, yy]].map(([a_, b_]) => { const q = onYuz.nokta(a_, b_); return { p: [q.p[0] + q.n[0] * 0.007, q.p[1] + q.n[1] * 0.007, q.p[2] + q.n[2] * 0.007], n: q.n }; });
          ayr.ucgen(P[0].p, P[1].p, P[2].p, P[0].n, P[1].n, P[2].n); ayr.ucgen(P[0].p, P[2].p, P[3].p, P[0].n, P[2].n, P[3].n);
        }
      }
      const kose = [[-0.42, yB], [0.42, yB], [0.4803, yA], [-0.4803, yA], [-0.42, yB]];
      const dense = []; for (let q = 0; q < kose.length - 1; q++) for (let u = 0; u < 10; u++) dense.push([kose[q][0] + (kose[q + 1][0] - kose[q][0]) * u / 10, kose[q][1] + (kose[q + 1][1] - kose[q][1]) * u / 10]);
      dense.push(kose[0]);
      yuzSerit(ayr, onYuz, dense, 0.012, 0.006, 0.004);
    }
    ayr.ayar('#0d0e10', M.DOKULU);
    const pts = []; const n = [4, 8, 24][L];
    for (let q = 0; q <= n; q++) pts.push([-0.66 + 1.32 * q / n, 0.278]);
    yuzSerit(ayr, onYuz, pts, 0.03, 0.004, az ? 0 : 0.012);
  }
  // Yan hava girişleri (tampon alt köşeleri, köşeden yana döner): koyu yuva, iç kenarında ve üstünde gövde renkli bıçak
  // (köşe kıvrımı), içinde iki yatay çıta ve sis farı
  {
    const G0 = 0.64, G1 = 0.93;
    const gUst = (fi) => 0.505 - (fi - G0) * 0.13, gAlt = (fi) => 0.300 + (fi - G0) * 0.07;
    for (const s of [1, -1]) {
      onYama(s, G0, G1, gAlt, gUst, 0, 1, [2, 3, 12][L], [1, 1, 3][L], 0.0025, '#0a0b0c', M.DOKULU);
      if (L > 0) {
        const nB = [0, 4, 10][L], yol = [];
        for (let q = 0; q <= nB; q++) yol.push([G0, gAlt(G0) + (gUst(G0) - gAlt(G0)) * q / nB]);
        for (let q = 1; q <= nB; q++) { const fi = G0 + (0.84 - G0) * q / nB; yol.push([fi, gUst(fi)]); }
        const [P, N] = isinYol(s, yol);
        boya.serit(P, N, 0.02, 0.002, L === 2 ? 0.008 : 0);
      }
      if (L === 2) {
        ayr.ayar('#16171a', M.PARLAK_SIYAH);
        for (const v of [0.62, 0.82]) { const yol = []; for (let q = 0; q <= 8; q++) { const fi = G0 + 0.03 + (G1 - G0 - 0.06) * q / 8; yol.push([fi, gAlt(fi) + (gUst(fi) - gAlt(fi)) * v]); } onSerit(ayr, s, yol, 0.008, 0.004, 0.004); }
      }
      if (L > 0) {
        const fi = 0.84, h = onN(fi, gAlt(fi) + (gUst(fi) - gAlt(fi)) * 0.33, s);
        if (h) {
          const p = new THREE.Vector3(...h.p), n = new THREE.Vector3(...h.n);
          const mt = new THREE.Matrix4().compose(p.clone().addScaledVector(n, 0.004), new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), n), new THREE.Vector3(1, 1, 1));
          ayr.ayar('#c8cdd3', M.REFLEKTOR);
          if (L === 2) ayr.geo(new THREE.RingGeometry(0.028, 0.037, 18), mt);
          ayr.ayar('#e4e9ee', M.LENS);
          ayr.geo(new THREE.CircleGeometry(0.028, L === 2 ? 18 : 8).translate(0, 0, 0.002), mt);
        }
      }
    }
  }

  // ============================ 5) ARKA YÜZ (stoplar, bagaj kapağı, tampon) ============================
  const stopNoktalari = [];
  {
    // Stoplar: arka yüzden köşeyi dolaşıp yana sarılan gövde (ışın merkezi gövde içinde); koyu kırmızı cam (park lambasında hafif,
    // frende güçlü parlar), üst ve alt LED çubuklar + iç uçta dikey bağlantı, sinyal ve geri vites, şeffaf kapak
    const AC = { cx: 0.40, cz: -1.50 };
    const S0 = 0.30, S1 = 1.26; // iç kenar (arka yüzde x ≈ 0.52) → dış uç (yanda z ≈ -1.67)
    const sUst = (fi) => 0.958 - Math.max(0, fi - 0.85) * 0.04;
    const sAlt = (fi) => 0.782 + Math.min(1, Math.max(0, (fi - S0) / (S1 - S0))) * 0.10;
    const arN = (fi, yy, s, ofs = 0) => isinNokta(arkaIsin, AC.cx, AC.cz, -1, fi, yy, s, ofs);
    const arYama = (s, f0, f1, alt, ust, v0, v1, nu, nv, ofs, renkY, m, kanal = K.YOK, camR = null) => isinYama(ayr, arkaIsin, AC.cx, AC.cz, -1, s, f0, f1, alt, ust, v0, v1, nu, nv, ofs, renkY, m, kanal, camR);
    const arSerit = (s, yol, gen, ofs, kal = 0) => isinSerit(ayr, arkaIsin, AC.cx, AC.cz, -1, s, yol, gen, ofs, kal);
    const vY = (fi, v) => sAlt(fi) + (sUst(fi) - sAlt(fi)) * v;
    for (const s of [1, -1]) {
      const nu = [3, 6, 20][L], nv = [1, 2, 5][L], nC = [2, 3, 12][L];
      arYama(s, S0, S1, sAlt, sUst, 0, 1, nu, nv, 0.003, '#3c070a', M.LENS, K.STOP);
      if (L === 2) arYama(s, S0 + 0.05, S1 - 0.12, sAlt, sUst, 0.30, 0.62, 12, 1, 0.0042, '#86101a', M.LENS, K.STOP);
      const hat = (f0, f1, v) => { const r = []; for (let q = 0; q <= nC; q++) { const fi = f0 + (f1 - f0) * q / nC; r.push([fi, vY(fi, v)]); } return r; };
      ayr.ayar('#ff2a2e', M.LED, K.STOP);
      arSerit(s, [...hat(S0 + 0.04, S1 - 0.08, 0.84)], 0.010, 0.0056, 0.001);
      arSerit(s, [...hat(S0 + 0.04, S1 - 0.14, 0.17)], 0.010, 0.0056, 0.001);
      arSerit(s, [[S0 + 0.04, vY(S0 + 0.04, 0.17)], [S0 + 0.04, vY(S0 + 0.04, 0.5)], [S0 + 0.04, vY(S0 + 0.04, 0.84)]], 0.010, 0.0056, 0.001);
      arYama(s, 0.70, 0.98, sAlt, sUst, 0.36, 0.62, 3, 1, 0.005, '#ff9a24', M.LED, s > 0 ? K.SOL : K.SAG); // sinyal
      arYama(s, 0.40, 0.56, sAlt, sUst, 0.36, 0.62, 2, 1, 0.005, '#f2f2ee', M.LED, K.GERI);                    // geri vites
      if (L === 2) arYama(s, S0, S1, sAlt, sUst, 0, 1, 14, 3, 0.012, null, null, K.YOK, [1.0, 0.88, 0.88, 0.10]); // şeffaf kapak
      const h = arN(0.62, 0.885, s);
      stopNoktalari.push(h ? { x: h.p[0], y: h.p[1], z: h.p[2] - 0.02 } : { x: s * 0.70, y: 0.885, z: -1.90 });
    }
    // stopun iç kenarı (bagaj kapağı çizgisi bunu izler)
    const icKenarX = (yy) => { const h = arN(S0, Math.min(sUst(S0), Math.max(sAlt(S0), yy)), 1); return h ? h.p[0] : 0.52; };
    const ya = sAlt(S0);
    // bagaj kapağı birleşim çizgileri (stopların iç kenarı boyunca aşağı, tampon üstünde yatay) + kol + plaka lambası
    if (L > 0) {
      ayr.ayar('#07080a', M.SIYAH);
      for (const s of [1, -1]) {
        const pts = []; for (let q = 0; q <= 6; q++) { const yy = 0.975 - (0.975 - 0.60) * q / 6; pts.push([s * (yy > ya ? icKenarX(yy) - 0.016 : 0.478), yy]); }
        yuzSerit(ayr, arkaYuz, pts, 0.004, 0.0015);
      }
      const pts = []; for (let q = 0; q <= 10; q++) pts.push([-0.478 + 0.956 * q / 10, 0.60]);
      yuzSerit(ayr, arkaYuz, pts, 0.004, 0.0015);
      ayr.ayar('#101113', M.DOKULU);
      yuzSerit(ayr, arkaYuz, [[-0.10, 0.758], [0, 0.758], [0.10, 0.758]], 0.022, 0.003, az ? 0 : 0.006);
    }
    // arka tampon: üst birleşim çizgisi, siyah difüzör bandı, reflektörler, sis lambası, tek egzoz
    if (L > 0) {
      ayr.ayar('#07080a', M.SIYAH);
      const pts = []; for (let q = 0; q <= 16; q++) pts.push([-0.80 + 1.60 * q / 16, 0.585]);
      yuzSerit(ayr, arkaYuz, pts, 0.004, 0.0015);
    }
    ayr.ayar('#121315', M.DOKULU);
    yuzeyIzgara(ayr, arkaYuz, -0.74, 0.74, 0.355, 0.445, [4, 8, 22][L], 1, 0.003);
    for (const s of [1, -1]) {
      ayr.ayar('#6a0a0e', M.LENS);
      yuzSerit(ayr, arkaYuz, [[s * 0.62, 0.505], [s * 0.68, 0.505], [s * 0.74, 0.505]], 0.022, 0.004, az ? 0 : 0.003);
    }
    if (L === 2) {
      ayr.ayar('#5a0a0d', M.LENS);
      yuzSerit(ayr, arkaYuz, [[0.24, 0.40], [0.30, 0.40]], 0.03, 0.006);
    }
    if (L > 0) { // egzoz: sağda tampon altında, hafif görünen ucu
      const x = -0.48, yy = 0.335, zz = arkaYuz.z(0.48, 0.36) + 0.09;
      const prof = [[0.026, 0.0], [0.029, 0.004], [0.029, 0.12], [0.024, 0.12], [0.023, 0.006]].map(([r, d]) => new THREE.Vector2(r, d));
      ayr.ayar('#5c6066', M.ALU_MAT);
      ayr.geo(new THREE.LatheGeometry(az ? [prof[0], prof[2], prof[3]] : prof, az ? 8 : 16).rotateX(Math.PI / 2).translate(x, yy, zz - 0.10));
      ayr.ayar('#050505', M.SIYAH);
      ayr.geo(new THREE.CircleGeometry(0.023, az ? 8 : 16).rotateY(Math.PI).translate(x, yy, zz - 0.07));
    }
  }

  // ============================ 6) PLAKALAR ============================
  const plakaYerleri = [];
  {
    const yOn = 0.475, yAr = 0.672;
    const zOn = Math.max(onYuz.z(0, yOn), onYuz.z(0.25, yOn + 0.055), onYuz.z(0.25, yOn - 0.055)) + 0.010;
    plakaYerleri.push({ x: 0, y: yOn, z: zOn, arka: false });
    const zAr = Math.min(arkaYuz.z(0, yAr), arkaYuz.z(0.25, yAr + 0.055), arkaYuz.z(0.25, yAr - 0.055)) - 0.010;
    plakaYerleri.push({ x: 0, y: yAr, z: zAr, arka: true });
    ayr.ayar('#0b0c0d', M.SIYAH);
    for (const pl of plakaYerleri) {
      const dz = pl.arka ? -1 : 1;
      ayr.kutu(-0.265, 0.265, pl.y - 0.062, pl.y + 0.062, Math.min(pl.z - dz * 0.05, pl.z - dz * 0.002), Math.max(pl.z - dz * 0.05, pl.z - dz * 0.002));
    }
    ayr.ayar('#fff6e0', M.LED, K.PLAKA);
    ayr.kutu(-0.09, 0.09, yAr + 0.064, yAr + 0.070, zAr - 0.002, zAr + 0.02);
    if (sade) { // sade: plaka yazısız beyaz levha (ek çizim yok)
      ayr.ayar('#eeece4', M.PLASTIK);
      for (const pl of plakaYerleri) { const dz = pl.arka ? -1 : 1; ayr.kutu(-0.25, 0.25, pl.y - 0.055, pl.y + 0.055, Math.min(pl.z, pl.z + dz * 0.004), Math.max(pl.z, pl.z + dz * 0.004)); }
    }
  }
  const plakaGeo = sade ? null : (() => {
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
  const yTaban = 0.30;
  const korunan = new Set();
  const icAg = new Ag(), lamAg = new Ag();
  const icSon = aracIciKur(grup, korunan, icAg, lamAg, ayrM, lamba.mat, {
    tur: 'hatchback', goz: GOZ, en: 1.40, yTaban, yCamAlt: 0.97, yTavan: 1.385, zOnCamAlt: 0.58, zOnCamUst: -0.14, zArka: -1.42,
    zTavanArka: -1.26, arkaKoltukZ: null, direksiyonR: 0.185, direksiyonIleri: 0.60, direksiyonAsagi: 0.32, kadranAsagi: 0.26,
    kolonEgim: 0.40, maxKmh: 220, maxRpm: 7000, ceketRenk: '#34414f', koltuklarDisarda: true, tavansiz: true,
  }, sec);
  const sz = ez + 0.60, gz = sz + 0.16, gy = ey - 0.26, zTorpArka = gz + 0.032, yTorpUst = gy + 0.082, zSirt = ez - 0.16;
  // iç mekân paleti (arac-ic.js renkleri → kompakt aracın koyu gri yumuşak plastik, kumaş ve gümüş ayrıntıları)
  const ESLE = [
    ['#23262c', [TORP, M.YUMUSAK]], ['#32363f', [TORP_ALT, M.PLASTIK]], ['#1d2026', ['#1c1d20', M.PLASTIK]],
    ['#2f333c', ['#36383c', M.PLASTIK]], ['#181a1f', [HALI_R, M.HALI]], ['#20232a', ['#232427', M.PLASTIK]], ['#282c34', ['#2b2d31', M.PLASTIK]],
    ['#3a3f4a', ['#5d6166', M.PLASTIK]], ['#6c727c', [GUMUS, M.ALU_MAT]], ['#22252c', ['#2e3034', M.PLASTIK]], ['#0e1015', ['#08090a', M.SIYAH]],
    ['#14161b', ['#0b0c0d', M.PARLAK_SIYAH]], ['#a9a295', ['#b5b1a8', M.KUMAS]], ['#1b1d22', ['#18191c', M.PLASTIK]],
    ['#111317', ['#0a0b0c', M.SIYAH]], ['#121418', ['#0a0b0c', M.SIYAH]], ['#2f343d', ['#3a3d42', M.ALU_MAT]], ['#191b20', ['#18191c', M.PLASTIK]],
    ['#101318', ['#0a0b0d', M.SIYAH]], ['#6d7480', ['#a8adb3', M.ALU]], ['#bfb9ac', [TAVAN_R, M.KUMAS]], ['#24272e', ['#2e3034', M.PLASTIK]],
    ['#7a8a98', ['#9fb0bf', M.KROM]], ['#363a42', ['#4a4c50', M.PLASTIK]],
  ];
  if (!sade) { // sade sürümde camlar opak: iç görünmez
    ic.agAktar(icAg, { esle: ESLE });
    ayr.agAktar(lamAg, { lamba: true, malzeme: M.LENS });
  }

  if (!sade) {
    // --- Kumaş ön koltuklar: oturak + yanaklar, sırtlık (yanak destekli), ayrı başlık ve iki krom çubuk ---
    const koltuk = (cx) => {
      const sg = az ? 1 : 3, zS = zSirt - 0.04, yT = yTaban + 0.06;
      ic.ayar(KUMAS_R, M.KUMAS);
      ic.yKutu(cx, yT + 0.09, zS + 0.25, 0.48, 0.13, 0.50, 0.045, sg);
      for (const s of [-1, 1]) ic.yKutu(cx + s * 0.205, yT + 0.14, zS + 0.25, 0.075, 0.09, 0.48, 0.032, sg);
      const egim = new THREE.Matrix4().makeRotationX(-0.22);
      const kok = new THREE.Matrix4().makeTranslation(cx, yT + 0.14, zS + 0.02);
      const m = (dx, dy, dz) => kok.clone().multiply(egim).multiply(new THREE.Matrix4().makeTranslation(dx, dy, dz));
      const sh = 0.58;
      ic.yKutu(0, sh / 2, -0.03, 0.46, sh, 0.11, 0.045, sg, m(0, 0, 0));
      for (const s of [-1, 1]) ic.yKutu(0, 0, 0, 0.07, sh - 0.14, 0.15, 0.03, sg, m(s * 0.205, sh / 2 - 0.05, 0.0));
      // başlık + çubuklar
      ic.yKutu(0, 0, 0, 0.26, 0.17, 0.10, 0.04, sg, m(0, sh + 0.13, -0.03));
      if (!az) {
        ic.ayar(GUMUS, M.ALU);
        for (const s of [-1, 1]) ic.geo(new THREE.CylinderGeometry(0.006, 0.006, 0.08, 6), m(s * 0.07, sh + 0.02, -0.03));
        // orta panel deseni (koyu kumaş) + dikiş çizgileri
        ic.ayar(KUMAS_DESEN, M.KUMAS);
        ic.geo(new THREE.BoxGeometry(0.26, sh - 0.16, 0.006), m(0, sh / 2 - 0.02, 0.026));
        ic.kutu(cx - 0.125, cx + 0.125, yT + 0.157, yT + 0.161, zS + 0.05, zS + 0.46);
        ic.ayar(DIKIS, M.KUMAS);
        for (const s of [-1, 1]) ic.geo(new THREE.BoxGeometry(0.003, sh - 0.14, 0.003), m(s * 0.132, sh / 2 - 0.02, 0.03));
      }
    };
    for (const cx of [ex, -ex]) koltuk(cx);
    // --- Torpido üstü: yuvarlatılmış yumuşak kaplama (kutu torpidonun keskin kenarlarını örter; gösterge kaşı üstte kalır) ---
    ic.ayar(TORP, M.YUMUSAK);
    ic.yKutu(0, yTorpUst - 0.028, zTorpArka + 0.10, 1.30, 0.058, 0.21, 0.026, az ? 1 : 3);
    // --- Arka sıra (60/40): oturak, sırtlık, üç başlık; arka tekerlek havuzları arasında ---
    {
      const zR = -1.12, yR = yTaban + 0.06, sg = az ? 1 : 2;
      ic.ayar(KUMAS_R, M.KUMAS);
      ic.yKutu(0.22, yR + 0.12, zR + 0.04, 0.72, 0.16, 0.50, 0.045, sg);
      ic.yKutu(-0.36, yR + 0.12, zR + 0.04, 0.42, 0.16, 0.50, 0.045, sg);
      const egim = new THREE.Matrix4().makeRotationX(-0.26);
      const m = (dx, dy, dz) => new THREE.Matrix4().makeTranslation(dx, yR + 0.20, zR - 0.22).multiply(egim).multiply(new THREE.Matrix4().makeTranslation(0, dy, dz));
      ic.yKutu(0, 0, 0, 0.72, 0.56, 0.11, 0.04, sg, m(0.22, 0.27, 0));
      ic.yKutu(0, 0, 0, 0.42, 0.56, 0.11, 0.04, sg, m(-0.36, 0.27, 0));
      for (const x of [0.38, 0.0, -0.38]) {
        const mm = new THREE.Matrix4().makeTranslation(x, 0, 0).multiply(m(0, 0.64, -0.01));
        ic.yKutu(0, 0, 0, 0.24, 0.12, 0.09, 0.035, sg, mm);
      }
      if (!az) {
        ic.ayar(KUMAS_DESEN, M.KUMAS);
        ic.geo(new THREE.BoxGeometry(0.62, 0.36, 0.006), m(0.22, 0.27, 0.057));
        ic.geo(new THREE.BoxGeometry(0.34, 0.36, 0.006), m(-0.36, 0.27, 0.057));
      }
    }
    // --- Bagaj: taban, yan döşeme, bagaj rafı (bel hizasında; arka camdan görünür) ---
    {
      ic.ayar(HALI_R, M.HALI);
      ic.kutu(-0.66, 0.66, 0.40, 0.42, Z_CAM_ARKA - 0.02, -1.38);
      ic.ayar('#2b2d30', M.PLASTIK);
      const zr0 = -1.40, zr1 = Z_CAM_ARKA - 0.03, yr = 1.0;
      const k0 = kesit(zr0), k1 = kesit(zr1);
      ic.dortgen([k0.xb - 0.05, yr, zr0], [-(k0.xb - 0.05), yr, zr0], [-(k1.xb - 0.05), yr + 0.01, zr1], [k1.xb - 0.05, yr + 0.01, zr1], [0, 1, 0]);
      ic.dortgen([k0.xb - 0.05, yr - 0.008, zr0], [k1.xb - 0.05, yr - 0.002, zr1], [-(k1.xb - 0.05), yr - 0.002, zr1], [-(k0.xb - 0.05), yr - 0.008, zr0], [0, -1, 0]);
    }
    // --- Dokunmatik ekran (torpido ortasında yüzer), çevresi parlak siyah; harita arayüzü (her zaman yanık ekran kanalı) ---
    {
      const xs0 = 0.13, xs1 = -0.13, ys0 = yTorpUst - 0.012, ys1 = yTorpUst + 0.10, zE0 = zTorpArka + 0.055;
      ic.ayar('#0b0c0d', M.PARLAK_SIYAH);
      ic.yKutu(0, (ys0 + ys1) / 2, zE0 + 0.012, xs0 - xs1 + 0.02, ys1 - ys0 + 0.016, 0.022, 0.006, 1);
      const zE = zE0 - 0.0005;
      const kare = (x0, x1, y0, y1, renkE) => { ayr.ayar(renkE, M.EKRAN, K.EKRAN); ayr.dortgen([x0, y0, zE], [x1, y0, zE], [x1, y1, zE], [x0, y1, zE], [0, 0, -1]); };
      kare(xs0, xs1, ys0 + 0.004, ys1 - 0.004, '#0c1a2a');
      if (!az) {
        const kz = zE - 0.0006;
        const yol = (x0, y0, x1, y1, gg, renkE) => {
          ayr.ayar(renkE, M.EKRAN, K.EKRAN);
          const dx = x1 - x0, dy = y1 - y0, Ld = Math.hypot(dx, dy) || 1, nx = -dy / Ld * gg / 2, ny = dx / Ld * gg / 2;
          ayr.dortgen([x0 - nx, y0 - ny, kz], [x1 - nx, y1 - ny, kz], [x1 + nx, y1 + ny, kz], [x0 + nx, y0 + ny, kz], [0, 0, -1]);
        };
        const X = (u) => xs0 + (xs1 - xs0) * u, Y = (v) => ys0 + 0.006 + (ys1 - ys0 - 0.012) * v;
        yol(X(0.05), Y(0.25), X(0.7), Y(0.4), 0.004, '#3a5878');
        yol(X(0.25), Y(0.0), X(0.35), Y(1.0), 0.004, '#3a5878');
        yol(X(0.5), Y(0.05), X(0.62), Y(0.95), 0.003, '#2c4560');
        yol(X(0.3), Y(0.3), X(0.55), Y(0.62), 0.006, '#46a8ff');
        kare(X(0.0), X(1.0), Y(0.88), Y(1.0), '#14283e');
        for (let q = 0; q < 3; q++) kare(X(0.74), X(0.97), Y(0.08 + q * 0.26), Y(0.28 + q * 0.26), q === 0 ? '#3c8ac8' : '#25476a');
      }
    }
    // --- Kapı döşemeleri + kabin iç duvarları (pencere altından tabana; ön ve arka kapılar, arka tekerlek havuzu) ---
    {
      const n = [3, 6, 14][L];
      const z0 = Z_CAM_ON - 0.04, z1 = -1.40;
      const hv = KEMER[1], hvOn = hv.zw + hv.r + 0.07, hvArka = Math.max(z1, hv.zw - hv.r - 0.07), hvY = R_TEKER + hv.r + 0.03;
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
          const icinde = (za + zb) / 2 < hvOn && (za + zb) / 2 > hvArka;
          const altA = icinde ? hvY : yTaban, altB = altA;
          ic.ayar(TORP, M.YUMUSAK);
          const u1 = [s * ka.xb, ka.yb - 0.002, za], u2 = [s * kb.xb, kb.yb - 0.002, zb];
          if (s > 0) ic.dortgen(u1, u2, [xbb, yb0, zb], [xa, ya0, za], [0, 1, 0]); else ic.dortgen(u1, [xa, ya0, za], [xbb, yb0, zb], u2, [0, 1, 0]);
          quad([xa, ya0, za], [xbb, yb0, zb], [xbb, yb0 - 0.10, zb], [xa, ya0 - 0.10, za], TORP, M.YUMUSAK);
          quad([xa, ya0 - 0.10, za], [xbb, yb0 - 0.10, zb], [xbb, yb0 - 0.26, zb], [xa, ya0 - 0.26, za], '#4a4d52', M.KUMAS);
          const yk0 = Math.max(altA, ya0 - 0.30), yk1 = Math.max(altB, yb0 - 0.30);
          quad([xa, ya0 - 0.26, za], [xbb, yb0 - 0.26, zb], [xbb, Math.max(yk1, yb0 - 0.30), zb], [xa, Math.max(yk0, ya0 - 0.30), za], '#36383c', M.PLASTIK);
          quad([xa, yk0, za], [xbb, yk1, zb], [xbb, altB, zb], [xa, altA, za], PLASTIK_R, M.PLASTIK);
          if (altA > yTaban + 0.01) {
            const xi = s * 0.585;
            ic.ayar(PLASTIK_R, M.PLASTIK);
            if (s > 0) ic.dortgen([xi, altA, za], [xi, altB, zb], [xbb, altB, zb], [xa, altA, za], [0, 1, 0]); else ic.dortgen([xi, altA, za], [xa, altA, za], [xbb, altB, zb], [xi, altB, zb], [0, 1, 0]);
            quad([xi, altA, za], [xi, altB, zb], [xi, yTaban, zb], [xi, yTaban, za], PLASTIK_R, M.PLASTIK);
            for (const [zz, xw, yon] of [[za, xa, 1], [zb, xbb, -1]]) {
              if (Math.abs(zz - hvOn) > 1e-6 && Math.abs(zz - hvArka) > 1e-6) continue;
              const P = [[xi, yTaban, zz], [xw, yTaban, zz], [xw, hvY, zz], [xi, hvY, zz]], nz = [0, 0, -yon];
              ic.ayar(PLASTIK_R, M.PLASTIK);
              if ((s > 0) === (yon > 0)) ic.dortgen(P[0], P[3], P[2], P[1], nz); else ic.dortgen(P[0], P[1], P[2], P[3], nz);
            }
          }
        }
      }
      // ön cam altı kaporta tavası (torpido önü ile cam tabanı arası)
      ic.ayar('#121212', M.SIYAH);
      ic.dortgen([-0.74, 0.935, zTorpArka + 0.19], [0.74, 0.935, zTorpArka + 0.19], [0.74, 0.935, Z_CAM_ON + 0.03], [-0.74, 0.935, Z_CAM_ON + 0.03], [0, 1, 0]);
    }
  }

  // ============================ 8) TEKERLEKLER ============================
  const yerler = [[IZ_ON, ON_AKS], [-IZ_ON, ON_AKS], [IZ_ARKA, ARKA_AKS], [-IZ_ARKA, ARKA_AKS]];
  const onlar = [], tekerler = [];
  let tekerOfsetAyarla = () => {};
  let tekerM = null;
  if (sade) {
    // sade: dört teker ayrıntı çiziminde (dönmez; trafik araçları uzaktan görülür)
    const ty = tekerYigini(L);
    yerler.forEach(([x, z], i) => {
      const m = new THREE.Matrix4().makeTranslation(x, R_TEKER, z);
      if (i % 2) m.multiply(new THREE.Matrix4().makeRotationY(Math.PI));
      ayr.ekle(ty, m);
    });
  } else {
    const uTek = { value: [new THREE.Vector4(0, 0, 1, 1), new THREE.Vector4(0, 0, 1, -1), new THREE.Vector4(0, 0, 1, 1), new THREE.Vector4(0, 0, 1, -1)] };
    tekerM = tekerMalzemesi(uTek);
    const tekerIM = new THREE.InstancedMesh(tekerYigini(L).geometri({ sabit: true }), tekerM, 4);
    tekerIM.name = 'hatch_tekerler';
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
    tekerOfsetAyarla = (dy) => {
      yerler.forEach(([x, z], i) => tekerIM.setMatrixAt(i, _m.makeTranslation(x, R_TEKER + (dy[i] || 0), z)));
      tekerIM.instanceMatrix.needsUpdate = true;
    };
  }

  // ============================ 9) ÇİZİMLER ============================
  const boyaMesh = new THREE.Mesh(boya.geometri(), boyaM);
  boyaMesh.name = 'hatch_boya'; boyaMesh.castShadow = true; boyaMesh.receiveShadow = true;
  const birlesik = new Yigin();
  birlesik.ekle(ayr); birlesik.ekle(ic);
  const ayrMesh = new THREE.Mesh(birlesik.geometri(), ayrM);
  ayrMesh.name = 'hatch_ayrinti'; ayrMesh.castShadow = !mobil; ayrMesh.receiveShadow = true;
  grup.add(boyaMesh, ayrMesh);
  let plakaMesh = null;
  const ortamListe = [[boyaM, 1.0], [ayrM, 1.0]];
  if (!sade) {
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
    camMesh.name = 'hatch_cam'; camMesh.renderOrder = 2; camMesh.castShadow = false; camMesh.receiveShadow = false;
    plakaMesh = new THREE.Mesh(plakaGeo, plakaMalz(plakaYazi));
    plakaMesh.name = 'hatch_plaka'; plakaMesh.castShadow = false;
    grup.add(camMesh, plakaMesh);
    ortamListe.push([camM, 2.2], [tekerM, 1.0]);
  }
  ortamBagla(boyaMesh, ortamListe);

  const farlar = (gece) => lamba.guncelle({ far: gece ? 1 : 0, ic: !!gece });
  lamba.guncelle({});

  return {
    grup,
    tekerler,
    onlar,
    // teker teması (teker-temas.js): dört teker tek InstancedMesh olduğu için yükseklikleri örnek matrislerinden
    tekerNoktalari: sade ? undefined : yerler.map(([x, z]) => [x, z]),
    tekerYaricap: R_TEKER,
    tekerOfsetAyarla: sade ? undefined : tekerOfsetAyarla,
    direksiyon: icSon.direksiyon,
    ibreler: icSon.ibreler,
    kabinGoz: icSon.kabinGoz,
    icGorunum: icSon.icGorunum,
    kollariGuncelle: icSon.kollariGuncelle,
    farNoktalari,
    stopNoktalari,
    surusAyar: { ...(bilgi?.surusAyar ?? HATCH_SURUS), tekerYaricap: R_TEKER, aks: ON_AKS - ARKA_AKS },
    renkAyarla(css) { if (css) boyaM.color.copy(C(css)); },
    plakaAyarla(yazi) {
      if (!plakaMesh) return;
      const temiz = String(yazi ?? plakaYazi).toUpperCase().trim().slice(0, 12) || plakaYazi;
      plakaMesh.material = plakaMalz(temiz);
    },
    lambalar(durum) { lamba.guncelle(durum); },
    farlar,
  };
}
