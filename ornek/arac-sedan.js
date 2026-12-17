// Eski tip sedan ve taksi (sec.taksi): 80'ler–90'lar üç kutulu aile sedanı. Markasız, özgün tasarım: logo, amblem ya da
// tanınır bir model ayrıntısı yok. Uzun düz kaput, dik ön yüz (yatay krom çıtalı ızgara, iki yanında dikdörtgen far ve köşede
// turuncu sinyal), dik ön cam, düz tavan ve yağmur olukları, kalın C direği, ayrı bagaj kutusu; arkada yatay nervürlü stoplar
// ve aralarında koyu nervürlü panel; krom tamponlar (ortada kauçuk şerit), kapı boyu kauçuk koruma çıtası, çekmeli kapı kolları,
// kare ayna, ön çamurlukta anten, kapaklı çelik jantlar ve yüksek yanaklı lastikler.
// Gövde: Lüks GT (arac-luks.js) yöntemi: kontrol noktalı kesitlerden pürüzsüz loft (alt süperelips + yan ve kaput Bezier
// eğrileri), burun ve kuyruk köşeli süperelips kapaklarla (dik, düz yüz) kapanır; jant kemerleri gövdeden oyulur (kara astar ve
// iç duvar); cam evi aynı yüzeyden bantlara ayrılır (bel kromu, cam, krom çerçeve, boya direk, kauçuk conta / yağmur oluğu, ön cam,
// tavan, arka cam); alt gövde koyu. Tampon ve şeritler profil süpürme ile.
// Malzemeler: boya MeshPhysicalMaterial (düz boya, ince vernik), ayrıntı tek malzeme (köşe başına pürüzlülük/metallik + 7 lamba
// kanalı), cam köşe saydamlıklı, tekerlekler tek InstancedMesh (dönme ve direksiyon gölgelendiricide). Ortam yansıması sahnenin
// ortamından (garajda stüdyo PMREM); yataya ve aşağıya dönen yansımalarda sokak/yer örtüsü.
// İç: arac-ic.js aracIciKur (sürücü, direksiyon, 9-3 eller, ön kollar, kadranlar, düz vites ve el freni) + velür koltuklar
// (ön iki koltuk, arka sıra), vinil kapı döşemeleri, tavan döşemesi, arka raf ve hoparlörler.
// Taksi: sarı, tavanda ışıklı "TAKSİ" kutusu (lamba kanalı PLAKA: serbestken ve gece yanar, taksi.js), yanlarda damalı şerit,
// ön kapılarda sade "TAKSİ" yazısı (firma adı yok).
// Sade sürüm (sec.ic === false: trafik, park, galeri): 2 çizim (boya + ayrıntı; camlar koyu ve opak, tekerler sabit); geometri
// tür ve cihaz başına bir kez kurulup araçlar arasında paylaşılır (açılış süresi).
// Çizim: boya, ayrıntı (dış + lamba + iç), cam, tekerlek (4 örnek), plaka + direksiyon, eller, 2 ön kol, kafa = 10 (kabinde kafa yerine
// ibreler). Üçgen: bilgisayarda ~34 bin, telefonda ~10,3 bin (taksi +0,3 bin); sade ~2,7 bin.
// Sözleşme: sedanOlustur(sec, bilgi) → araclar-modeller.js arayüzü ({ grup, tekerler, onlar, renkAyarla, plakaAyarla, lambalar,
//   farlar, farNoktalari, stopNoktalari, kabinGoz, direksiyon, ibreler, icGorunum, kollariGuncelle, surusAyar,
//   tekerNoktalari, tekerYaricap, tekerOfsetAyarla }).
// Yerel eksenler: +Z ileri, +X sol (sürücü), +Y yukarı; lastiklerin altı tam y = 0.
import * as THREE from './lib/three.module.js';
import { Ag, C, LAMBA, lambaMalzemesiKur, aracIciKur } from './arac-ic.js';

export const SEDAN_SURUS = { maxHiz: 29.5, ivme: 8.6, fren: 16.0, donus: 1.0, agirlik: 1080, yerdenYukseklik: 0.19, tekerYaricap: 0.305, aks: 2.58 };

// ---------------------------------------------------------------------------------------------
// Ölçüler (m): boy 4,34, en 1,68, yükseklik 1,41, aks aralığı 2,58
// ---------------------------------------------------------------------------------------------
const R_TEKER = 0.305;
const ON_AKS = 1.30, ARKA_AKS = -1.28;
const IZ_ON = 0.705, IZ_ARKA = 0.695;
const KEMER = [{ zw: ON_AKS, r: 0.39 }, { zw: ARKA_AKS, r: 0.39 }];
const X_IC = 0.56;                                                      // jant havuzu iç duvarı
const Z_ON_KAP = 2.11, RC_ON = 0.075, M_ON = 6, YM_ON = 0.56;           // burun kapağı → uç z = 2.185
const Z_ARKA_KAP = -2.07, RC_ARKA = 0.075, M_ARKA = 6, YM_ARKA = 0.60;  // kuyruk kapağı → uç z = -2.145
const Z_CAM_ON = 0.90, Z_CAM_ARKA = -1.42;                              // ön cam tabanı, arka cam tabanı
const Z_CAM_UST = 0.36, Z_ARKA_CAM_UST = -0.80;                         // ön cam üstü, arka cam üstü
const Z_BOLME = -0.20, B_GEN = 0.045;                                   // B direği (ön/arka kapı camı arası)
const Z_YELKEN = 0.53;                                                  // ön kapı camının önündeki koyu ayna yelkeni
const Z_C = -1.02, C_EGIM = 1.45;                                       // arka kapı camının C direği çizgisi
const GOZ = [0.36, 1.12, -0.16];
const CONTA = 0.016;

const M = {
  KROM: [0.08, 1], ALU: [0.22, 1], SATEN: [0.34, 1], ALU_MAT: [0.4, 0.85], CELIK: [0.32, 0.85], JANT_KAPAK: [0.18, 0.9], JANT_KOYU: [0.5, 0.6],
  PARLAK_SIYAH: [0.14, 0.05], SIYAH: [0.62, 0], KAUCUK: [0.8, 0], LASTIK: [0.9, 0], LENS: [0.07, 0.25], LED: [0.3, 0],
  YANSITICI: [0.16, 0.9], PLASTIK: [0.64, 0], TORPIDO: [0.86, 0], VINIL: [0.48, 0], KUMAS: [0.94, 0], HALI: [0.97, 0], CAM_KOYU: [0.05, 0.25],
  BOYA_SADE: [0.3, 0.02], IC_VARSAYILAN: [0.7, 0],
};
const K = { YOK: -1, FAR: LAMBA.FAR, STOP: LAMBA.STOP, GERI: LAMBA.GERI, SOL: LAMBA.SOL_SINYAL, SAG: LAMBA.SAG_SINYAL, PLAKA: LAMBA.PLAKA, IC: LAMBA.IC };
const KROM_R = '#dfe1e4', KAUCUK_R = '#131415', LASTIK_R = '#17181a', ALT_R = '#121313';

// İç mekân paletleri (arac-ic.js renkleri → klasik kahve / taksi koyu gri)
const IC_PALET = {
  sedan: { koltuk: '#6b5443', koltukDesen: '#7e6652', koltukKenar: '#4a3a2f', kapi: '#6a604f', kapiKoyu: '#4a4238', kapiKumas: '#6b5443', tavan: '#b9af98', hali: '#2e2621', torpUst: '#2c2723', torpAlt: '#4d463d', konsol: '#2a2521', ceket: '#3d4654' },
  taksi: { koltuk: '#2e3034', koltukDesen: '#3c3f45', koltukKenar: '#232427', kapi: '#45474b', kapiKoyu: '#2f3134', kapiKumas: '#34363a', tavan: '#b2ada2', hali: '#222325', torpUst: '#1f2022', torpAlt: '#36383c', konsol: '#222325', ceket: '#2a3548' },
};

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
const norm3 = (v) => { const L = Math.hypot(v[0], v[1], v[2]) || 1; return [v[0] / L, v[1] / L, v[2] / L]; };

// Gövde profilleri (z → değer; z artan sırada). Kutu gibi düz yanlar, keskin omuz, hafif kama bel çizgisi
const PR = {
  w: egri([[-2.07, 0.806], [-1.92, 0.828], [-1.70, 0.836], [-1.0, 0.838], [0.6, 0.838], [1.70, 0.836], [1.94, 0.827], [2.11, 0.806]]),
  yc: egri([[-2.07, 0.58], [-1.3, 0.57], [0.0, 0.56], [1.3, 0.55], [2.11, 0.55]]),
  ybot: egri([[-2.07, 0.27], [-1.86, 0.225], [-1.60, 0.195], [1.60, 0.195], [1.86, 0.22], [2.11, 0.255]]),
  ins: egri([[-2.07, 0.055], [-1.60, 0.045], [-1.0, 0.04], [0.9, 0.04], [1.60, 0.045], [2.11, 0.055]]),
  yb: egri([[-2.07, 0.915], [-1.60, 0.935], [-1.42, 0.937], [-0.6, 0.925], [0.3, 0.912], [0.9, 0.895], [1.6, 0.875], [2.11, 0.855]]),
  al: egri([[-2.07, 0.22], [-1.90, 0.13], [1.90, 0.12], [2.11, 0.22]]),
  yt: egri([[-2.07, 0.952], [-1.80, 0.963], [-1.45, 0.967], [-0.5, 0.95], [0.9, 0.935], [1.6, 0.913], [2.11, 0.886]]),
  // kabin: tavan yüksekliği (orta), yan cam eğimi, tavan kenarı yarı genişliği
  ycl: egri([[-1.42, 0.955], [-1.20, 1.105], [-1.00, 1.243], [-0.86, 1.33], [-0.78, 1.368], [-0.66, 1.39], [-0.40, 1.402], [-0.10, 1.405], [0.16, 1.398], [0.30, 1.382], [0.38, 1.36], [0.46, 1.297], [0.60, 1.183], [0.75, 1.062], [0.90, 0.935]]),
  ag: egri([[-1.42, 0.40], [-1.10, 0.26], [-0.60, 0.22], [0.40, 0.22], [0.90, 0.30]]),
  xt3: egri([[-1.42, 0.56], [-1.10, 0.585], [-0.80, 0.60], [0.30, 0.605], [0.42, 0.63], [0.60, 0.665], [0.90, 0.71]]),
};

function kesit(z) {
  const w = PR.w(z), ins = PR.ins(z);
  return { z, w, yc: PR.yc(z), ybot: PR.ybot(z), xb: w - ins, yb: PR.yb(z), al: PR.al(z), yt: PR.yt(z), nl: 5.0 };
}
// Alt süperelips: a = 0 alt orta → a = 1 en geniş nokta (dik teğet)
function altN(k, a) {
  const th = (1 - a) * Math.PI * 0.5, p = 2 / k.nl;
  return [k.w * kuvvet(Math.sin(a * Math.PI * 0.5), p), k.yc - (k.yc - k.ybot) * kuvvet(Math.sin(th), p)];
}
// Yan: a = 0 en geniş nokta (dik) → a = 1 bel (omuz) çizgisi
function yanN(k, a) {
  const h = k.yb - k.yc, sa = Math.sin(k.al), ca = Math.cos(k.al), L = Math.hypot(k.w - k.xb, h) * 0.42;
  return bez([k.w, k.yc], [k.w, k.yc + h * 0.45], [k.xb + sa * L, k.yb - ca * L], [k.xb, k.yb], a);
}
// Üst (kaput / bagaj): a = 0 bel çizgisi → a = 1 orta. Kısa omuz yarıçapı (keskin çamurluk kenarı), düz kaput
function ustN(k, a) {
  const sa = Math.sin(k.al), ca = Math.cos(k.al);
  const L = Math.min(0.045, Math.max(0.014, (k.yt - k.yb) * 0.9));
  return bez([k.xb, k.yb], [k.xb - sa * L, k.yb + ca * L], [k.xb * 0.55, k.yt], [0, k.yt], a);
}
// Kabin (cam evi): t = 0 bel → t = 1 tavan ortası; uçlarda kaput/bagaj eğrisine karışır (β). Köşeli tavan kenarı
function kabinBeta(z) { return Math.min(yumusak(Z_CAM_ON, Z_CAM_ON - 0.10, z), yumusak(Z_CAM_ARKA, Z_CAM_ARKA + 0.12, z)); }
function kabinN(k, ycl, ag, beta, t) {
  const u = ustN(k, t);
  if (beta <= 0) return u;
  const h = Math.max(0.001, ycl - k.yb), sa = Math.sin(ag), ca = Math.cos(ag);
  const c = bez([k.xb, k.yb], [k.xb - sa * 0.94 * h, k.yb + ca * 0.94 * h], [k.xb * 0.74, ycl], [0, ycl], t);
  return [u[0] + (c[0] - u[0]) * beta, u[1] + (c[1] - u[1]) * beta];
}
// Yan yüzeyde (x > 0) verilen z ve y için x
function yanNokta(z, y) {
  const k = kesit(z);
  let f, lo = 0, hi = 1;
  if (y <= k.yc) f = (a) => altN(k, a); else f = (a) => yanN(k, a);
  for (let i = 0; i < 22; i++) { const m = (lo + hi) * 0.5; if (f(m)[1] < y) lo = m; else hi = m; }
  return f((lo + hi) * 0.5)[0];
}
// Kaput/bagaj üstünde verilen z ve x için y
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
  // icMi: iç mekân (gölgelendiricide ortam yansıması ve ortam ışığı kısılır: kabin içi gökyüzüyle yıkanmış görünmez)
  constructor(icMi = false) { this.P = []; this.N = []; this.C = []; this.K = []; this.R = []; this.S = []; this.c = new THREE.Color(); this.m = M.IC_VARSAYILAN; this.k = K.YOK; this.s = 0; this.ince = true; this.icMi = icMi; }
  ayar(renk, m = this.m, k = K.YOK) { this.c.copy(C(renk)); this.m = m ?? [0, 0]; this.k = k; return this; }
  kose(p, n) {
    this.P.push(p[0], p[1], p[2]); this.N.push(n[0], n[1], n[2]); this.C.push(this.c.r, this.c.g, this.c.b);
    this.K.push(this.k + 1); this.R.push(this.m[0] + (this.icMi ? 2 : 0), this.m[1]); this.S.push(this.s);
  }
  ucgen(a, b, c, na, nb, nc) { this.kose(a, na); this.kose(b, nb ?? na); this.kose(c, nc ?? na); }
  // sarımı köşe normallerine göre kendisi düzelten üçgen
  ucgenYonlu(a, b, c, na, nb = na, nc = na) {
    const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
    const gx = uy * vz - uz * vy, gy = uz * vx - ux * vz, gz = ux * vy - uy * vx;
    if (gx * (na[0] + nb[0] + nc[0]) + gy * (na[1] + nb[1] + nc[1]) + gz * (na[2] + nb[2] + nc[2]) < 0) this.ucgen(a, c, b, na, nc, nb);
    else this.ucgen(a, b, c, na, nb, nc);
  }
  // n verilirse sarım n'ye göre düzeltilir; verilmezse köşe sırasından
  dortgen(a, b, c, d, n = null) {
    if (n) { this.ucgenYonlu(a, b, c, n); this.ucgenYonlu(a, c, d, n); return; }
    const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
    const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx, L = Math.hypot(nx, ny, nz) || 1;
    n = [nx / L, ny / L, nz / L];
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
  // normalleri ref(p) yönüne çevir, sarımı normale uydur (döndürme yüzeyleri için)
  geoYonlu(g, ref, mat = null) {
    const gg = g.index ? g.toNonIndexed() : g;
    if (mat) gg.applyMatrix4(mat);
    if (!gg.attributes.normal) gg.computeVertexNormals();
    const p = gg.attributes.position, n = gg.attributes.normal;
    for (let t = 0; t < p.count; t += 3) {
      const V = [0, 1, 2].map((q) => [p.getX(t + q), p.getY(t + q), p.getZ(t + q)]);
      const Nn = [0, 1, 2].map((q) => {
        const v = [n.getX(t + q), n.getY(t + q), n.getZ(t + q)], r = ref(V[q]);
        return v[0] * r[0] + v[1] * r[1] + v[2] * r[2] < 0 ? [-v[0], -v[1], -v[2]] : v;
      });
      this.ucgenYonlu(V[0], V[1], V[2], Nn[0], Nn[1], Nn[2]);
    }
    if (gg !== g) gg.dispose();
    g.dispose();
    return this;
  }
  kutu(x0, x1, y0, y1, z0, z1) {
    const w = Math.abs(x1 - x0), h = Math.abs(y1 - y0), d = Math.abs(z1 - z0);
    if (w < 1e-4 || h < 1e-4 || d < 1e-4) return this;
    return this.geo(new THREE.BoxGeometry(w, h, d).translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2));
  }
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
    for (let i = 0; i < n - 1; i++) {
      const na = normaller[i], nb = normaller[i + 1];
      this.ucgenYonlu(sol[i], sag[i], sag[i + 1], na, na, nb);
      this.ucgenYonlu(sol[i], sag[i + 1], sol[i + 1], na, nb, nb);
      if (kal > 0) {
        for (const [A, B] of [[solA, sol], [sagA, sag]]) {
          // yan yüz: şeridin dışına bakan normal
          const a = noktalar[i], b = noktalar[i + 1], mx = (A[i][0] + A[i + 1][0]) / 2 - (a[0] + b[0]) / 2, my = (A[i][1] + A[i + 1][1]) / 2 - (a[1] + b[1]) / 2, mz = (A[i][2] + A[i + 1][2]) / 2 - (a[2] + b[2]) / 2;
          const nn = norm3([mx, my, mz]);
          this.ucgenYonlu(A[i], B[i], B[i + 1], nn); this.ucgenYonlu(A[i], B[i + 1], A[i + 1], nn);
        }
      }
    }
    return this;
  }
  // Profil süpürme: yol [{p, n (dış), u (yukarı)}], profil [[a, b, na, nb]] kapalı döngü; uçlar kapaklı
  supur(yol, profil, kapak = true) {
    const H = yol.map(({ p, n, u }) => profil.map(([a, b, na, nb]) => ({
      p: [p[0] + n[0] * a + u[0] * b, p[1] + n[1] * a + u[1] * b, p[2] + n[2] * a + u[2] * b],
      n: norm3([n[0] * na + u[0] * nb, n[1] * na + u[1] * nb, n[2] * na + u[2] * nb]),
    })));
    for (let i = 0; i < H.length - 1; i++) for (let j = 0; j < profil.length - 1; j++) {
      const A = H[i][j], B = H[i][j + 1], Cc = H[i + 1][j + 1], D = H[i + 1][j];
      this.ucgenYonlu(A.p, B.p, Cc.p, A.n, B.n, Cc.n); this.ucgenYonlu(A.p, Cc.p, D.p, A.n, Cc.n, D.n);
    }
    if (kapak) for (const [i, i2] of [[0, 1], [H.length - 1, H.length - 2]]) {
      const halka = H[i], ort = [0, 0, 0];
      for (const q of halka) { ort[0] += q.p[0]; ort[1] += q.p[1]; ort[2] += q.p[2]; }
      ort[0] /= halka.length; ort[1] /= halka.length; ort[2] /= halka.length;
      const t = norm3([yol[i].p[0] - yol[i2].p[0], yol[i].p[1] - yol[i2].p[1], yol[i].p[2] - yol[i2].p[2]]);
      for (let j = 0; j < halka.length - 1; j++) this.ucgenYonlu(ort, halka[j].p, halka[j + 1].p, t);
    }
    return this;
  }
  // Başka bir köşe biriktiricinin (ya da renkli geometrinin) içeriğini dönüşümle ekle
  ekleYigin(y, mat = null) {
    const v = new THREE.Vector3(), nv = new THREE.Vector3(), nm = mat ? new THREE.Matrix3().getNormalMatrix(mat) : null;
    for (let i = 0, n = y.P.length / 3; i < n; i++) {
      v.set(y.P[i * 3], y.P[i * 3 + 1], y.P[i * 3 + 2]); nv.set(y.N[i * 3], y.N[i * 3 + 1], y.N[i * 3 + 2]);
      if (mat) { v.applyMatrix4(mat); nv.applyMatrix3(nm).normalize(); }
      this.P.push(v.x, v.y, v.z); this.N.push(nv.x, nv.y, nv.z); this.C.push(y.C[i * 3], y.C[i * 3 + 1], y.C[i * 3 + 2]);
      this.K.push(y.K[i]); this.R.push(y.R[i * 2], y.R[i * 2 + 1]); this.S.push(y.S[i]);
    }
    return this;
  }
  // arac-ic.js Ag içeriğini aktar (renk eşleme, lamba kanalı ve malzeme)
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
      const mm = e?.m ?? varsM; this.R.push(mm[0] + (this.icMi ? 2 : 0), mm[1]); this.S.push(0);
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
// Yer ve sokak örtüsü: yansıma vektörü yataya ve aşağıya döndükçe ortam ışığı azalır (yanlar gökyüzünü krom gibi yansıtmaz)
const YER_ORTU = 'float yerOrtu( vec3 v ) { return mix( 0.12, 1.0, smoothstep( -0.2, 0.5, v.y ) ); }\n';
function yerYansimasi(sh) {
  const parca = THREE.ShaderChunk.envmap_physical_pars_fragment
    .replace('return envMapColor.rgb * envMapIntensity;', 'return envMapColor.rgb * envMapIntensity * yerOrtu( reflectVec );')
    .replace('return PI * envMapColor.rgb * envMapIntensity;', 'return PI * envMapColor.rgb * envMapIntensity * yerOrtu( worldNormal );');
  sh.fragmentShader = sh.fragmentShader.replace('#include <envmap_physical_pars_fragment>', YER_ORTU + parca);
}
// Köşe başına pürüzlülük/metallik (pbr) ve 7 kanallı lamba ışıması (kanal) — ayrıntı, lamba, iç mekân aynı çizimde
function ayrintiMalzemesi(uL) {
  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6, metalness: 0.0 });
  mat.userData.outlineParameters = { visible: false };
  mat.onBeforeCompile = (sh) => {
    yerYansimasi(sh);
    sh.uniforms.uL = uL;
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nattribute float kanal;\nattribute vec2 pbr;\nvarying float vKanal;\nvarying vec2 vPbr;\nvarying float vIc;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvKanal = kanal;\nvIc = pbr.x > 1.5 ? 1.0 : 0.0;\nvPbr = vec2(pbr.x - 2.0 * vIc, pbr.y);');
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform float uL[7];\nvarying float vKanal;\nvarying vec2 vPbr;\nvarying float vIc;')
      .replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\nif (vPbr.x > 0.001) { roughnessFactor = vPbr.x; metalnessFactor = vPbr.y; }')
      .replace('#include <aomap_fragment>', 'reflectedLight.indirectSpecular *= mix(1.0, 0.22, vIc);\nreflectedLight.indirectDiffuse *= mix(1.0, 0.55, vIc);\n#include <aomap_fragment>')
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
      {
        int li = int(floor(vKanal + 0.5)) - 1;
        float guc = 0.0;
        if (li >= 0) guc = li == 0 ? uL[0] : li == 1 ? uL[1] : li == 2 ? uL[2] : li == 3 ? uL[3] : li == 4 ? uL[4] : li == 5 ? uL[5] : uL[6];
        totalEmissiveRadiance += diffuseColor.rgb * guc;
      }`);
  };
  mat.customProgramCacheKey = () => 'agrida-sedan-ayrinti-v2';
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
  mat.customProgramCacheKey = () => 'agrida-sedan-teker-v1';
  return mat;
}
// Sahnede ortam yoksa (garaj önizlemesi): yumuşak stüdyo (degrade kubbe + ışık panelleri) → PMREM (çizici başına bir kez)
const YEDEK_ORTAM = new WeakMap();
function yedekOrtamIste(renderer) {
  if (YEDEK_ORTAM.has(renderer)) return YEDEK_ORTAM.get(renderer);
  YEDEK_ORTAM.set(renderer, null);
  setTimeout(() => {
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
// Izgara yüzey yardımcıları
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
// Ön / arka yüz: (x, y) → gövde yüzeyinde en önde / en arkada nokta ve yumuşak normal (ışın-üçgen kesişimi, xy kovaları)
function yuzHaritasi(pos, nor, tris, onMu, zEsik, zVars) {
  const NX = 44, NY = 28, X0 = -1.1, X1 = 1.1, Y0 = 0.05, Y1 = 1.2;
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
  const z = (x, y) => { const r = vur(x, y); return r ? r.z : zVars; };
  const nokta = (x, y) => {
    const r = vur(x, y);
    if (!r) return { p: [x, y, zVars], n: [0, 0, onMu ? 1 : -1] };
    const [a, b, c, l1, l2, l3] = r.h;
    const n = norm3([0, 1, 2].map((k) => l1 * nor[a * 3 + k] + l2 * nor[b * 3 + k] + l3 * nor[c * 3 + k]));
    return { p: [x, y, r.z], n };
  };
  // bu yükseklikte yüzün en geniş yarı genişliği
  // bu yükseklikte yüzün (öne/arkaya bakan kısmının: z sınırı aşılmadan) en geniş yarı genişliği
  const genislik = (y, zSinir = onMu ? zVars - 0.025 : zVars + 0.025) => {
    let lo = 0, hi = 1.1;
    for (let q = 0; q < 18; q++) { const m = (lo + hi) / 2, r = vur(m, y); if (r && (onMu ? r.z >= zSinir : r.z <= zSinir)) lo = m; else hi = m; }
    return lo;
  };
  return { z, nokta, vurur: (x, y) => !!vur(x, y), genislik };
}

// ---------------------------------------------------------------------------------------------
// Tekerlek: 13" kapaklı çelik jant, yüksek yanaklı lastik (merkez orijinde, eksen X, jant yüzü +X)
// ---------------------------------------------------------------------------------------------
function tekerGeometrisi(lod) {
  const y = new Yigin();
  const L3 = (a, b, c) => (lod === 0 ? a : lod === 1 ? b : c);
  const seg = L3(28, 10, 8);
  const W = 0.083;
  const torna = (prof, renk, m, ref, segS = seg) => {
    y.ayar(renk, m);
    const g = new THREE.LatheGeometry(prof.map(([r, x]) => new THREE.Vector2(r, -x)), segS);
    g.rotateZ(Math.PI / 2);
    y.geoYonlu(g, ref);
  };
  const cekirdek = (p) => { const L = Math.hypot(p[1], p[2]) || 1, rc = 0.236; return [p[0], p[1] - (p[1] / L) * rc, p[2] - (p[2] / L) * rc]; };
  const disaX = () => [1, 0, 0];
  // lastik: yuvarlak omuzlu yüksek yanak + diş yüzeyi
  const lp = L3(
    [[0.168, -0.86], [0.215, -1.0], [0.265, -1.0], [0.296, -0.82], [0.305, -0.42], [0.305, 0.42], [0.296, 0.82], [0.265, 1.0], [0.215, 1.0], [0.168, 0.86]],
    [[0.168, -0.86], [0.255, -1.0], [0.300, -0.74], [0.305, -0.3], [0.305, 0.3], [0.300, 0.74], [0.255, 1.0], [0.168, 0.86]],
    [[0.168, -0.86], [0.25, -1.0], [0.305, -0.5], [0.305, 0.5], [0.25, 1.0], [0.168, 0.86]]);
  torna(lp.map(([r, x]) => [r, x * W]), LASTIK_R, M.LASTIK, cekirdek);
  if (lod === 0) { // diş olukları (iki koyu halka) + yanakta ince halka
    for (const xo of [-0.03, 0.03]) {
      y.ayar('#0b0b0c', M.LASTIK);
      y.geoYonlu(new THREE.CylinderGeometry(0.3058, 0.3058, 0.007, seg, 1, true).rotateZ(Math.PI / 2).translate(xo, 0, 0), (p) => [0, p[1], p[2]]);
    }
    y.ayar('#202123', M.LASTIK);
    y.geoYonlu(new THREE.RingGeometry(0.248, 0.252, seg).rotateY(Math.PI / 2).translate(W * 1.025, 0, 0), disaX);
  }
  // çelik jant dudağı (gri) + jant içi (koyu) + kapak arkası koyu disk + iç kapama
  torna(lod === 2 ? [[0.168, W * 0.86], [0.152, W * 0.6]] : [[0.169, W * 0.80], [0.168, W * 0.88], [0.162, W * 0.84], [0.156, W * 0.62]], '#8e9297', M.CELIK, (p) => [1, p[1] * 0.4, p[2] * 0.4]);
  if (lod < 2) {
    torna([[0.158, -W * 0.8], [0.158, W * 0.62]], '#2a2c2f', M.JANT_KOYU, (p) => [0, -p[1], -p[2]], L3(20, 10, 8));
    y.ayar('#1b1c1e', M.SIYAH);
    y.geoYonlu(new THREE.CircleGeometry(0.157, L3(20, 10, 8)).rotateY(Math.PI / 2).translate(0.036, 0, 0), disaX);
    y.geoYonlu(new THREE.CircleGeometry(0.168, L3(20, 10, 8)).rotateY(-Math.PI / 2).translate(-0.066, 0, 0), () => [-1, 0, 0]);
  }
  // jant kapağı: kubbeli parlak çelik, havalandırma yuvaları, düz orta göbek (logo yok)
  torna(L3(
    [[0.153, 0.038], [0.152, 0.047], [0.143, 0.055], [0.122, 0.0605], [0.08, 0.0645], [0.0, 0.0665]],
    [[0.152, 0.040], [0.120, 0.060], [0.05, 0.066], [0.0, 0.067]],
    [[0.152, 0.042], [0.10, 0.062], [0.0, 0.067]]), '#c6cace', M.JANT_KAPAK, disaX);
  const yuva = L3(8, 6, 0);
  y.ayar('#26282b', M.JANT_KOYU);
  for (let i = 0; i < yuva; i++) {
    const a = (i / yuva) * Math.PI * 2 + 0.2;
    const m = new THREE.Matrix4().makeRotationX(a).premultiply(new THREE.Matrix4().makeTranslation(0.0612, 0, 0));
    y.geoYonlu(new THREE.BoxGeometry(0.004, 0.030, 0.013).translate(0, 0.104, 0), () => [1, 0, 0], m);
  }
  if (lod === 0) {
    y.ayar('#9da2a8', M.JANT_KAPAK);
    y.geoYonlu(new THREE.CylinderGeometry(0.042, 0.044, 0.006, 16).rotateZ(Math.PI / 2).translate(0.0685, 0, 0), (p) => [p[0] > 0.069 ? 1 : 0, p[1], p[2]]);
    y.ayar(KROM_R, M.KROM);
    y.geoYonlu(new THREE.TorusGeometry(0.1515, 0.0028, 3, seg).rotateY(Math.PI / 2).translate(0.043, 0, 0), (p) => [1, p[1], p[2]]);
  }
  return y;
}

// ---------------------------------------------------------------------------------------------
// Basit çizgi yazı (TAKSİ): harfler birim kutuda (genişlik 0,62, yükseklik 1) çizgi parçaları
// ---------------------------------------------------------------------------------------------
const HARF = {
  T: [[[0, 1], [0.62, 1]], [[0.31, 1], [0.31, 0]]],
  A: [[[0, 0], [0.31, 1], [0.62, 0]], [[0.12, 0.38], [0.5, 0.38]]],
  K: [[[0.04, 0], [0.04, 1]], [[0.6, 1], [0.04, 0.42]], [[0.22, 0.6], [0.62, 0]]],
  S: [[[0.6, 0.86], [0.46, 0.99], [0.16, 0.99], [0.02, 0.82], [0.1, 0.6], [0.52, 0.42], [0.62, 0.2], [0.48, 0.01], [0.14, 0.01], [0.0, 0.14]]],
  'İ': [[[0.31, 0], [0.31, 0.76]], [[0.31, 0.88], [0.31, 1.0]]],
};
// harf çizgilerini (u, v) düzleminde parça listesi olarak ver: yazi, harf yüksekliği h, aralık
function yaziParcalari(yazi, h, aralik) {
  const out = [];
  let u0 = 0;
  for (const ch of yazi) {
    for (const cizgi of HARF[ch] ?? []) out.push(cizgi.map(([u, v]) => [u0 + u * h, v * h]));
    u0 += aralik;
  }
  return { parcalar: out, uzunluk: u0 - aralik + 0.62 * h };
}

// ---------------------------------------------------------------------------------------------
// Dış gövde (tam ve sade sürüm ortak): boya, ayrıntı (+ sade sürümde opak cam), cam listesi, plaka, far ve stop noktaları
// ---------------------------------------------------------------------------------------------
function disGovdeKur({ lod, taksi }) {
  const az = lod >= 1, sade = lod === 2;
  const L3 = (a, b, c) => (lod === 0 ? a : lod === 1 ? b : c);
  const boya = new Yigin(), ayr = new Yigin(), ic = new Yigin(true), cam = [];
  ayr.ince = ic.ince = !az;
  boya.ayar('#ffffff', [0, 0]);
  const camEkle = (p, n, rgba) => cam.push({ p, n, c: rgba });
  const olcum = {}; let olcSon = 0;
  const isaret = (ad) => { const t = (boya.P.length + ayr.P.length + ic.P.length) / 9 + cam.length / 3; olcum[ad] = Math.round(t - olcSon); olcSon = t; };

  // ============================ 1) GÖVDE LOFT ============================
  const Nt = L3(9, 4, 3), Ns = L3(8, 4, 3), Nl = L3(11, 3, 3);
  const yari = Nt + Ns + Nl, sutun = 2 * yari + 1;
  const satirlar = [];
  const capSay = L3(9, 3, 3);
  for (let i = 0; i < capSay; i++) {
    const f = (1 - i / capSay) * Math.PI * 0.5;
    satirlar.push({ kap: 'on', k: kuvvet(Math.cos(f), 2 / M_ON), z: Z_ON_KAP + RC_ON * kuvvet(Math.sin(f), 2 / M_ON) });
  }
  {
    const zs = [];
    let z = Z_ON_KAP;
    const adim = (zz) => {
      const yak = Math.min(Math.abs(zz - ON_AKS), Math.abs(zz - ARKA_AKS));
      return (yak < 0.48 ? 0.05 : 0.09) * L3(1, 2.4, 3.2);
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
  const itildi = new Int8Array(satir * sutun);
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
            if (dy >= 0) { const L = Math.hypot(dz, dy) || 1e-6; z = km.zw + dz / L * km.r; y = R_TEKER + dy / L * km.r; itildi[i * sutun + j] = 2; }
            else { const sg = dz >= 0 ? 1 : -1; z = km.zw + sg * Math.sqrt(km.r * km.r - dy * dy); itildi[i * sutun + j] = sg; }
          }
        }
      }
      const o = (i * sutun + j) * 3;
      pos[o] = x; pos[o + 1] = y; pos[o + 2] = z;
    }
  }
  const hucreler = [], govdeTris = [];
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
        if (en > 0.09) continue;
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
    const ny = (nor[a + 1] + nor[b + 1]) * 0.5, nz = (nor[a + 2] + nor[b + 2]) * 0.5, L = Math.hypot(ny, nz) || 1;
    nor[a] = nor[b] = 0; nor[a + 1] = nor[b + 1] = ny / L; nor[a + 2] = nor[b + 2] = nz / L;
  }
  for (const [i, nz] of [[0, 1], [satir - 1, -1]]) for (let j = 0; j < sutun; j++) { const o = (i * sutun + j) * 3; nor[o] = 0; nor[o + 1] = 0; nor[o + 2] = nz; }
  for (const [i, j] of hucreler) {
    const v00 = i * sutun + j, v01 = v00 + 1, v10 = v00 + sutun, v11 = v10 + 1;
    // alt gövde (aşağı bakan): koyu şasi altı; gerisi boya
    const ny = (nor[v00 * 3 + 1] + nor[v01 * 3 + 1] + nor[v10 * 3 + 1] + nor[v11 * 3 + 1]) / 4;
    if (ny < -0.55) { ayr.ayar(ALT_R, M.SIYAH); hucreYaz(ayr, pos, nor, sutun, i, j, ters); }
    else hucreYaz(boya, pos, nor, sutun, i, j, ters);
    govdeTris.push(v00, v10, v11, v00, v11, v01);
  }
  isaret('loft');
  const onYuz = yuzHaritasi(pos, nor, govdeTris, true, Z_ON_KAP - 0.45, Z_ON_KAP);
  const arkaYuz = yuzHaritasi(pos, nor, govdeTris, false, Z_ARKA_KAP + 0.40, Z_ARKA_KAP);

  // Yüzey örnekleyiciler
  const yanYuzey = (z, y, sag = false) => {
    const e = 0.01;
    const x0 = yanNokta(z, y), xz = yanNokta(z + e, y), xy = yanNokta(z, y + e);
    const t1 = [xz - x0, 0, e], t2 = [xy - x0, e, 0];
    let n = [t1[1] * t2[2] - t1[2] * t2[1], t1[2] * t2[0] - t1[0] * t2[2], t1[0] * t2[1] - t1[1] * t2[0]];
    if (n[0] < 0) n = n.map((q) => -q);
    n = norm3(n);
    return sag ? { p: [-x0, y, z], n: [-n[0], n[1], n[2]] } : { p: [x0, y, z], n };
  };
  const ustYuzey = (z, x) => {
    const e = 0.01, y0 = ustNokta(z, Math.abs(x)), yz = ustNokta(z + e, Math.abs(x)), yx = ustNokta(z, Math.abs(x) + e);
    const sx = Math.sign(x) || 1;
    return { p: [x, y0, z], n: norm3([-(yx - y0) / e * sx, 1, -(yz - y0) / e]) };
  };
  // yan yüzeyde (z, y) çoklu çizgisi boyunca şerit (iki yanda)
  const yanCizgi = (y, pts, gen, ofset, kal = 0, yanlar = [false, true]) => {
    for (const sag of yanlar) {
      const P = [], N = [];
      for (const [z, yy] of pts) { const r = yanYuzey(z, yy, sag); P.push(r.p); N.push(r.n); }
      y.serit(P, N, gen, ofset, kal);
    }
  };
  const doğru = (z0, y0, z1, y1, n) => { const out = []; for (let q = 0; q <= n; q++) out.push([z0 + (z1 - z0) * q / n, y0 + (y1 - y0) * q / n]); return out; };
  const ustCizgi = (y, pts, gen, ofset, kal = 0) => { const P = [], N = []; for (const [z, x] of pts) { const r = ustYuzey(z, x); P.push(r.p); N.push(r.n); } y.serit(P, N, gen, ofset, kal); };

  // Jant kemeri astarı (koyu, tekerleğe bakan yarım boru) + jant havuzu iç duvarı
  for (const km of KEMER) {
    const n = L3(24, 10, 7);
    for (const s of [1, -1]) {
      const P = [];
      for (let i = 0; i <= n; i++) {
        const a = -1.35 + (i / n) * 2.7;
        const z = km.zw + Math.sin(a) * (km.r - 0.004), y = R_TEKER + Math.cos(a) * (km.r - 0.004);
        if (y < PR.ybot(z) - 0.01) { P.push(null); continue; }
        const xd = Math.max(X_IC + 0.02, yanNokta(z, Math.max(y, PR.ybot(z) + 0.005)) + 0.006);
        P.push({ z, y, xd, nz: -Math.sin(a), ny: -Math.cos(a) });
      }
      ayr.ayar('#0e0f10', M.SIYAH);
      for (let i = 0; i < n; i++) {
        const a = P[i], b = P[i + 1];
        if (!a || !b) continue;
        const n0 = [0, a.ny, a.nz], n1 = [0, b.ny, b.nz];
        ayr.ucgenYonlu([s * X_IC, a.y, a.z], [s * a.xd, a.y, a.z], [s * b.xd, b.y, b.z], n0, n0, n1);
        ayr.ucgenYonlu([s * X_IC, a.y, a.z], [s * b.xd, b.y, b.z], [s * X_IC, b.y, b.z], n0, n1, n1);
      }
      const O = [s * X_IC, 0.2, km.zw];
      ayr.ayar('#0a0b0c', M.SIYAH);
      for (let i = 0; i < n; i++) {
        const a0 = -1.35 + (i / n) * 2.7, a1 = -1.35 + ((i + 1) / n) * 2.7;
        ayr.ucgenYonlu(O, [s * X_IC, R_TEKER + Math.cos(a0) * km.r, km.zw + Math.sin(a0) * km.r], [s * X_IC, R_TEKER + Math.cos(a1) * km.r, km.zw + Math.sin(a1) * km.r], [s, 0, 0]);
      }
    }
  }
  // Ön ve arka bölme (motor bölmesi ve bagaj boşluğu kabinden / camdan görünmesin)
  {
    ayr.ayar('#08090a', M.SIYAH);
    const zf = Z_CAM_ON + 0.02, kf = kesit(zf), xf = kf.xb - 0.02, yf = kf.yb - 0.01;
    ayr.dortgen([-xf, 0.2, zf], [xf, 0.2, zf], [xf, yf, zf], [-xf, yf, zf], [0, 0, 1]);
    ayr.dortgen([-xf, 0.2, zf], [-xf, yf, zf], [xf, yf, zf], [xf, 0.2, zf], [0, 0, -1]);
    const zr = Z_CAM_ARKA - 0.02, kr = kesit(zr), xr = kr.xb - 0.02, yr = kr.yb - 0.01;
    ayr.dortgen([-xr, 0.22, zr], [-xr, yr, zr], [xr, yr, zr], [xr, 0.22, zr], [0, 0, -1]);
  }

  isaret('kemer');
  // ============================ 2) KABİN (CAM EVİ) ============================
  {
    const zs = [];
    const adim = L3(0.045, 0.17, 0.2);
    for (let z = Z_CAM_ON; z > Z_CAM_ARKA + 1e-6; z -= adim) zs.push(z);
    zs.push(Z_CAM_ARKA);
    for (const tam of [Z_CAM_UST, Z_CAM_UST - CONTA, Z_ARKA_CAM_UST, Z_ARKA_CAM_UST + CONTA, Z_BOLME + B_GEN, Z_BOLME - B_GEN, Z_YELKEN]) {
      let en = 1; for (let i = 1; i < zs.length - 1; i++) if (Math.abs(zs[i] - tam) < Math.abs(zs[en] - tam)) en = i;
      if (Math.abs(zs[en] - tam) < Math.min(adim * 0.5, 0.012)) zs[en] = tam; else zs.push(tam);
    }
    zs.sort((a, b) => b - a);
    // bantlar: 0 bel kromu, 1 yan cam, 2 krom çerçeve, 3 boya (direk/ray), 4 conta ya da yağmur oluğu, 5 üst (ön cam / tavan / arka cam)
    const BS = L3([1, 5, 1, 2, 1, 8], [1, 2, 1, 1, 1, 4], [1, 1, 1, 1, 1, 3]);
    const NB = BS.length;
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
      const yA = f(tX(xt3 + 0.062))[1];
      const yTav = ycl - 0.12;
      const yC = k.yb + (z - Z_C) * C_EGIM;
      const yW = yumusakMin(yumusakMin(yA, yTav, 0.016), yC, 0.02);
      const y1 = k.yb + 0.022;
      const t1 = tY(y1), t2 = tY(Math.max(yW, y1)), t2c = tY(Math.max(yW + 0.012, y1));
      const t3 = Math.max(t2c, tX(xt3));
      const t4 = Math.max(t3, tX(xt3 - 0.017));
      const sinir = [0, t1, t2, t2c, t3, t4, 1];
      bantSinir.push(sinir);
      const tler = [];
      for (let b = 0; b < NB; b++) for (let q = 0; q < BS[b]; q++) tler.push(sinir[b] + (sinir[b + 1] - sinir[b]) * (q / BS[b]));
      tler.push(1);
      for (let j = 0; j < ks; j++) {
        const sol = j <= yh, jj = sol ? j : ks - 1 - j;
        const p = f(tler[jj]);
        const o = (i * ks + j) * 3;
        kp[o] = sol ? p[0] : -p[0]; kp[o + 1] = p[1]; kp[o + 2] = z;
      }
    }
    const bantOf = (j) => { const jj = j < yh ? j : ks - 2 - j; let s = 0; for (let b = 0; b < NB; b++) { if (jj < s + BS[b]) return b; s += BS[b]; } return NB - 1; };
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
      const a = (i * ks + yh) * 3; kn[a] = 0; const L = Math.hypot(kn[a + 1], kn[a + 2]) || 1; kn[a + 1] /= L; kn[a + 2] /= L;
    }
    const CAM_ON = [0.07, 0.085, 0.095, 0.28], CAM_YAN = [0.05, 0.06, 0.068, 0.42], CAM_ARKA = [0.045, 0.055, 0.062, 0.46];
    const camHucre = (i, j, rgba) => {
      if (sade) { ayr.ayar(new THREE.Color(rgba[0] * 2.2, rgba[1] * 2.2, rgba[2] * 2.2), M.CAM_KOYU); hucreYaz(ayr, kp, kn, ks, i, j, kters); return; }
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
      const tavanBolgesi = zm < Z_CAM_UST - CONTA && zm > Z_ARKA_CAM_UST + CONTA;
      let tur = 'boya';
      if (b === 0 || b === 2) tur = 'krom';
      else if (b === 1) tur = Math.abs(zm - Z_BOLME) < B_GEN || zm > Z_YELKEN ? 'koyu' : 'cam_yan';
      else if (b === 4) tur = tavanBolgesi ? 'oluk' : 'conta';
      else if (b === 5) {
        if (zm > Z_CAM_UST) tur = 'cam_on';
        else if (zm > Z_CAM_UST - CONTA) tur = 'conta';
        else if (zm > Z_ARKA_CAM_UST + CONTA) tur = 'boya';
        else if (zm > Z_ARKA_CAM_UST) tur = 'conta';
        else tur = 'cam_arka';
      }
      if (tur === 'cam_on') camHucre(i, j, CAM_ON);
      else if (tur === 'cam_yan') camHucre(i, j, CAM_YAN);
      else if (tur === 'cam_arka') camHucre(i, j, CAM_ARKA);
      else if (tur === 'boya') hucreYaz(boya, kp, kn, ks, i, j, kters);
      else if (tur === 'krom' || tur === 'oluk') { ayr.ayar(tur === 'oluk' ? '#c9ccd0' : '#c3c6ca', tur === 'oluk' ? M.ALU : M.SATEN); hucreYaz(ayr, kp, kn, ks, i, j, kters, tur === 'oluk' ? 0.004 : 0.0015); }
      else if (tur === 'conta') { ayr.ayar(KAUCUK_R, M.KAUCUK); hucreYaz(ayr, kp, kn, ks, i, j, kters, 0.0012); }
      else { ayr.ayar('#101113', M.PARLAK_SIYAH); hucreYaz(ayr, kp, kn, ks, i, j, kters, 0.001); }
      // iç döşeme (direkler ve tavan içeriden; camlar hariç)
      if (!tur.startsWith('cam') && !sade && b >= 2) { ic.ayar(taksi ? IC_PALET.taksi.tavan : IC_PALET.sedan.tavan, M.KUMAS); hucreYaz(ic, kp, kn, ks, i, j, kters, -0.012, true); }
      else if (!tur.startsWith('cam') && !sade) { ic.ayar('#151515', M.PLASTIK); hucreYaz(ic, kp, kn, ks, i, j, kters, -0.012, true); }
    }
    // ön cam tabanı: kaporta havalandırma ızgarası + kauçuk + park halindeki silecekler
    {
      const n = az ? 8 : 22;
      const P = [], N = [];
      for (let q = 0; q <= n; q++) { const x = -0.78 + 1.56 * q / n; const r = ustYuzey(Z_CAM_ON + 0.032, x); P.push(r.p); N.push(r.n); }
      ayr.ayar('#0e0f10', M.SIYAH);
      ayr.serit(P, N, 0.06, 0.0025);
      if (!az) { // ızgara delikleri (ince açık çizgiler)
        ayr.ayar('#2b2c2e', M.PLASTIK);
        for (let q = 0; q < 26; q++) { const x = -0.70 + q * 0.056; const a = ustYuzey(Z_CAM_ON + 0.012, x), b = ustYuzey(Z_CAM_ON + 0.052, x); ayr.serit([a.p, b.p], [a.n, b.n], 0.006, 0.0032); }
      }
      ayr.ayar('#141517', M.SIYAH);
      for (const [x0, x1] of [[0.60, -0.02], [-0.08, -0.66]]) {
        const a = ustYuzey(Z_CAM_ON + 0.018, x0), b = ustYuzey(Z_CAM_ON + 0.03, x1);
        ayr.boru([a.p[0], a.p[1] + 0.012, a.p[2] - 0.012], [b.p[0], b.p[1] + 0.02, b.p[2] - 0.03], 0.006, 5);
        if (!az) ayr.boru([a.p[0], a.p[1] + 0.02, a.p[2] - 0.018], [b.p[0], b.p[1] + 0.028, b.p[2] - 0.036], 0.0028, 4);
      }
      // arka cam tabanı kauçuk + bagaj kapağı önü
      const P2 = [], N2 = [];
      for (let q = 0; q <= n; q++) { const x = -0.74 + 1.48 * q / n; const r = ustYuzey(Z_CAM_ARKA - 0.012, x); P2.push(r.p); N2.push(r.n); }
      ayr.ayar(KAUCUK_R, M.KAUCUK);
      ayr.serit(P2, N2, 0.022, 0.0022);
    }
  }

  isaret('kabin');
  // ============================ 3) YAN AYRINTILAR ============================
  const kapiOn = 0.86, kapiB = Z_BOLME, kapiArka = -0.93, yEsik = 0.30;
  if (!sade) {
    const g = 0.0042, n = az ? 4 : 10;
    ayr.ayar('#08090a', M.SIYAH);
    // kapı çizgileri: ön kapı önü, B (iki kapının buluştuğu yer), arka kapı arkası (kemeri dolanır), eşik
    yanCizgi(ayr, doğru(kapiOn, yEsik, kapiOn - 0.015, PR.yb(kapiOn) - 0.012, n), g, 0.0012);
    yanCizgi(ayr, doğru(kapiB, yEsik, kapiB, PR.yb(kapiB) - 0.012, n), g, 0.0012);
    yanCizgi(ayr, [...doğru(kapiArka + 0.045, yEsik, kapiArka, 0.50, 3), ...doğru(kapiArka, 0.52, kapiArka - 0.012, PR.yb(kapiArka) - 0.012, n)], g, 0.0012);
    yanCizgi(ayr, doğru(kapiOn, yEsik, kapiArka + 0.045, yEsik, az ? 6 : 16), g, 0.0012);
    // kaput çizgileri: çamurluk tepeleri boyunca ve ön yüzün üstünde; kaputun arka kenarı (ön cam ızgarası önü)
    for (const s of [1, -1]) {
      const pts = [];
      const nn = az ? 8 : 18;
      for (let q = 0; q <= nn; q++) { const z = Z_CAM_ON + 0.075 + (Z_ON_KAP + 0.03 - Z_CAM_ON - 0.075) * (q / nn); pts.push([z, (kesit(z).xb - 0.03) * s]); }
      ustCizgi(ayr, pts, g, 0.0012);
    }
    {
      const pts = []; const z = Z_CAM_ON + 0.075, xm = kesit(z).xb - 0.03;
      for (let q = 0; q <= 14; q++) pts.push([z, -xm + 2 * xm * (q / 14)]);
      ustCizgi(ayr, pts, g, 0.0012);
    }
    // bagaj kapağı: güverte kenarları ve önü
    for (const s of [1, -1]) {
      const pts = []; const zB = Z_CAM_ARKA - 0.06, zB2 = Z_ARKA_KAP - 0.03;
      for (let q = 0; q <= 10; q++) { const z = zB + (zB2 - zB) * (q / 10); pts.push([z, (kesit(z).xb - 0.03) * s]); }
      ustCizgi(ayr, pts, g, 0.0012);
    }
    {
      const z = Z_CAM_ARKA - 0.06, xm = kesit(z).xb - 0.03, pts = [];
      for (let q = 0; q <= 14; q++) pts.push([z, -xm + 2 * xm * (q / 14)]);
      ustCizgi(ayr, pts, g, 0.0012);
    }
    // yakıt kapağı (sağ arka çamurluk)
    if (!az) {
      const zc = -1.66, yc = 0.79, r = 0.05, pts = [];
      for (let q = 0; q <= 16; q++) { const a = (q / 16) * Math.PI * 2; pts.push([zc + Math.cos(a) * r, yc + Math.sin(a) * r]); }
      yanCizgi(ayr, pts, 0.004, 0.0012, 0, [true]);
    }
  }
  {
    // kauçuk koruma çıtası (kapılar boyunca) + ince krom iç şerit
    const n = az ? 6 : 18;
    ayr.ayar(KAUCUK_R, M.KAUCUK);
    yanCizgi(ayr, doğru(0.905, 0.565, -0.875, 0.565, sade ? 1 : n), 0.034, 0.002, 0.007);
    if (!az) { ayr.ayar(KROM_R, M.KROM); yanCizgi(ayr, doğru(0.90, 0.565, -0.87, 0.565, n), 0.005, 0.0105); }
    // çekmeli kapı kolları: koyu oyuk + krom tutamak; ön kapıda kilit göbeği
    for (const [z0, z1] of [[-0.03, -0.155], [-0.745, -0.87]]) {
      ayr.ayar('#0b0c0d', M.SIYAH);
      yanCizgi(ayr, doğru(z0, 0.80, z1, 0.80, 3), 0.032, 0.0012);
      ayr.ayar(KROM_R, M.KROM);
      yanCizgi(ayr, doğru(z0 - 0.006, 0.808, z1 + 0.006, 0.808, 3), 0.012, 0.002, 0.006);
    }
    if (!az) for (const sag of [false, true]) {
      const r = yanYuzey(0.0, 0.80, sag);
      const m = new THREE.Matrix4().compose(new THREE.Vector3(...r.p), new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(...r.n)), new THREE.Vector3(1, 1, 1));
      ayr.ayar(KROM_R, M.KROM);
      ayr.geo(new THREE.CylinderGeometry(0.011, 0.012, 0.008, 12).translate(0, 0.003, 0), m);
    }
    // çamurluk yan sinyali (ön tekerin arkası)
    ayr.ayar('#c9741c', M.LENS, K.SOL);
    yanCizgi(ayr, doğru(1.012, 0.665, 0.962, 0.665, 2), 0.022, 0.002, 0.003, [false]);
    ayr.ayar('#c9741c', M.LENS, K.SAG);
    yanCizgi(ayr, doğru(1.012, 0.665, 0.962, 0.665, 2), 0.022, 0.002, 0.003, [true]);
  }
  // Yan aynalar: koyu yelken üstünde kare kapak (siyah plastik), arkada ayna camı
  for (const s of [1, -1]) {
    if (sade) { const zA = 0.585, k = kesit(zA); ayr.ayar('#141517', M.PLASTIK); ayr.kutu(s * (k.xb + 0.03), s * (k.xb + 0.18), k.yb + 0.045, k.yb + 0.145, zA - 0.032, zA + 0.032); continue; }
    const zA = 0.585, k = kesit(zA), bx = k.xb, by = k.yb;
    const m = new THREE.Matrix4().compose(new THREE.Vector3(s * (bx + 0.105), by + 0.095, zA), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, s * 0.06, 0)), new THREE.Vector3(1, 1, 1));
    ayr.ayar('#141517', M.PLASTIK);
    ayr.yKutu(0, 0, 0, 0.15, 0.10, 0.065, 0.018, az ? 1 : 2, m);
    ayr.yKutu(s * (bx + 0.03), by + 0.05, zA + 0.012, 0.07, 0.025, 0.05, 0.008, 1);
    ayr.ayar('#9eaab5', M.KROM);
    ayr.yKutu(0, 0, -0.034, 0.13, 0.082, 0.004, 0.012, 1, m);
  }
  // Anten (sağ ön çamurluk, ön cam köşesinde)
  if (!az) {
    const r = ustYuzey(Z_CAM_ON + 0.12, -(kesit(Z_CAM_ON + 0.12).xb - 0.06));
    ayr.ayar('#161718', M.PLASTIK);
    ayr.geo(new THREE.CylinderGeometry(0.012, 0.016, 0.02, 10).translate(r.p[0], r.p[1] + 0.008, r.p[2]));
    ayr.ayar(KROM_R, M.KROM);
    ayr.boru([r.p[0], r.p[1] + 0.015, r.p[2]], [r.p[0] + 0.02, r.p[1] + 0.74, r.p[2] - 0.20], 0.0028, 5, 0.0016);
  }

  isaret('yan');
  // ============================ 4) ÖN YÜZ ============================
  const yama = (yuz, x0, x1, y0, y1, nu, nv, ofset, sinirFn = null) => {
    const P = [];
    for (let iv = 0; iv <= nv; iv++) {
      const yy = y0 + (y1 - y0) * iv / nv;
      const [xa, xb] = sinirFn ? sinirFn(yy) : [x0, x1];
      const row = [];
      for (let iu = 0; iu <= nu; iu++) { const xx = xa + (xb - xa) * iu / nu; const r = yuz.nokta(xx, yy); row.push({ p: [r.p[0] + r.n[0] * ofset, r.p[1] + r.n[1] * ofset, r.p[2] + r.n[2] * ofset], n: r.n }); }
      P.push(row);
    }
    for (let iv = 0; iv < nv; iv++) for (let iu = 0; iu < nu; iu++) {
      const a = P[iv][iu], b = P[iv][iu + 1], c = P[iv + 1][iu + 1], d = P[iv + 1][iu];
      ayr.ucgenYonlu(a.p, b.p, c.p, a.n, b.n, c.n); ayr.ucgenYonlu(a.p, c.p, d.p, a.n, c.n, d.n);
    }
  };
  const yuzSerit = (yuz, noktalar, gen, ofset, kal = 0) => {
    const P = [], N = [];
    for (const [x, yy] of noktalar) { const r = yuz.nokta(x, yy); P.push(r.p); N.push(r.n); }
    ayr.serit(P, N, gen, ofset, kal);
  };
  const kutuCevre = (x0, x1, y0, y1, r, n) => { // köşeleri yuvarlak dikdörtgen çevresi (x, y)
    const pts = [];
    const kose = [[x1 - r, y0 + r, -Math.PI / 2], [x1 - r, y1 - r, 0], [x0 + r, y1 - r, Math.PI / 2], [x0 + r, y0 + r, Math.PI]];
    for (const [cx, cy, a0] of kose) for (let q = 0; q <= n; q++) { const a = a0 + (q / n) * Math.PI / 2; pts.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]); }
    pts.push(pts[0]);
    return pts;
  };
  const yuzCizgiDuz = (yuz, x0, x1, yy, n, gen, ofset, kal = 0) => { const pts = []; for (let q = 0; q <= n; q++) pts.push([x0 + (x1 - x0) * q / n, yy]); yuzSerit(yuz, pts, gen, ofset, kal); };
  // kaputun ön kenarı (ön yüzün üstü)
  ayr.ayar('#08090a', M.SIYAH);
  if (!sade) yuzCizgiDuz(onYuz, -onYuz.genislik(0.835) + 0.01, onYuz.genislik(0.835) - 0.01, 0.835, az ? 10 : 30, 0.004, 0.0012);
  // Izgara: koyu zemin + yatay krom çıtalar + krom çerçeve (amblem yok)
  {
    const gx = 0.38, gy0 = 0.565, gy1 = 0.735;
    ayr.ayar('#070808', M.PARLAK_SIYAH);
    yama(onYuz, -gx, gx, gy0, gy1, L3(20, 6, 3), L3(4, 2, 1), 0.004);
    ayr.ayar(KROM_R, M.KROM);
    const cs = L3(5, 3, 2);
    for (let q = 1; q <= cs; q++) yuzCizgiDuz(onYuz, -gx + 0.012, gx - 0.012, gy0 + (gy1 - gy0) * q / (cs + 1), az ? 6 : 18, 0.0065, 0.008, 0.004);
    if (!az) { ayr.ayar('#3a3c3f', M.CELIK); for (let q = -6; q <= 6; q++) yuzSerit(onYuz, [[q * 0.056, gy0 + 0.01], [q * 0.056, gy1 - 0.01]], 0.003, 0.0055); }
    ayr.ayar(KROM_R, M.KROM);
    if (!sade) yuzSerit(onYuz, kutuCevre(-gx - 0.006, gx + 0.006, gy0 - 0.006, gy1 + 0.006, 0.02, az ? 2 : 5), 0.011, 0.007, 0.005);
  }
  // Farlar: dikdörtgen, krom çerçeve, oluklu cam (far kanalı), köşede turuncu sinyal
  const farNoktalari = [];
  {
    const fx0 = 0.41, fx1 = 0.695, fy0 = 0.57, fy1 = 0.73;
    for (const s of [1, -1]) {
      const X = (x) => s * x;
      ayr.ayar('#202326', M.PARLAK_SIYAH);
      yama(onYuz, X(fx0 - 0.012), X(fx1 + 0.012), fy0 - 0.012, fy1 + 0.012, az ? 3 : 8, 2, 0.003);
      ayr.ayar('#aab5be', M.LENS, K.FAR);
      yama(onYuz, X(fx0), X(fx1), fy0, fy1, L3(10, 3, 2), L3(4, 2, 1), 0.0065);
      if (!az) {
        ayr.ayar('#8f9ba5', M.LENS, K.FAR);
        for (let q = 1; q < 11; q++) { const x = fx0 + (fx1 - fx0) * q / 11; yuzSerit(onYuz, [[X(x), fy0 + 0.006], [X(x), fy1 - 0.006]], 0.0035, 0.0072); }
        ayr.ayar('#e9eef2', M.LENS, K.FAR);
        yuzSerit(onYuz, [[X(fx0 + 0.02), (fy0 + fy1) / 2], [X(fx1 - 0.02), (fy0 + fy1) / 2]], 0.004, 0.0072);
      }
      ayr.ayar(KROM_R, M.KROM);
      if (!sade) yuzSerit(onYuz, kutuCevre(fx0 - 0.008, fx1 + 0.008, fy0 - 0.008, fy1 + 0.008, 0.012, az ? 1 : 4).map(([x, y]) => [X(x), y]), 0.010, 0.0075, 0.004);
      // köşe sinyali (ön yüzün kenarına kadar; yana taşmaz)
      const sx1 = Math.min(0.815, onYuz.genislik(fy1) - 0.004, onYuz.genislik(fy0) - 0.004);
      ayr.ayar('#d07a20', M.LENS, s > 0 ? K.SOL : K.SAG);
      yama(onYuz, X(fx1 + 0.022), X(sx1), fy0, fy1, az ? 1 : 4, az ? 1 : 2, 0.006);
      ayr.ayar(KROM_R, M.KROM);
      if (!sade) yuzSerit(onYuz, [[X(fx1 + 0.016), fy0 - 0.006], [X(fx1 + 0.016), fy1 + 0.006]], 0.005, 0.008, 0.003);
      const fm = onYuz.nokta(X(0.58), 0.65);
      farNoktalari.push({ x: X(0.58), y: 0.65, z: fm.p[2] + 0.02 });
    }
  }
  // Tamponlar (profil süpürme: krom bıçak + ortada kauçuk şerit, uçlar kapaklı)
  const tamponYolu = (on, yB, zUc, bosluk) => {
    const yuz = on ? onYuz : arkaYuz, zCap = on ? Z_ON_KAP : Z_ARKA_KAP;
    const xCap = yanNokta(zCap, yB);
    const yarim = [];
    for (let i = 0; i <= 10; i++) { const z = zUc + (zCap - zUc) * i / 10; yarim.push([yanNokta(z, yB), z]); }
    for (let i = 1; i <= 24; i++) {
      const x = xCap * (1 - i / 24);
      let z = yuz.z(x, yB); z = on ? Math.max(z, zCap) : Math.min(z, zCap);
      yarim.push([x, z]);
    }
    const tam = [...yarim, ...yarim.slice(0, -1).reverse().map(([x, z]) => [-x, z])];
    // yay uzunluğuyla yeniden örnekle
    const L = [0]; for (let i = 1; i < tam.length; i++) L.push(L[i - 1] + Math.hypot(tam[i][0] - tam[i - 1][0], tam[i][1] - tam[i - 1][1]));
    const N = L3(44, 18, 12), top = L[L.length - 1], ornek = [];
    let k = 0;
    for (let q = 0; q <= N; q++) {
      const hedef = top * q / N;
      while (k < L.length - 2 && L[k + 1] < hedef) k++;
      const t = (hedef - L[k]) / Math.max(1e-6, L[k + 1] - L[k]);
      ornek.push([tam[k][0] + (tam[k + 1][0] - tam[k][0]) * t, tam[k][1] + (tam[k + 1][1] - tam[k][1]) * t]);
    }
    const zOrta = on ? 1.0 : -1.0;
    return ornek.map((p, i) => {
      const a = ornek[Math.max(0, i - 1)], b = ornek[Math.min(ornek.length - 1, i + 1)];
      let nx = b[1] - a[1], nz = -(b[0] - a[0]); const Ln = Math.hypot(nx, nz) || 1; nx /= Ln; nz /= Ln;
      if (nx * p[0] + nz * (p[1] - zOrta) < 0) { nx = -nx; nz = -nz; }
      return { p: [p[0] + nx * bosluk, yB, p[1] + nz * bosluk], n: [nx, 0, nz], u: [0, 1, 0] };
    });
  };
  const yuvarlakDik = (a0, a1, b0, b1, r, n) => {
    const P = [];
    const kose = [[a1 - r, b0 + r, -Math.PI / 2], [a1 - r, b1 - r, 0], [a0 + r, b1 - r, Math.PI / 2], [a0 + r, b0 + r, Math.PI]];
    for (const [ca, cb, t0] of kose) for (let i = 0; i <= n; i++) { const t = t0 + (n ? (i / n) : 0.5) * Math.PI / 2; P.push([ca + Math.cos(t) * r, cb + Math.sin(t) * r, Math.cos(t), Math.sin(t)]); }
    P.push(P[0]);
    return P;
  };
  const TAMPON = { kal: 0.058, h: 0.112, bosluk: 0.018 };
  const tamponKur = (on, yB, zUc) => {
    const yol = tamponYolu(on, yB, zUc, TAMPON.bosluk);
    ayr.ayar(KROM_R, M.KROM);
    ayr.supur(yol, yuvarlakDik(0, TAMPON.kal, -TAMPON.h / 2, TAMPON.h / 2, 0.022, L3(2, 1, 0)));
    ayr.ayar(KAUCUK_R, M.KAUCUK);
    if (sade) ayr.supur(yol, yuvarlakDik(TAMPON.kal - 0.004, TAMPON.kal + 0.004, -0.021, 0.021, 0.001, 0), false);
    else ayr.supur(yol, yuvarlakDik(TAMPON.kal - 0.004, TAMPON.kal + 0.008, -0.021, 0.021, 0.001, 0));
    // tampon ile gövde arası koyu kapatma (tamponun arkasından boşluk görünmesin)
    if (!az) { ayr.ayar('#0d0e0f', M.SIYAH); ayr.supur(yol, yuvarlakDik(-TAMPON.bosluk - 0.01, 0.004, -TAMPON.h / 2 + 0.01, TAMPON.h / 2 - 0.01, 0.001, 0)); }
    return yol;
  };
  isaret('on');
  const onTampon = tamponKur(true, 0.395, Z_ON_KAP - 0.36);
  isaret('tampon');
  // ön tampon altı: koyu etek + hava yarığı
  ayr.ayar('#101112', M.PLASTIK);
  yama(onYuz, -0.72, 0.72, 0.255, 0.335, L3(22, 8, 4), 1, 0.003);
  if (!az) { ayr.ayar('#050505', M.SIYAH); yama(onYuz, -0.42, 0.42, 0.272, 0.305, 12, 1, 0.0045); }

  // ============================ 5) ARKA YÜZ ============================
  const stopNoktalari = [];
  {
    // bagaj kapağının alt kenarı (stopların üstü)
    ayr.ayar('#08090a', M.SIYAH);
    const xg = arkaYuz.genislik(0.872) - 0.01;
    if (!sade) yuzCizgiDuz(arkaYuz, -xg, xg, 0.872, az ? 10 : 30, 0.004, 0.0012);
    const sy0 = 0.665, sy1 = 0.835;
    for (const s of [1, -1]) {
      const X = (x) => s * x;
      const xmax = Math.min(0.80, arkaYuz.genislik(sy0 - 0.012) - 0.018, arkaYuz.genislik(sy1 + 0.012) - 0.018);
      ayr.ayar('#141516', M.PARLAK_SIYAH);
      if (!sade) yama(arkaYuz, X(0.292), X(xmax + 0.008), sy0 - 0.008, sy1 + 0.008, az ? 3 : 10, 2, 0.003);
      const parca = (x0, x1, y0, y1, renk, kanal) => { ayr.ayar(renk, M.LENS, kanal); yama(arkaYuz, X(x0), X(x1), y0, y1, L3(5, 2, 1), L3(3, 1, 1), 0.0065); };
      const xa = 0.30, xb = 0.43, xc = xmax - 0.125;
      parca(xc, xmax, sy0, sy1, '#c8701c', s > 0 ? K.SOL : K.SAG);  // sinyal (dış)
      parca(xb, xc, sy0, sy1, '#90101a', K.STOP);                      // stop / park (orta)
      parca(xa, xb, (sy0 + sy1) / 2, sy1, '#dadcdd', K.GERI);           // geri vites (iç üst)
      parca(xa, xb, sy0, (sy0 + sy1) / 2, '#90101a', K.STOP);           // iç alt kırmızı
      if (!az) { // yatay nervürler (lens üstünde ince koyu çizgiler)
        ayr.ayar('#3a0b0e', M.LENS);
        for (let q = 1; q < 8; q++) { const yy = sy0 + (sy1 - sy0) * q / 8; yuzCizgiDuz(arkaYuz, X(xa + 0.004), X(xmax - 0.004), yy, 8, 0.003, 0.0072); }
        ayr.ayar('#1a1b1c', M.PARLAK_SIYAH);
        for (const xx of [xb, xc]) yuzSerit(arkaYuz, [[X(xx), sy0], [X(xx), sy1]], 0.006, 0.0074);
      }
      ayr.ayar(KROM_R, M.KROM);
      if (!sade) yuzSerit(arkaYuz, kutuCevre(0.288, xmax + 0.012, sy0 - 0.012, sy1 + 0.012, 0.012, az ? 1 : 4).map(([x, y]) => [X(x), y]), 0.010, 0.0075, 0.004);
      stopNoktalari.push({ x: X(0.56), y: (sy0 + sy1) / 2, z: arkaYuz.z(X(0.56), (sy0 + sy1) / 2) - 0.02 });
    }
    // orta panel: koyu nervürlü (iki stop arası)
    ayr.ayar('#111213', M.PARLAK_SIYAH);
    yama(arkaYuz, -0.282, 0.282, 0.675, 0.825, L3(12, 4, 2), L3(3, 1, 1), 0.004);
    if (!az) { ayr.ayar('#2a2b2d', M.PLASTIK); for (let q = 1; q < 6; q++) yuzCizgiDuz(arkaYuz, -0.27, 0.27, 0.675 + 0.15 * q / 6, 8, 0.004, 0.0055); }
  }
  tamponKur(false, 0.43, Z_ARKA_KAP + 0.33);
  ayr.ayar('#101112', M.PLASTIK);
  yama(arkaYuz, -0.74, 0.74, 0.29, 0.37, L3(22, 8, 4), 1, 0.003);
  // egzoz (sağ arka, tamponun altından çıkar)
  {
    const zU = arkaYuz.z(-0.52, 0.30) - 0.05;
    ayr.ayar('#3b3c3e', M.CELIK);
    ayr.boru([-0.50, 0.255, -1.55], [-0.52, 0.262, zU], 0.024, L3(12, 6, 5));
    ayr.ayar('#050505', M.SIYAH);
    ayr.geo(new THREE.CircleGeometry(0.021, az ? 6 : 12).rotateY(Math.PI).translate(-0.52, 0.262, zU - 0.001));
  }

  isaret('arka');
  // ============================ 6) PLAKALAR ============================
  const plakaYerleri = [];
  {
    const orta = onTampon[Math.floor(onTampon.length / 2)];
    const zOn = orta.p[2] + TAMPON.kal + 0.012;
    plakaYerleri.push({ x: 0, y: 0.395, z: zOn, arka: false });
    const yAr = 0.585, zAr = Math.min(arkaYuz.z(0, yAr), arkaYuz.z(0.25, yAr + 0.055), arkaYuz.z(0.25, yAr - 0.055)) - 0.008;
    plakaYerleri.push({ x: 0, y: yAr, z: zAr, arka: true });
    ayr.ayar('#0b0c0d', M.SIYAH);
    for (const pl of plakaYerleri) {
      const dz = pl.arka ? -1 : 1;
      ayr.kutu(-0.262, 0.262, pl.y - 0.06, pl.y + 0.06, Math.min(pl.z - dz * 0.035, pl.z - dz * 0.002), Math.max(pl.z - dz * 0.035, pl.z - dz * 0.002));
    }
    ayr.ayar('#fff4dc', M.LED, K.PLAKA);
    ayr.kutu(-0.09, 0.09, yAr + 0.064, yAr + 0.07, zAr - 0.002, zAr + 0.022);
    if (sade) { // sade sürüm: yazısız açık plaka (tek çizim)
      ayr.ayar('#eeece4', M.PLASTIK);
      for (const { x, y, z, arka } of plakaYerleri) { const zz = z + (arka ? -0.0015 : 0.0015); ayr.dortgen([x - 0.25, y - 0.055, zz], [x + 0.25, y - 0.055, zz], [x + 0.25, y + 0.055, zz], [x - 0.25, y + 0.055, zz], [0, 0, arka ? -1 : 1]); }
    }
  }

  // ============================ 7) TAKSİ ============================
  if (taksi) {
    // yanlarda damalı şerit (iki sıra, siyah kareler; gövde sarı)
    const kare = 0.042, y0 = 0.612, y1 = y0 + kare, zA = 0.84, zB = -0.86;
    ayr.ayar('#111111', M.PLASTIK);
    let say = 0;
    for (let z = zA; z - kare > zB; z -= kare, say++) {
      for (const [satirY, kayma] of (sade ? [[y0 + kare / 2, 0]] : [[y0, 0], [y1, 1]])) {
        if ((say + kayma) % 2) continue;
        yanCizgi(ayr, [[z, satirY + kare / 2], [z - kare, satirY + kare / 2]], kare, 0.0016);
      }
    }
    // ön kapılarda "TAKSİ" (sade siyah harfler)
    if (!az) {
      const h = 0.05, { parcalar, uzunluk } = yaziParcalari('TAKSİ', h, h * 0.86);
      for (const sag of [false, true]) {
        const zBas = sag ? 0.46 - uzunluk : 0.46; // sol yanda yazı arkaya doğru okunur, sağda öne
        for (const cizgi of parcalar) {
          const pts = [];
          for (let q = 0; q < cizgi.length - 1; q++) {
            const [u0, v0] = cizgi[q], [u1, v1] = cizgi[q + 1];
            for (let t = 0; t <= 3; t++) { const u = u0 + (u1 - u0) * t / 3, v = v0 + (v1 - v0) * t / 3; pts.push([sag ? zBas + u : zBas - u, 0.705 + v]); }
          }
          yanCizgi(ayr, pts, 0.0075, 0.0016, 0, [sag]);
        }
      }
    }
    // tavan lambası: siyah taban + ışıklı kutu (PLAKA kanalı: serbestken ve gece yanar) + iki yüzde TAKSİ
    const zc = -0.22, yR = PR.ycl(zc) - 0.004;
    ayr.ayar('#141516', M.PLASTIK);
    ayr.yKutu(0, yR + 0.016, zc, 0.62, 0.032, 0.20, 0.01, az ? 1 : 2);
    ayr.ayar('#f4d860', M.LED, K.PLAKA);
    ayr.yKutu(0, yR + 0.032 + 0.072, zc, 0.56, 0.144, 0.15, 0.014, az ? 1 : 2);
    ayr.ayar('#141516', M.PLASTIK);
    ayr.yKutu(0, yR + 0.032 + 0.148, zc, 0.575, 0.012, 0.16, 0.005, 1);
    const h = 0.085, { parcalar, uzunluk } = yaziParcalari('TAKSİ', h, h * 0.84);
    ayr.ayar('#121212', M.PLASTIK);
    for (const yon of [1, -1]) {
      const zf = zc + yon * 0.0755;
      for (const cizgi of parcalar) for (let q = 0; q < cizgi.length - 1; q++) {
        const [u0, v0] = cizgi[q], [u1, v1] = cizgi[q + 1];
        // önde bakanın sağı +x, arkada -x: yazı her iki yüzde de soldan sağa okunur
        const xa = yon > 0 ? -uzunluk / 2 + u0 : uzunluk / 2 - u0, xb = yon > 0 ? -uzunluk / 2 + u1 : uzunluk / 2 - u1;
        const ya = yR + 0.032 + 0.03 + v0, yb = yR + 0.032 + 0.03 + v1;
        const dx = xb - xa, dy = yb - ya, L = Math.hypot(dx, dy) || 1, g = 0.0065, ox = -dy / L * g, oy = dx / L * g;
        ayr.ucgenYonlu([xa - ox, ya - oy, zf], [xb - ox, yb - oy, zf], [xb + ox, yb + oy, zf], [0, 0, yon]);
        ayr.ucgenYonlu([xa - ox, ya - oy, zf], [xb + ox, yb + oy, zf], [xa + ox, ya + oy, zf], [0, 0, yon]);
      }
    }
  }

  isaret('taksi_plaka');
  return { boya, ayr, ic, cam, plakaYerleri, farNoktalari, stopNoktalari, olcum };
}

// ---------------------------------------------------------------------------------------------
// İç mekân (tam sürüm): aracIciKur + velür koltuklar, kapı döşemeleri, arka raf
// ---------------------------------------------------------------------------------------------
function icMekanKur({ grup, korunan, ayr, ic, ayrM, lamba, sec, taksi, az }) {
  const P = taksi ? IC_PALET.taksi : IC_PALET.sedan;
  const [ex, ey, ez] = GOZ;
  const yTaban = 0.33;
  const icAg = new Ag(), lamAg = new Ag();
  const icSon = aracIciKur(grup, korunan, icAg, lamAg, ayrM, lamba.mat, {
    tur: taksi ? 'taksi' : 'sedan', goz: GOZ, en: 1.50, yTaban, yCamAlt: 0.91, yTavan: 1.33, zOnCamAlt: 0.85, zOnCamUst: Z_CAM_UST,
    zArka: -0.85, arkaKoltukZ: null, direksiyonR: 0.19, direksiyonIleri: 0.60, direksiyonAsagi: 0.33, kadranAsagi: 0.29, kolonEgim: 0.38,
    maxKmh: 180, maxRpm: 7000, ceketRenk: P.ceket, koltuklarDisarda: true, tavansiz: true,
  }, sec);
  const ESLE = [
    ['#23262c', [P.torpUst, M.TORPIDO]], ['#32363f', [P.torpAlt, M.TORPIDO]], ['#1d2026', [P.konsol, M.PLASTIK]],
    ['#181a1f', [P.hali, M.HALI]], ['#20232a', [P.hali, M.HALI]], ['#282c34', [P.torpAlt, M.PLASTIK]],
    ['#2f333c', [P.kapi, M.VINIL]], ['#22252c', [P.kapiKoyu, M.VINIL]], ['#a9a295', [P.tavan, M.KUMAS]],
    ['#3a3f4a', ['#3b3632', M.PLASTIK]], ['#6c727c', ['#8b9096', M.ALU_MAT]], ['#14161b', ['#121212', M.PARLAK_SIYAH]],
    ['#111317', ['#0d0d0e', M.SIYAH]], ['#121418', ['#0d0d0e', M.SIYAH]], ['#1b1d22', ['#18191b', M.PLASTIK]],
    ['#191b20', ['#18191b', M.PLASTIK]], ['#17191d', ['#141414', M.PARLAK_SIYAH]], ['#1a1c21', ['#18191b', M.PLASTIK]],
  ];
  ic.agAktar(icAg, { esle: ESLE });
  ayr.agAktar(lamAg, { lamba: true, malzeme: M.LENS });

  const zSirt = ez - 0.16;
  // --- Velür koltuklar: dikey pliler, ayrı başlık (iki krom çubuk), ince kenar biyesi ---
  const koltuk = (cx, { zS, yT, gen = 0.50, sh = 0.56, baslik = true, sgSay = az ? 1 : 2 }) => {
    ic.ayar(P.koltuk, M.KUMAS);
    ic.yKutu(cx, yT + 0.075, zS + 0.25, gen, 0.13, 0.50, 0.045, sgSay);
    const egim = new THREE.Matrix4().makeRotationX(-0.26);
    const kok = new THREE.Matrix4().makeTranslation(cx, yT + 0.13, zS + 0.02);
    const m = (dx, dy, dz) => kok.clone().multiply(egim).multiply(new THREE.Matrix4().makeTranslation(dx, dy, dz));
    ic.yKutu(0, sh / 2, -0.03, gen * 0.96, sh, 0.11, 0.045, sgSay, m(0, 0, 0));
    if (!az) {
      ic.ayar(P.koltukDesen, M.KUMAS);
      for (let q = -2; q <= 2; q++) ic.geo(new THREE.BoxGeometry(0.06, sh - 0.12, 0.006), m(q * 0.075, sh / 2, 0.026));
      for (let q = -2; q <= 2; q++) ic.kutu(cx + q * 0.075 - 0.03, cx + q * 0.075 + 0.03, yT + 0.139, yT + 0.143, zS + 0.06, zS + 0.46);
      ic.ayar(P.koltukKenar, M.VINIL);
      for (const s of [-1, 1]) ic.geo(new THREE.BoxGeometry(0.012, sh - 0.04, 0.115), m(s * gen * 0.475, sh / 2, -0.03));
    }
    if (baslik) {
      ic.ayar(P.koltuk, M.KUMAS);
      ic.yKutu(0, 0, 0, 0.26, 0.15, 0.09, 0.035, sgSay, m(0, sh + 0.11, -0.03));
      if (!az) { ic.ayar('#9a9fa5', M.KROM); for (const s of [-1, 1]) ic.geo(new THREE.CylinderGeometry(0.006, 0.006, 0.09, 6), m(s * 0.08, sh + 0.02, -0.03)); }
    }
  };
  for (const cx of [ex, -ex]) koltuk(cx, { zS: zSirt - 0.04, yT: yTaban + 0.06 });
  // arka sıra: oturak tekerlek havuzları arasında, sırt havuzların üstünde daha geniş; ayrı başlık yok (80'ler)
  {
    const xi = X_IC - 0.02, yHv = R_TEKER + KEMER[1].r + 0.03;
    ic.ayar(P.koltuk, M.KUMAS);
    ic.yKutu(0, yTaban + 0.10, -0.93, xi * 2, 0.15, 0.46, 0.045, az ? 1 : 2);
    const egim = new THREE.Matrix4().makeRotationX(-0.24);
    const kok = new THREE.Matrix4().makeTranslation(0, yTaban + 0.16, -1.15);
    const m = (dx, dy, dz) => kok.clone().multiply(egim).multiply(new THREE.Matrix4().makeTranslation(dx, dy, dz));
    ic.yKutu(0, 0.27, 0, xi * 2, 0.54, 0.11, 0.045, az ? 1 : 2, m(0, 0, 0));
    ic.yKutu(0, 0, 0, 1.30, 0.22, 0.10, 0.04, az ? 1 : 2, m(0, Math.max(0.36, yHv - yTaban - 0.04), 0.0));
    if (!az) {
      ic.ayar(P.koltukDesen, M.KUMAS);
      for (let q = -5; q <= 5; q++) ic.geo(new THREE.BoxGeometry(0.06, 0.44, 0.006), m(q * 0.095, 0.27, 0.057));
      // orta kolçak çizgisi ve emniyet kemeri tokaları
      ic.ayar('#151515', M.PLASTIK);
      for (const x of [-0.42, -0.06, 0.06, 0.42]) ic.kutu(x - 0.012, x + 0.012, yTaban + 0.17, yTaban + 0.21, -1.10, -1.07);
    }
  }
  // arka raf + iki hoparlör (arka camdan görünür)
  {
    const zr0 = -1.245, zr1 = Z_CAM_ARKA + 0.012, yr = 0.925;
    const k0 = kesit(zr0), k1 = kesit(zr1);
    ic.ayar(P.kapiKoyu, M.KUMAS);
    ic.dortgen([k0.xb - 0.05, yr, zr0], [-(k0.xb - 0.05), yr, zr0], [-(k1.xb - 0.05), yr, zr1], [k1.xb - 0.05, yr, zr1], [0, 1, 0]);
    ic.kutu(-(k0.xb - 0.05), k0.xb - 0.05, yr - 0.4, yr, zr0 - 0.01, zr0);
    for (const s of [1, -1]) {
      ic.ayar('#141414', M.PLASTIK);
      ic.yKutu(s * 0.48, yr + 0.018, -1.34, 0.20, 0.036, 0.12, 0.012, az ? 1 : 2);
      if (!az) { ic.ayar('#2c2c2c', M.KUMAS); for (let q = 0; q < 4; q++) ic.kutu(s * 0.48 - 0.085, s * 0.48 + 0.085, yr + 0.036, yr + 0.0365, -1.39 + q * 0.03, -1.38 + q * 0.03); }
    }
  }
  // arka taban halısı
  ic.ayar(P.hali, M.HALI);
  ic.kutu(-X_IC + 0.01, X_IC - 0.01, yTaban, yTaban + 0.03, -1.22, -0.60);
  // Kapı iç panelleri + kabin iç duvarları (camın altından tabana; arka havuzun üstünde biter)
  {
    const n = az ? 4 : 14;
    const z0 = Z_CAM_ON - 0.04, z1 = Z_CAM_ARKA + 0.04;
    const hvOn = KEMER[1].zw + KEMER[1].r + 0.07, hvArka = Math.max(z1, KEMER[1].zw - KEMER[1].r - 0.07), hvY = R_TEKER + KEMER[1].r + 0.03;
    const zler = [];
    for (let q = 0; q <= n; q++) zler.push(z0 + (z1 - z0) * q / n);
    zler.push(hvOn, hvArka, Z_BOLME);
    zler.sort((a, b) => b - a);
    for (let q = zler.length - 1; q > 0; q--) if (zler[q - 1] - zler[q] < 0.02) zler.splice(q, 1);
    for (const s of [1, -1]) {
      for (let q = 0; q < zler.length - 1; q++) {
        const za = zler[q], zb = zler[q + 1];
        const ka = kesit(za), kb = kesit(zb);
        const xa = s * (ka.xb - 0.035), xbb = s * (kb.xb - 0.035);
        const nn = [-s, 0, 0];
        const quad = (p0, p1, p2, p3, renkQ, m) => { ic.ayar(renkQ, m); ic.dortgen(...(s > 0 ? [p0, p1, p2, p3] : [p0, p3, p2, p1]), nn); };
        const ya0 = ka.yb - 0.012, yb0 = kb.yb - 0.012;
        const icinde = (za + zb) / 2 < hvOn && (za + zb) / 2 > hvArka;
        const alt = icinde ? hvY : yTaban;
        // bel kapağı (dıştan içe, koyu vinil)
        ic.ayar(P.kapiKoyu, M.VINIL);
        const ust = [s * ka.xb, ka.yb - 0.002, za], ust2 = [s * kb.xb, kb.yb - 0.002, zb];
        if (s > 0) ic.dortgen(ust, ust2, [xbb, yb0, zb], [xa, ya0, za], [0, 1, 0]); else ic.dortgen(ust, [xa, ya0, za], [xbb, yb0, zb], ust2, [0, 1, 0]);
        // koyu üst bant, ince parlak çıta, vinil orta, kumaş (velür) panel, halı alt
        quad([xa, ya0, za], [xbb, yb0, zb], [xbb, yb0 - 0.07, zb], [xa, ya0 - 0.07, za], P.kapiKoyu, M.VINIL);
        quad([xa, ya0 - 0.07, za], [xbb, yb0 - 0.07, zb], [xbb, yb0 - 0.078, zb], [xa, ya0 - 0.078, za], '#8d9297', M.ALU_MAT);
        const yv = (yy) => Math.max(alt, yy);
        quad([xa, ya0 - 0.078, za], [xbb, yb0 - 0.078, zb], [xbb, yv(yb0 - 0.16), zb], [xa, yv(ya0 - 0.16), za], P.kapi, M.VINIL);
        if (ya0 - 0.16 > alt + 0.01) quad([xa, ya0 - 0.16, za], [xbb, yb0 - 0.16, zb], [xbb, yv(yb0 - 0.36), zb], [xa, yv(ya0 - 0.36), za], P.kapiKumas, M.KUMAS);
        if (ya0 - 0.36 > alt + 0.01) quad([xa, ya0 - 0.36, za], [xbb, yb0 - 0.36, zb], [xbb, alt, zb], [xa, alt, za], P.kapiKoyu, M.HALI);
        if (alt > yTaban + 0.01) {
          const xi = s * (X_IC - 0.015);
          ic.ayar(P.kapiKoyu, M.VINIL);
          if (s > 0) ic.dortgen([xi, alt, za], [xi, alt, zb], [xbb, alt, zb], [xa, alt, za], [0, 1, 0]); else ic.dortgen([xi, alt, za], [xa, alt, za], [xbb, alt, zb], [xi, alt, zb], [0, 1, 0]);
          quad([xi, alt, za], [xi, alt, zb], [xi, yTaban, zb], [xi, yTaban, za], P.kapiKoyu, M.VINIL);
          for (const [zz, xw, yon] of [[za, xa, 1], [zb, xbb, -1]]) {
            if (Math.abs(zz - hvOn) > 1e-6 && Math.abs(zz - hvArka) > 1e-6) continue;
            const Q = [[xi, yTaban, zz], [xw, yTaban, zz], [xw, hvY, zz], [xi, hvY, zz]];
            ic.ayar(P.kapiKoyu, M.VINIL);
            ic.ucgenYonlu(Q[0], Q[1], Q[2], [0, 0, -yon]); ic.ucgenYonlu(Q[0], Q[2], Q[3], [0, 0, -yon]);
          }
        }
      }
    }
    // ön cam altı kaporta tavası
    ic.ayar('#121212', M.SIYAH);
    ic.dortgen([-0.80, 0.878, 0.85], [0.80, 0.878, 0.85], [0.80, 0.878, Z_CAM_ON + 0.03], [-0.80, 0.878, Z_CAM_ON + 0.03], [0, 1, 0]);
  }
  return icSon;
}

// ---------------------------------------------------------------------------------------------
// Sade sürüm (trafik, park, galeri): tür ve cihaz başına bir kez kurulan paylaşılan geometri
// ---------------------------------------------------------------------------------------------
const SADE_ONBELLEK = new Map();
function sadeGeometri(taksi, mobil) {
  const anahtar = `${taksi ? 't' : 's'}${mobil ? 'm' : 'b'}`;
  if (SADE_ONBELLEK.has(anahtar)) return SADE_ONBELLEK.get(anahtar);
  const d = disGovdeKur({ lod: 2, taksi });
  // sabit tekerler (dönmez; trafikte gerekmez)
  const tek = tekerGeometrisi(2);
  for (const [x, z, sag] of [[IZ_ON, ON_AKS, false], [-IZ_ON, ON_AKS, true], [IZ_ARKA, ARKA_AKS, false], [-IZ_ARKA, ARKA_AKS, true]]) {
    const m = new THREE.Matrix4().makeTranslation(x, R_TEKER, z);
    if (sag) m.multiply(new THREE.Matrix4().makeRotationY(Math.PI));
    d.ayr.ekleYigin(tek, m);
  }
  // sade iç: koyu kabin içi (opak camların arkası kapalı; yine de kenarlardan boşluk görünmesin)
  const g = { boya: d.boya.geometri(), ayr: d.ayr.geometri(), farNoktalari: d.farNoktalari, stopNoktalari: d.stopNoktalari };
  SADE_ONBELLEK.set(anahtar, g);
  return g;
}
function sadeKur(sec, bilgi, taksi, mobil) {
  const g = sadeGeometri(taksi, mobil);
  const renk = sec.renk ?? bilgi?.varsayilanRenk ?? (taksi ? '#f2be1a' : '#c44d2d');
  const grup = new THREE.Group();
  grup.rotation.order = 'YXZ';
  grup.name = taksi ? 'taksi' : 'sedan';
  const lamba = lambaMalzemesiKur();
  const boyaM = new THREE.MeshStandardMaterial({ color: C(renk), roughness: 0.34, metalness: 0.02 });
  boyaM.onBeforeCompile = yerYansimasi;
  boyaM.customProgramCacheKey = () => 'agrida-sedan-boya-sade-v1';
  const ayrM = ayrintiMalzemesi(lamba.uL);
  const boyaMesh = new THREE.Mesh(g.boya, boyaM), ayrMesh = new THREE.Mesh(g.ayr, ayrM);
  boyaMesh.name = 'sedan_boya'; ayrMesh.name = 'sedan_ayrinti';
  for (const m of [boyaMesh, ayrMesh]) { m.castShadow = !mobil; m.receiveShadow = true; }
  grup.add(boyaMesh, ayrMesh);
  ortamBagla(boyaMesh, [[boyaM, 0.8], [ayrM, 0.9]]);
  lamba.guncelle({});
  const dirG = new THREE.Group(); grup.add(dirG);
  return {
    grup, tekerler: [], onlar: [], direksiyon: dirG,
    ibreler: { hiz() {}, devir() {} },
    kabinGoz: (v) => v.set(...GOZ).applyMatrix4(grup.matrixWorld),
    icGorunum() {}, kollariGuncelle() {},
    farNoktalari: g.farNoktalari, stopNoktalari: g.stopNoktalari,
    surusAyar: { ...(bilgi?.surusAyar ?? SEDAN_SURUS), tekerYaricap: R_TEKER },
    renkAyarla(css) { if (css) boyaM.color.copy(C(css)); },
    plakaAyarla() {},
    lambalar(durum) { lamba.guncelle(durum); },
    farlar(gece) { lamba.guncelle({ far: gece ? 1 : 0, ic: !!gece }); },
  };
}

// ---------------------------------------------------------------------------------------------
// Ana kurucu
// ---------------------------------------------------------------------------------------------
export function sedanOlustur(sec = {}, bilgi = null) {
  if (globalThis.__sedanEski) return null; // deneme: eski model (A/B karşılaştırma)
  const taksi = !!sec.taksi;
  const mobil = !!sec.mobil;
  if (sec.ic === false) return sadeKur(sec, bilgi, taksi, mobil);
  const az = mobil;
  const renk = sec.renk ?? bilgi?.varsayilanRenk ?? (taksi ? '#f2be1a' : '#c44d2d');
  const plakaYazi = sec.plaka ?? bilgi?.varsayilanPlaka ?? (taksi ? '04 T 0421' : '04 AGR 04');
  const plakaMalz = typeof sec.plakaMalzemesi === 'function' ? sec.plakaMalzemesi : plakaYedekMalzeme;

  const grup = new THREE.Group();
  grup.rotation.order = 'YXZ';
  grup.name = taksi ? 'taksi' : 'sedan';

  const lamba = lambaMalzemesiKur();
  // düz (metalik olmayan) boya, ince vernik: dönemin boyası
  const boyaM = new THREE.MeshPhysicalMaterial({ color: C(renk), metalness: 0.0, roughness: 0.42, clearcoat: 0.38, clearcoatRoughness: 0.16 });
  boyaM.onBeforeCompile = yerYansimasi;
  boyaM.customProgramCacheKey = () => 'agrida-sedan-boya-v1';
  const ayrM = ayrintiMalzemesi(lamba.uL);
  const camM = new THREE.MeshPhysicalMaterial({ vertexColors: true, transparent: true, roughness: 0.03, metalness: 0.0, depthWrite: false, side: THREE.DoubleSide });
  camM.userData.outlineParameters = { visible: false };
  camM.onBeforeCompile = yerYansimasi;
  camM.customProgramCacheKey = () => 'agrida-sedan-cam-v1';

  const { boya, ayr, ic, cam, plakaYerleri, farNoktalari, stopNoktalari, olcum } = disGovdeKur({ lod: az ? 1 : 0, taksi });
  const korunan = new Set();
  const once = (ayr.P.length + ic.P.length) / 9;
  const icSon = icMekanKur({ grup, korunan, ayr, ic, ayrM, lamba, sec, taksi, az });
  olcum.ic = Math.round((ayr.P.length + ic.P.length) / 9 - once);

  // plaka (yazılı doku)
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

  // tekerlekler (tek InstancedMesh)
  const uTek = { value: [new THREE.Vector4(0, 0, 1, 1), new THREE.Vector4(0, 0, 1, -1), new THREE.Vector4(0, 0, 1, 1), new THREE.Vector4(0, 0, 1, -1)] };
  const tekerM = tekerMalzemesi(uTek);
  const tekerIM = new THREE.InstancedMesh(tekerGeometrisi(az ? 1 : 0).geometri({ sabit: true }), tekerM, 4);
  tekerIM.name = 'sedan_tekerler';
  olcum.teker4 = tekerIM.geometry.attributes.position.count;
  grup.userData.olcum = olcum;
  const yerler = [[IZ_ON, ON_AKS], [-IZ_ON, ON_AKS], [IZ_ARKA, ARKA_AKS], [-IZ_ARKA, ARKA_AKS]];
  const _m = new THREE.Matrix4();
  yerler.forEach(([x, z], i) => tekerIM.setMatrixAt(i, _m.makeTranslation(x, R_TEKER, z)));
  tekerIM.instanceMatrix.needsUpdate = true;
  tekerIM.computeBoundingBox(); tekerIM.computeBoundingSphere();
  tekerIM.frustumCulled = false;
  tekerIM.castShadow = !mobil; tekerIM.receiveShadow = true;
  grup.add(tekerIM);
  const vekilGeo = new THREE.BufferGeometry();
  const vekil = () => { const m = new THREE.Mesh(vekilGeo, tekerM); m.visible = false; m.userData.yaricap = R_TEKER; return m; };
  const onlar = [], tekerler = [];
  for (const [x, z] of yerler.slice(0, 2)) {
    const mil = new THREE.Group(); mil.position.set(x, R_TEKER, z); grup.add(mil);
    const v = vekil(); mil.add(v); onlar.push(mil); tekerler.push(v);
  }
  { const v = vekil(); v.position.set(0, R_TEKER, ARKA_AKS); grup.add(v); tekerler.push(v); }
  tekerIM.onBeforeRender = () => {
    const [a, b] = onlar, [sa, sb, sr] = tekerler, u = uTek.value;
    u[0].x = a.rotation.y; u[0].y = sa.rotation.x;
    u[1].x = b.rotation.y; u[1].y = -sb.rotation.x;
    u[2].x = 0; u[2].y = sr.rotation.x;
    u[3].x = 0; u[3].y = -sr.rotation.x;
  };

  // çizimler: boya, ayrıntı (dış + lamba + iç), cam, tekerlek, plaka (+ direksiyon, eller, ön kollar, kafa)
  const boyaMesh = new THREE.Mesh(boya.geometri(), boyaM);
  boyaMesh.name = 'sedan_boya'; boyaMesh.castShadow = true; boyaMesh.receiveShadow = true;
  const birlesik = new Yigin();
  birlesik.ekleYigin(ayr); birlesik.ekleYigin(ic);
  const ayrMesh = new THREE.Mesh(birlesik.geometri(), ayrM);
  ayrMesh.name = 'sedan_ayrinti'; ayrMesh.castShadow = !mobil; ayrMesh.receiveShadow = true;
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
  camMesh.name = 'sedan_cam'; camMesh.renderOrder = 2; camMesh.castShadow = false; camMesh.receiveShadow = false;
  const plakaMesh = new THREE.Mesh(plakaGeo, plakaMalz(plakaYazi));
  plakaMesh.name = 'sedan_plaka'; plakaMesh.castShadow = false;
  grup.add(boyaMesh, ayrMesh, camMesh, plakaMesh);
  ortamBagla(boyaMesh, [[boyaM, 0.7], [ayrM, 1.0], [camM, 2.2], [tekerM, 1.0]]);

  const farlar = (gece) => lamba.guncelle({ far: gece ? 1 : 0, ic: !!gece });
  lamba.guncelle({});

  return {
    grup,
    tekerler,
    onlar,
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
    kollariGuncelle: icSon.kollariGuncelle,
    farNoktalari,
    stopNoktalari,
    surusAyar: { ...(bilgi?.surusAyar ?? SEDAN_SURUS), tekerYaricap: R_TEKER },
    renkAyarla(css) { if (css) boyaM.color.copy(C(css)); },
    plakaAyarla(yazi) {
      const temiz = String(yazi ?? plakaYazi).toUpperCase().trim().slice(0, 12) || plakaYazi;
      plakaMesh.material = plakaMalz(temiz);
    },
    lambalar(durum) { lamba.guncelle(durum); },
    farlar,
  };
}
