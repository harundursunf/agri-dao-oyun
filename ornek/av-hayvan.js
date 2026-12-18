// Av hayvanları: kızıl geyik (erkek boynuzlu, dişi boynuzsuz) ve yaban tavşanı. Kodla çizilir; her tür tek InstancedMesh (tek çizim).
// Bacak, baş, kulak ve kuyruk hareketi köşe gölgelendiricisinde (parça kimliği + eklem noktası köşe niteliği, adım evresi örnek
// niteliği): işlemcide iskelet yok. Davranış: otlama, yürüme, dikkat kesilme (baş kalkar, oyuncuya bakar), kaçma (geyik sürüce
// dörtnala, tavşan zikzak), saklanma (tavşan), yaralı kaçış, ölüm (yana devrilir). Algı: oyuncunun sesi (yürüme, koşma, çömelme)
// ve görünüşü (ayakta / çömelik / kulede / araçta), silah sesi. Vuruş denetimi: yerel uzayda kapsül + küre.
import * as THREE from './lib/three.module.js';
import { Biriktir, rastgele, ortamIsigi } from './av-agac.js';

const R = (h) => new THREE.Color(h);
const smo = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
const acıFark = (a, b) => Math.atan2(Math.sin(a - b), Math.cos(a - b));

// ---- köşe gölgelendiricisi: parça kimliğine göre eklem dönüşü ----
// aParca: 0 gövde · 1–4 üst bacak (ön sol, ön sağ, arka sol, arka sağ) · 5–8 alt bacak · 9 baş+boyun · 10 kuyruk · 11 boynuz · 12 kulak
// iHal: (adım evresi 0..1, adım genliği 0..1, baş eğimi (+ aşağı), baş dönüşü) · iEk: (yürüyüş 0 adım / 1 dörtnala / 2 sıçrama, boynuz, kuyruk kalkık, kulak dik)
const GLSL = `
attribute float aParca; attribute vec3 aPivot; attribute vec3 aDiz; attribute vec4 iHal; attribute vec4 iEk;
mat3 hDonX(float a) { float c = cos(a), s = sin(a); return mat3(1.0, 0.0, 0.0, 0.0, c, s, 0.0, -s, c); }
mat3 hDonY(float a) { float c = cos(a), s = sin(a); return mat3(c, 0.0, -s, 0.0, 1.0, 0.0, s, 0.0, c); }
void hayvanPoz(inout vec3 p, inout vec3 n) {
  float pr = aParca;
  if (pr < 0.5) return;
  if (pr < 8.5) {
    float b = mod(pr - 1.0, 4.0);
    bool alt = pr > 4.5, on = b < 1.5;
    float off, amp, dz;
    if (iEk.x < 0.5) { off = b < 0.5 ? 0.25 : b < 1.5 ? 0.75 : b < 2.5 ? 0.0 : 0.5; amp = 0.4; dz = 0.75; }
    else if (iEk.x < 1.5) { off = b < 0.5 ? 0.0 : b < 1.5 ? 0.09 : b < 2.5 ? 0.5 : 0.59; amp = 0.78; dz = 1.25; }
    else { off = on ? 0.0 : 0.5; amp = on ? 0.55 : 1.1; dz = 1.5; }
    float f = 6.2831853 * (iHal.x + off), g = iHal.y;
    float kalca = -sin(f) * amp * g;
    float diz = (on ? 1.0 : -1.0) * max(0.0, sin(f + 1.3)) * dz * g;
    if (alt) { mat3 Rd = hDonX(diz); p = aDiz + Rd * (p - aDiz); n = Rd * n; }
    mat3 Rk = hDonX(kalca); p = aPivot + Rk * (p - aPivot); n = Rk * n;
  } else if (pr < 9.5 || pr > 10.5) {
    if (pr > 10.5 && pr < 11.5 && iEk.y < 0.5) { p = aPivot; return; }
    if (pr > 11.5) { mat3 Rq = hDonX(-0.55 * (1.0 - iEk.w)); p = aDiz + Rq * (p - aDiz); n = Rq * n; }
    mat3 Rb = hDonY(iHal.w) * hDonX(iHal.z); p = aPivot + Rb * (p - aPivot); n = Rb * n;
  } else {
    mat3 Rt = hDonX(-iEk.z * 1.5); p = aPivot + Rt * (p - aPivot); n = Rt * n;
  }
}`;
function hayvanMalzemesi() {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.92, metalness: 0 });
  m.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\n' + GLSL)
      .replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\nvec3 hP = position; vec3 hN = normal; hayvanPoz(hP, hN); objectNormal = hN;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\ntransformed = hP;');
  };
  m.customProgramCacheKey = () => 'avHayvan1';
  return ortamIsigi(m, 1.2);
}

// ---- parçalı geometri kurucusu: her köşeye parça kimliği ve eklem noktaları ----
class HayvanAg {
  constructor() { this.B = new Biriktir(); this.parca = []; this.pivot = []; this.diz = []; }
  _isle(n0, pr, pv, dz) { const n = this.B.P.length / 3; for (let i = n0; i < n; i++) { this.parca.push(pr); this.pivot.push(...pv); this.diz.push(...(dz ?? pv)); } }
  // halkalar: [[x, y, z, rx, ry], ...] boyunca tüp; renkF(t: 0..1 boyunca, aci: halkada, x, y, z) → Color
  tup(halkalar, seg, renkF, pr = 0, pv = [0, 0, 0], dz = null, kapat = true) {
    const n0 = this.B.P.length / 3, H = halkalar.map((h) => new THREE.Vector3(h[0], h[1], h[2])), N = H.length;
    const ring = [];
    for (let i = 0; i < N; i++) {
      const T = (i === 0 ? H[1].clone().sub(H[0]) : i === N - 1 ? H[N - 1].clone().sub(H[N - 2]) : H[i + 1].clone().sub(H[i - 1])).normalize();
      let U = new THREE.Vector3(0, 1, 0); if (Math.abs(T.y) > 0.92) U.set(0, 0, 1);
      const S = new THREE.Vector3().crossVectors(T, U).normalize(); U = new THREE.Vector3().crossVectors(S, T).normalize();
      const r = [];
      for (let j = 0; j <= seg; j++) {
        const a = (j / seg) * Math.PI * 2, c = Math.cos(a), s = Math.sin(a);
        const p = H[i].clone().addScaledVector(S, c * halkalar[i][3]).addScaledVector(U, s * halkalar[i][4]);
        const nn = S.clone().multiplyScalar(c / Math.max(0.001, halkalar[i][3])).addScaledVector(U, s / Math.max(0.001, halkalar[i][4])).normalize();
        r.push({ p: [p.x, p.y, p.z], n: [nn.x, nn.y, nn.z], c: renkF(i / (N - 1), a, p.x, p.y, p.z).clone() });
      }
      ring.push(r);
    }
    for (let i = 0; i < N - 1; i++) for (let j = 0; j < seg; j++) {
      const a = ring[i][j], b = ring[i][j + 1], c = ring[i + 1][j + 1], d = ring[i + 1][j];
      this.B.ucgen(a.p, c.p, b.p, a.c, c.c, b.c, a.n, c.n, b.n); this.B.ucgen(a.p, d.p, c.p, a.c, d.c, c.c, a.n, d.n, c.n);
    }
    if (kapat) for (const [i, yon] of [[0, -1], [N - 1, 1]]) { // uç kapakları
      const m = H[i], T = (i === 0 ? H[1].clone().sub(H[0]) : H[N - 1].clone().sub(H[N - 2])).normalize().multiplyScalar(yon), nn = [T.x, T.y, T.z];
      for (let j = 0; j < seg; j++) {
        const a = ring[i][j], b = ring[i][j + 1];
        if (yon > 0) this.B.ucgen(b.p, a.p, [m.x, m.y, m.z], b.c, a.c, a.c, nn, nn, nn); else this.B.ucgen(a.p, b.p, [m.x, m.y, m.z], a.c, b.c, a.c, nn, nn, nn);
      }
    }
    this._isle(n0, pr, pv, dz);
  }
  geo(geo, renk, m, pr = 0, pv = [0, 0, 0], dz = null) { const n0 = this.B.P.length / 3; this.B.ekle(geo, renk, m); this._isle(n0, pr, pv, dz); }
  geometri() {
    const g = this.B.geometri();
    g.setAttribute('aParca', new THREE.Float32BufferAttribute(this.parca, 1));
    g.setAttribute('aPivot', new THREE.Float32BufferAttribute(this.pivot, 3));
    g.setAttribute('aDiz', new THREE.Float32BufferAttribute(this.diz, 3));
    return g;
  }
}

// ---- kızıl geyik (+z ileri, köken gövdenin altında yerde; omuz ~1,2 m) ----
const G = { sirt: R('#7b4b2b'), karin: R('#b89a74'), ayna: R('#e0cfac'), bacak: R('#4f3826'), toynak: R('#1d1a17'), yuz: R('#6a4630'), burun: R('#231d19'), boyun: R('#5a3a24'), boynuz: R('#d9c8a4'), boynuzDip: R('#5e4c38'), goz: R('#0c0a09'), kulakIc: R('#c9ad8e') };
function geyikGeometrisi(ayrinti = 1) {
  const A = new HayvanAg(), seg = ayrinti > 0.7 ? 12 : 8, r = rastgele(909);
  const renk = (alt, ust) => (t, a) => new THREE.Color().copy(alt).lerp(ust, smo(-0.35, 0.55, Math.sin(a))).multiplyScalar(0.95 + r() * 0.1);
  // gövde
  const govde = [[0, 1.13, -0.8, 0.05, 0.06], [0, 1.12, -0.75, 0.16, 0.19], [0, 1.11, -0.63, 0.23, 0.27], [0, 1.09, -0.43, 0.26, 0.31], [0, 1.06, -0.15, 0.27, 0.33], [0, 1.07, 0.15, 0.27, 0.35], [0, 1.11, 0.4, 0.25, 0.35], [0, 1.17, 0.57, 0.2, 0.3], [0, 1.25, 0.69, 0.13, 0.2], [0, 1.31, 0.74, 0.05, 0.06]];
  A.tup(govde, seg, (t, a, x, y, z) => {
    const c = renk(G.karin, G.sirt)(t, a);
    if (z < -0.55 && Math.sin(a) < 0.4) c.lerp(G.ayna, smo(-0.55, -0.72, z) * 0.9); // kuyruk aynası (açık renkli but lekesi)
    return c;
  });
  // boyun + baş (9): eklem boyun dibinde
  const BP = [0, 1.22, 0.6];
  A.tup([[0, 1.2, 0.58, 0.15, 0.2], [0, 1.44, 0.76, 0.12, 0.15], [0, 1.66, 0.88, 0.085, 0.1]], seg, renk(G.boyun, G.sirt), 9, BP);
  A.tup([[0, 1.75, 0.84, 0.07, 0.08], [0, 1.76, 0.92, 0.09, 0.1], [0, 1.73, 1.02, 0.08, 0.085], [0, 1.68, 1.12, 0.058, 0.062], [0, 1.635, 1.21, 0.04, 0.042], [0, 1.62, 1.245, 0.025, 0.026]], seg,
    (t, a) => new THREE.Color().copy(G.yuz).lerp(G.burun, smo(0.65, 0.95, t)).lerp(G.karin, (1 - smo(-0.9, -0.3, Math.sin(a))) * 0.35 * (1 - t)), 9, BP);
  for (const s of [-1, 1]) {
    A.geo(new THREE.SphereGeometry(0.018, 6, 4), G.goz, new THREE.Matrix4().setPosition(s * 0.072, 1.77, 1.0), 9, BP);
    // kulak (12): kulak dibinden dikleşir
    const kd = [s * 0.075, 1.83, 0.9], ku = [s * 0.17, 1.95, 0.86];
    A.tup([[...kd, 0.03, 0.018], [(kd[0] + ku[0]) / 2, (kd[1] + ku[1]) / 2, 0.875, 0.045, 0.022], [...ku, 0.012, 0.008]], 6, (t, a) => (Math.cos(a) * s > 0.2 ? G.kulakIc : G.yuz), 12, BP, kd, true);
  }
  // boynuz (11): erkekte; ana dal ve çatallar
  for (const s of [-1, 1]) {
    const yol = [[0.06, 1.85, 0.9], [0.13, 2.03, 0.86], [0.21, 2.27, 0.79], [0.27, 2.5, 0.73], [0.3, 2.68, 0.69]].map(([x, y, z]) => [s * x, y, z]);
    const yr = [0.032, 0.027, 0.022, 0.018, 0.012];
    const bc = (t) => new THREE.Color().copy(G.boynuzDip).lerp(G.boynuz, smo(0.1, 0.9, t));
    A.tup(yol.map((p, i) => [...p, yr[i], yr[i]]), 5, (t) => bc(t), 11, BP);
    for (const [i, uc, tr] of [[1, [0.2, 2.1, 1.07], 0.018], [2, [0.27, 2.43, 0.98], 0.015], [4, [0.36, 2.86, 0.77], 0.011], [4, [0.25, 2.84, 0.62], 0.011], [3, [0.36, 2.6, 0.84], 0.012]]) {
      const b = yol[i]; A.tup([[...b, tr, tr], [s * uc[0], uc[1], uc[2], 0.005, 0.005]], 4, (t) => bc(0.4 + t * 0.6), 11, BP, null, false);
    }
  }
  // bacaklar: üst (1–4), alt (5–8); alt bacağın dizi aDiz
  const bacak = (i, kalca, diz, ayak, ruUst, ruAlt) => {
    const [kx, ky, kz] = kalca, [dx, dy, dz] = diz, [ax, ay, az] = ayak;
    A.tup([[kx, ky + 0.12, kz, ruUst * 1.25, ruUst * 1.5], [kx, ky, kz, ruUst, ruUst * 1.2], [(kx + dx) / 2, (ky + dy) / 2, (kz + dz) / 2, ruUst * 0.75, ruUst * 0.85], [dx, dy, dz, ruAlt * 1.3, ruAlt * 1.4]], seg > 8 ? 8 : 6,
      (t, a) => new THREE.Color().copy(G.sirt).lerp(G.bacak, smo(0.2, 0.9, t)).lerp(G.karin, (1 - smo(-1, 0, Math.cos(a) * (kx > 0 ? -1 : 1))) * 0.25), 1 + i, kalca);
    A.tup([[dx, dy, dz, ruAlt * 1.2, ruAlt * 1.3], [ax, ay + 0.1, az, ruAlt * 0.85, ruAlt * 0.9], [ax, ay + 0.05, az + 0.01, ruAlt, ruAlt * 1.05], [ax, ay, az + 0.03, ruAlt * 0.9, ruAlt * 0.6]], 6,
      (t) => new THREE.Color().copy(G.bacak).lerp(G.toynak, smo(0.55, 0.75, t)), 5 + i, kalca, diz);
  };
  bacak(0, [-0.15, 1.02, 0.5], [-0.15, 0.52, 0.55], [-0.15, 0.0, 0.53], 0.075, 0.035);
  bacak(1, [0.15, 1.02, 0.5], [0.15, 0.52, 0.55], [0.15, 0.0, 0.53], 0.075, 0.035);
  bacak(2, [-0.15, 1.06, -0.52], [-0.14, 0.5, -0.66], [-0.14, 0.0, -0.56], 0.11, 0.035);
  bacak(3, [0.15, 1.06, -0.52], [0.14, 0.5, -0.66], [0.14, 0.0, -0.56], 0.11, 0.035);
  // kuyruk (10)
  A.tup([[0, 1.13, -0.79, 0.04, 0.03], [0, 1.06, -0.84, 0.035, 0.025], [0, 0.99, -0.86, 0.015, 0.012]], 6, () => G.ayna, 10, [0, 1.13, -0.79]);
  return A.geometri();
}

// ---- yaban tavşanı (oturuş pozu, +z ileri, ~0,5 m) ----
const T = { sirt: R('#866e52'), karin: R('#d6cbb5'), kulak: R('#7b664d'), kulakUc: R('#191715'), goz: R('#120d08'), kuyruk: R('#ece6da'), ayak: R('#9c8667') };
function tavsanGeometrisi(ayrinti = 1) {
  const A = new HayvanAg(), seg = ayrinti > 0.7 ? 10 : 7, r = rastgele(919);
  const ren = (t, a) => new THREE.Color().copy(T.karin).lerp(T.sirt, smo(-0.4, 0.4, Math.sin(a))).multiplyScalar(0.9 + r() * 0.2);
  A.tup([[0, 0.15, -0.2, 0.04, 0.04], [0, 0.16, -0.17, 0.1, 0.11], [0, 0.17, -0.11, 0.125, 0.135], [0, 0.19, -0.02, 0.12, 0.13], [0, 0.21, 0.06, 0.1, 0.11], [0, 0.24, 0.11, 0.075, 0.08], [0, 0.26, 0.14, 0.04, 0.045]], seg, ren);
  const BP = [0, 0.25, 0.11];
  A.tup([[0, 0.29, 0.11, 0.045, 0.05], [0, 0.3, 0.15, 0.06, 0.062], [0, 0.29, 0.2, 0.048, 0.05], [0, 0.275, 0.24, 0.025, 0.028]], seg, (t, a) => new THREE.Color().copy(T.sirt).lerp(T.karin, (1 - smo(-0.8, 0, Math.sin(a))) * 0.5), 9, BP);
  for (const s of [-1, 1]) {
    A.geo(new THREE.SphereGeometry(0.011, 6, 4), T.goz, new THREE.Matrix4().setPosition(s * 0.045, 0.31, 0.18), 9, BP);
    const kd = [s * 0.022, 0.345, 0.14];
    A.tup([[...kd, 0.016, 0.01], [s * 0.035, 0.43, 0.115, 0.022, 0.009], [s * 0.045, 0.5, 0.095, 0.016, 0.007], [s * 0.05, 0.53, 0.09, 0.004, 0.003]], 5, (t) => (t > 0.78 ? T.kulakUc : T.kulak), 12, BP, kd);
  }
  const bacak = (i, kalca, diz, ayak, ru, ayakUzun = 0) => {
    const [kx, ky, kz] = kalca, [dx, dy, dz] = diz, [ax, ay, az] = ayak;
    A.tup([[kx, ky + 0.03, kz, ru * 1.2, ru * 1.3], [(kx + dx) / 2, (ky + dy) / 2, (kz + dz) / 2, ru, ru * 1.1], [dx, dy, dz, ru * 0.55, ru * 0.6]], 6, ren, 1 + i, kalca);
    const uc = [ax, ay, az + ayakUzun];
    A.tup([[dx, dy, dz, ru * 0.5, ru * 0.5], [ax, ay + 0.012, az, ru * 0.42, ru * 0.3], [uc[0], uc[1] + 0.01, uc[2], ru * 0.35, ru * 0.25]], 5, () => T.ayak, 5 + i, kalca, diz);
  };
  bacak(0, [-0.04, 0.15, 0.08], [-0.04, 0.07, 0.1], [-0.04, 0.0, 0.11], 0.022, 0.03);
  bacak(1, [0.04, 0.15, 0.08], [0.04, 0.07, 0.1], [0.04, 0.0, 0.11], 0.022, 0.03);
  bacak(2, [-0.075, 0.15, -0.1], [-0.08, 0.05, -0.05], [-0.08, 0.0, -0.13], 0.055, 0.15);
  bacak(3, [0.075, 0.15, -0.1], [0.08, 0.05, -0.05], [0.08, 0.0, -0.13], 0.055, 0.15);
  A.geo(new THREE.SphereGeometry(0.035, 7, 5), T.kuyruk, new THREE.Matrix4().setPosition(0, 0.17, -0.2), 10, [0, 0.17, -0.19]);
  return A.geometri();
}

// ---- tür bilgileri ----
const TUR = {
  geyik: { ad: 'Geyik', govdeY: 1.07, yariEn: 0.27, yurume: 1.1, kosu: 12.5, isitme: 1.0, gorme: 1.0, panik: 20, adimBoy: 1.15, dortnalaBoy: 4.6, kafaY: 1.75, kafaZ: 1.05 },
  tavsan: { ad: 'Tavşan', govdeY: 0.18, yariEn: 0.11, yurume: 1.4, kosu: 10.5, isitme: 0.5, gorme: 0.35, panik: 7, adimBoy: 0.55, dortnalaBoy: 1.9, kafaY: 0.3, kafaZ: 0.18 },
};

// saha: { icinde(x,z), zeminY(x,z), engelVar(x,z,r), suMu(x,z), rastgeleNokta(tur, r) → [x,z] | null, mesafe kontrolü }
// ayak basışları (yerel x, z; +z ileri), yürüyüşe göre adım evresi kaymaları (gölgelendiricideki bacak evreleriyle aynı)
const GEYIK_AYAK = [[-0.15, 0.53], [0.15, 0.53], [-0.14, -0.56], [0.14, -0.56]];
const ADIM_KAYMA = [[0.25, 0.75, 0.0, 0.5], [0.0, 0.09, 0.5, 0.59]];
export function hayvanlarKur({ sahne, saha, mobil = false, ses = null, izBirak = null }) {
  const ayr = mobil ? 0.6 : 1;
  const malz = hayvanMalzemesi();
  const KAP = { geyik: mobil ? 10 : 16, tavsan: mobil ? 10 : 18 };
  const HEDEF = { geyik: mobil ? 8 : 12, tavsan: mobil ? 8 : 14 };
  const grup = new THREE.Group(); grup.name = 'av_hayvanlar';
  const meshler = {};
  for (const [tur, geo] of [['geyik', geyikGeometrisi(ayr)], ['tavsan', tavsanGeometrisi(ayr)]]) {
    const m = new THREE.InstancedMesh(geo, malz, KAP[tur]);
    m.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(KAP[tur] * 3).fill(1), 3);
    const iHal = new THREE.InstancedBufferAttribute(new Float32Array(KAP[tur] * 4), 4), iEk = new THREE.InstancedBufferAttribute(new Float32Array(KAP[tur] * 4), 4);
    iHal.setUsage(THREE.DynamicDrawUsage); iEk.setUsage(THREE.DynamicDrawUsage); m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    geo.setAttribute('iHal', iHal); geo.setAttribute('iEk', iEk);
    m.count = 0; m.frustumCulled = false; m.castShadow = !mobil; m.receiveShadow = true; m.name = 'av_' + tur;
    grup.add(m); meshler[tur] = { m, iHal, iEk };
  }
  sahne.add(grup);

  const liste = []; // canlı + ölü (toplanmamış) hayvanlar
  const suruler = [];
  let kimlik = 1;
  const rnd = Math.random;

  function hayvanEkle(tur, x, z, suru = null, erkek = false) {
    const h = {
      id: kimlik++, tur, T: TUR[tur], x, z, y: saha.zeminY(x, z), yon: rnd() * 6.283, hiz: 0, hedefHiz: 0, durum: 'otla', sure: 2 + rnd() * 6,
      faz: rnd(), genlik: 0, bas: 0.9, basDon: 0, kuyruk: 0, kulak: 0.4, uyari: 0, suru, erkek, olu: false, dusme: 0, yarali: 0,
      hedefX: x, hedefZ: z, zikzak: 0, tazelik: 0, renk: 0.9 + rnd() * 0.2, egim: 0, ziplaY: 0, havlama: 0, kacYon: 0, kacSure: 0, olumMesafe: 0,
    };
    liste.push(h); if (suru) suru.uyeler.push(h);
    return h;
  }
  function suruKur(x, z, n) {
    const s = { x, z, uyeler: [], kacYon: null, kacT: 0, hedefX: x, hedefZ: z, sure: 0 };
    suruler.push(s);
    const erkekVar = rnd() < 0.6;
    for (let i = 0; i < n; i++) {
      const a = rnd() * 6.283, d = 2 + rnd() * 9;
      let px = x + Math.cos(a) * d, pz = z + Math.sin(a) * d;
      if (!saha.icinde(px, pz) || saha.engelVar(px, pz, 0.8)) { px = x; pz = z; }
      hayvanEkle('geyik', px, pz, s, erkekVar && i === 0);
    }
    return s;
  }
  function doldur(oyuncu, ilk = false) {
    const say = (tur) => liste.filter((h) => h.tur === tur && !h.olu).length;
    const uzakNokta = (tur, enAz) => {
      for (let k = 0; k < 40; k++) {
        const p = saha.rastgeleNokta(tur); if (!p) continue;
        const dx = p[0] - oyuncu.x, dz = p[1] - oyuncu.z, d = Math.hypot(dx, dz);
        if (d < enAz) continue;
        if (!ilk && d < 320 && (dx * oyuncu.fx + dz * oyuncu.fz) / d > 0.2) continue; // görüş alanında belirmesin
        return p;
      }
      return null;
    };
    let g = say('geyik');
    while (g < HEDEF.geyik && liste.filter((h) => h.tur === 'geyik').length < KAP.geyik - 1) {
      const p = uzakNokta('geyik', ilk ? 110 : 230); if (!p) break;
      const n = Math.min(KAP.geyik - liste.filter((h) => h.tur === 'geyik').length, 2 + Math.floor(rnd() * 3)); if (n <= 0) break;
      suruKur(p[0], p[1], n); g += n;
      if (!ilk) break; // sonradan tek tek gelsin
    }
    let t = say('tavsan');
    while (t < HEDEF.tavsan && liste.filter((h) => h.tur === 'tavsan').length < KAP.tavsan) {
      const p = uzakNokta('tavsan', ilk ? 45 : 120); if (!p) break;
      hayvanEkle('tavsan', p[0], p[1]); t++;
      if (!ilk) break;
    }
  }
  function sil(h) {
    const i = liste.indexOf(h); if (i >= 0) liste.splice(i, 1);
    if (h.suru) { const j = h.suru.uyeler.indexOf(h); if (j >= 0) h.suru.uyeler.splice(j, 1); if (!h.suru.uyeler.length) suruler.splice(suruler.indexOf(h.suru), 1); }
  }

  // ---- davranış ----
  function kacisBaslat(h, ox, oz, siddet = 1) {
    if (h.olu) return;
    const uzak = Math.atan2(h.x - ox, h.z - oz);
    if (h.suru) {
      const s = h.suru;
      if (s.kacT <= 0) { s.kacYon = uzak + (rnd() - 0.5) * 0.7; s.kacT = 6 + rnd() * 4; }
      for (const u of s.uyeler) if (!u.olu && u.durum !== 'yarali') { u.durum = 'kac'; u.sure = s.kacT; u.uyari = 1.2; u.kacYon = s.kacYon + (rnd() - 0.5) * 0.4; }
    } else if (h.durum !== 'kac') {
      h.durum = 'kac'; h.sure = (h.tur === 'tavsan' ? 2.2 : 6) + rnd() * 2.5 * siddet; h.kacYon = uzak + (rnd() - 0.5) * 0.6; h.uyari = 1.2; h.zikzak = 0;
    }
  }
  function silahSesi(x, z) {
    for (const h of liste) {
      if (h.olu) continue;
      const d = Math.hypot(h.x - x, h.z - z);
      if (h.tur === 'geyik' ? d < 340 : d < 90) kacisBaslat(h, x, z, 1.2);
      else h.uyari = Math.max(h.uyari, 0.7);
    }
  }
  const _ac = new Map(); // ses: geyik havlaması sınırı
  const silinecek = [];
  function guncelle(dt, oyuncu) {
    for (const h of silinecek.splice(0)) sil(h);
    for (const s of suruler) if (s.kacT > 0) s.kacT -= dt;
    for (const h of liste) {
      const T0 = h.T;
      if (h.olu) {
        h.dusme = Math.min(1, h.dusme + dt * 1.8); h.genlik *= Math.exp(-6 * dt); h.oluSure = (h.oluSure ?? 0) + dt;
        if (h.oluSure > 420 && Math.hypot(oyuncu.x - h.x, oyuncu.z - h.z) > 150) silinecek.push(h); // 7 dk toplanmayan av kalkar (yeni hayvana yer açılsın)
        continue;
      }
      const dx = oyuncu.x - h.x, dz = oyuncu.z - h.z, d = Math.hypot(dx, dz);
      // algı (kaçmıyorsa)
      if (h.durum !== 'kac' && h.durum !== 'yarali') {
        const sesR = oyuncu.gurultu * T0.isitme, gorR = oyuncu.siluet * T0.gorme;
        let art = 0;
        if (d < sesR) art += 1.7 * (1 - d / sesR) + 0.25;
        if (d < gorR && (oyuncu.hareketli || d < gorR * 0.45)) art += 1.1 * (1 - d / gorR);
        if (h.durum === 'saklan') art *= 0.45; // saklanan tavşan yakına kadar kıpırdamaz
        h.uyari = art > 0 ? h.uyari + art * dt : Math.max(0, h.uyari - dt * 0.07);
        if (d < T0.panik * (oyuncu.comel ? 0.6 : 1) || h.uyari > 1) kacisBaslat(h, oyuncu.x, oyuncu.z);
        else if (h.uyari > 0.32 && h.durum !== 'dikkat') { h.durum = 'dikkat'; h.sure = 3 + rnd() * 3; }
        if (h.durum === 'dikkat' && h.tur === 'geyik' && h.uyari > 0.62 && h.havlama <= 0) { // alarm havlaması (sürüyü uyarır)
          h.havlama = 6 + rnd() * 6; ses?.geyikHavla?.(d);
          if (h.suru) for (const u of h.suru.uyeler) if (u !== h && !u.olu) u.uyari = Math.max(u.uyari, 0.5);
        }
      }
      h.havlama -= dt; h.sure -= dt;
      let hedefYon = h.yon, hedefHiz = 0, hedefBas = 0.1, hedefKulak = 0.4, hedefKuyruk = 0, basDon = 0;
      switch (h.durum) {
        case 'otla': {
          hedefBas = h.tur === 'geyik' ? 1.15 : 0.35; hedefKulak = 0.2;
          if (h.sure <= 0) { // yürüyüşe geç: sürü hedefi ya da yakın rastgele nokta
            const s = h.suru, a = rnd() * 6.283, r0 = h.tur === 'geyik' ? 6 + rnd() * 18 : 2 + rnd() * 8;
            let bx = h.x, bz = h.z;
            if (s) { if (s.sure <= 0) { const p = saha.rastgeleNokta('geyik', s.x, s.z, 70); if (p) { s.hedefX = p[0]; s.hedefZ = p[1]; } s.sure = 25 + rnd() * 30; } bx = s.hedefX; bz = s.hedefZ; }
            h.hedefX = bx + Math.cos(a) * r0; h.hedefZ = bz + Math.sin(a) * r0;
            if (!saha.icinde(h.hedefX, h.hedefZ)) { h.hedefX = h.x - Math.cos(a) * r0; h.hedefZ = h.z - Math.sin(a) * r0; }
            h.durum = 'yuru'; h.sure = 6 + rnd() * 10;
          }
          break;
        }
        case 'yuru': {
          const hx = h.hedefX - h.x, hz = h.hedefZ - h.z, hd = Math.hypot(hx, hz);
          hedefYon = Math.atan2(hx, hz); hedefHiz = T0.yurume * (h.tur === 'tavsan' ? (Math.sin(h.tazelik * 2.1) > 0.2 ? 1 : 0) : 1);
          hedefBas = h.tur === 'geyik' ? 0.25 : 0.2;
          if (hd < 1.2 || h.sure <= 0) { h.durum = 'otla'; h.sure = (h.tur === 'geyik' ? 5 : 3) + rnd() * 10; }
          break;
        }
        case 'dikkat': {
          hedefBas = -0.25; hedefKulak = 1; hedefKuyruk = h.tur === 'geyik' ? 0.3 : 0;
          basDon = Math.max(-1.1, Math.min(1.1, acıFark(Math.atan2(dx, dz), h.yon)));
          if (Math.abs(basDon) > 1.0) hedefYon = Math.atan2(dx, dz); // gövdeyi biraz çevir
          if (h.sure <= 0 && h.uyari < 0.2) { h.durum = 'otla'; h.sure = 3 + rnd() * 5; }
          else if (h.sure <= 0) h.sure = 1.5;
          break;
        }
        case 'kac': case 'yarali': {
          const yarali = h.durum === 'yarali';
          if (h.tur === 'tavsan' && !yarali) { h.zikzak -= dt; if (h.zikzak <= 0) { h.kacYon += (rnd() - 0.5) * 1.6; h.zikzak = 0.35 + rnd() * 0.5; } }
          const uzak = Math.atan2(-dx, -dz);
          if (d < 60 && Math.abs(acıFark(h.kacYon, uzak)) > 1.4) h.kacYon = uzak + (rnd() - 0.5) * 0.8; // oyuncuya doğru koşmasın
          hedefYon = h.kacYon; hedefHiz = T0.kosu * (yarali ? 0.8 : 1) * (h.sure < 2 && h.tur === 'geyik' ? 0.45 : 1);
          hedefBas = -0.15; hedefKulak = 0.7; hedefKuyruk = 1;
          if (yarali && h.sure <= 0) { olumBaslat(h); break; }
          if (h.sure <= 0) {
            if (h.tur === 'tavsan') { h.durum = 'saklan'; h.sure = 10 + rnd() * 12; h.uyari = 0.3; }
            else { h.durum = 'dikkat'; h.sure = 4 + rnd() * 4; h.uyari = 0.55; if (h.suru) { h.suru.x = h.x; h.suru.z = h.z; h.suru.hedefX = h.x; h.suru.hedefZ = h.z; } }
          }
          break;
        }
        case 'saklan': {
          hedefBas = 0.05; hedefKulak = 0;
          if (h.sure <= 0) { h.durum = 'otla'; h.sure = 2 + rnd() * 4; }
          break;
        }
      }
      // sürü üyesi yürürken başkalarından ayrılmasın
      if (h.suru && h.durum === 'yuru') { const s = h.suru; if (Math.hypot(h.x - s.hedefX, h.z - s.hedefZ) > 45) { h.hedefX = s.hedefX; h.hedefZ = s.hedefZ; } }
      // engel ve sınır: ileriye bak, ağaç ya da su varsa yön değiştir; sınır dışında merkeze dön
      if (hedefHiz > 0.05) {
        const ileri = Math.max(1.6, h.hiz * 0.45), ix = h.x + Math.sin(hedefYon) * ileri, iz = h.z + Math.cos(hedefYon) * ileri;
        if (!saha.icinde(ix, iz)) { const m = saha.merkezYakin?.(h.x, h.z) ?? saha.merkez; hedefYon = Math.atan2(m.x - h.x, m.z - h.z) + (rnd() - 0.5) * 0.5; if (h.durum === 'kac') h.kacYon = hedefYon; }
        else if (saha.engelVar(ix, iz, h.tur === 'geyik' ? 0.7 : 0.25) || saha.suMu(ix, iz)) {
          const sol = saha.engelVar(h.x + Math.sin(hedefYon + 0.8) * ileri, h.z + Math.cos(hedefYon + 0.8) * ileri, 0.6);
          hedefYon += sol ? -0.9 : 0.9; if (h.durum === 'kac') h.kacYon = hedefYon;
        }
      }
      // hareket
      const donHiz = h.durum === 'kac' ? 3.2 : 1.6;
      h.yon += Math.max(-donHiz * dt, Math.min(donHiz * dt, acıFark(hedefYon, h.yon)));
      h.hiz += (hedefHiz - h.hiz) * Math.min(1, dt * (hedefHiz > h.hiz ? 2.6 : 3.5));
      if (h.hiz > 0.02) {
        const nx = h.x + Math.sin(h.yon) * h.hiz * dt, nz = h.z + Math.cos(h.yon) * h.hiz * dt;
        if (!saha.engelVar(nx, nz, h.tur === 'geyik' ? 0.45 : 0.15)) { h.x = nx; h.z = nz; }
        else { h.hiz *= 0.3; h.yon += 0.6; }
      }
      h.tazelik += dt;
      // yürüyüş evresi ve genlik
      const gal = h.tur === 'tavsan' ? 2 : h.hiz > 4.2 ? 1 : 0;
      h.yuruyus = gal;
      const boy = gal === 0 ? T0.adimBoy : T0.dortnalaBoy;
      const fazOnce = h.faz;
      h.faz = (h.faz + dt * Math.max(h.hiz / boy, h.hiz > 0.05 ? 0.6 : 0)) % 1;
      // ayak izleri: yere basan her ayak (oyuncunun 350 m yakınında)
      if (izBirak && h.hiz > 0.15 && d < 350) {
        const c = Math.cos(h.yon), s = Math.sin(h.yon), dunya = (lx, lz) => [h.x + lx * c + lz * s, h.z - lx * s + lz * c];
        if (h.tur === 'geyik') {
          const olc = h.erkek ? 1.06 : 0.95, K = ADIM_KAYMA[gal === 1 ? 1 : 0];
          for (let k = 0; k < 4; k++) {
            const a = (fazOnce + K[k]) % 1, b = (h.faz + K[k]) % 1; if (b >= a) continue; // bu ayak yere bastı
            const [px, pz] = dunya(GEYIK_AYAK[k][0] * olc, GEYIK_AYAK[k][1] * olc + (gal === 1 ? 0.25 : 0.08));
            izBirak('toynak', px, pz, h.yon, 0.1, 0.13, saha.zeminSesi?.(px, pz) ?? 'cim');
          }
        } else if ((fazOnce < 0.5 && h.faz >= 0.5) || h.faz < fazOnce) { // tavşan sıçrayıp kondu: "Y" kümesi
          const zt = saha.zeminSesi?.(h.x, h.z) ?? 'cim';
          for (const [lx, lz, en, by] of [[-0.075, 0.14, 0.055, 0.15], [0.075, 0.14, 0.055, 0.15], [-0.02, -0.06, 0.04, 0.05], [0.015, -0.17, 0.04, 0.05]]) {
            const [px, pz] = dunya(lx, lz); izBirak('pati', px, pz, h.yon, en, by, zt);
          }
        }
      }
      h.genlik += ((h.hiz > 0.08 ? Math.min(1, 0.35 + h.hiz / (gal ? 6 : 1.2)) : 0) - h.genlik) * Math.min(1, dt * 6);
      h.bas += (hedefBas - h.bas) * Math.min(1, dt * 3.2);
      h.basDon += (basDon - h.basDon) * Math.min(1, dt * 4);
      h.kulak += (hedefKulak - h.kulak) * Math.min(1, dt * 5);
      h.kuyruk += (hedefKuyruk - h.kuyruk) * Math.min(1, dt * 5);
      h.y = saha.zeminY(h.x, h.z);
      // yokuş eğimi
      const fx = Math.sin(h.yon), fz = Math.cos(h.yon);
      h.egim = Math.atan2(saha.zeminY(h.x + fx, h.z + fz) - saha.zeminY(h.x - fx, h.z - fz), 2);
      if (h.durum === 'kac' && h.tur === 'geyik' && h.hiz > 6 && d < 70) { // yakında dörtnala toynak sesi
        h.toynakT = (h.toynakT ?? 0) - dt; if (h.toynakT <= 0) { h.toynakT = 0.36; ses?.toynak?.(d); }
      }
    }
  }
  function olumBaslat(h) {
    h.olu = true; h.durum = 'olu'; h.hiz = 0; h.dusme = 0; h.kuyruk = 0;
    if (h.suru) for (const u of h.suru.uyeler) if (u !== h && !u.olu) kacisBaslat(u, h.x - Math.sin(h.yon) * 5, h.z - Math.cos(h.yon) * 5);
  }

  // ---- çizim: örnek matrisleri ve nitelikleri ----
  const _m = new THREE.Matrix4(), _m2 = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _p = new THREE.Vector3(), _s = new THREE.Vector3(1, 1, 1);
  function yaz() {
    const say = { geyik: 0, tavsan: 0 };
    for (const h of liste) {
      const M = meshler[h.tur], i = say[h.tur]++;
      if (i >= KAP[h.tur]) continue;
      const T0 = h.T, olcek = h.tur === 'tavsan' ? 1.25 : (h.erkek ? 1.06 : 0.95);
      // gövde salınımı: dörtnala/sıçrama yukarı-aşağı ve öne-arkaya
      let ek = 0, ekEgim = 0;
      if (h.yuruyus === 1) { const s = Math.sin(h.faz * 6.283); ek = Math.abs(s) * 0.14 * h.genlik; ekEgim = s * 0.1 * h.genlik; }
      else if (h.yuruyus === 2 && h.hiz > 0.1) { const s = Math.sin(h.faz * 6.283 + 0.6); ek = Math.max(0, s) * (0.06 + h.hiz * 0.012) * h.genlik; ekEgim = -s * 0.22 * h.genlik; }
      _q.setFromEuler(_e.set(-(h.egim * 0.8) - ekEgim, h.yon, 0, 'YXZ'));
      _m.compose(_p.set(h.x, h.y + ek, h.z), _q, _s.setScalar(olcek));
      if (h.dusme > 0) { // yana devrilme: gövde merkezi etrafında, yere yaslanana dek alçal
        const t = h.dusme * h.dusme * (3 - 2 * h.dusme), c = T0.govdeY, w = T0.yariEn;
        _m2.makeTranslation(0, c + (w - c) * t, 0).multiply(new THREE.Matrix4().makeRotationZ(t * Math.PI / 2 * (h.id % 2 ? 1 : -1))).multiply(new THREE.Matrix4().makeTranslation(0, -c, 0));
        _m.multiply(_m2);
      }
      M.m.setMatrixAt(i, _m);
      const kh = M.iHal.array, ke = M.iEk.array;
      kh[i * 4] = h.faz; kh[i * 4 + 1] = h.olu ? h.genlik * 0.3 : h.genlik; kh[i * 4 + 2] = h.olu ? 0.6 * h.dusme : h.bas; kh[i * 4 + 3] = h.basDon;
      ke[i * 4] = h.yuruyus ?? 0; ke[i * 4 + 1] = h.erkek ? 1 : 0; ke[i * 4 + 2] = h.kuyruk; ke[i * 4 + 3] = h.kulak;
      const ic = M.m.instanceColor.array, kis = kisTonu; ic[i * 3] = h.renk * kis[0]; ic[i * 3 + 1] = h.renk * kis[1]; ic[i * 3 + 2] = h.renk * kis[2];
    }
    for (const tur of ['geyik', 'tavsan']) {
      const M = meshler[tur]; M.m.count = Math.min(KAP[tur], say[tur]);
      M.m.instanceMatrix.needsUpdate = true; M.iHal.needsUpdate = true; M.iEk.needsUpdate = true; M.m.instanceColor.needsUpdate = true;
    }
  }
  let kisTonu = [1, 1, 1];

  // ---- vuruş: ışın (o, d birim) → en yakın isabet { h, t, bolge } ----
  const _o = new THREE.Vector3(), _d = new THREE.Vector3();
  function kapsul(ox, oy, oz, dx, dy, dz, ax, ay, az, bx, by, bz, r) { // ışın–kapsül (örnekleme ile; kısa mesafe için yeterli)
    const ux = bx - ax, uy = by - ay, uz = bz - az, L2 = ux * ux + uy * uy + uz * uz;
    let en = Infinity;
    // ışının kapsül eksenine en yakın noktası: iki doğru arası
    const wx = ox - ax, wy = oy - ay, wz = oz - az;
    const a = dx * dx + dy * dy + dz * dz, b = dx * ux + dy * uy + dz * uz, c = L2, dd = dx * wx + dy * wy + dz * wz, e = ux * wx + uy * wy + uz * wz;
    const den = a * c - b * b;
    let sc = den > 1e-9 ? (b * e - c * dd) / den : 0, tc = den > 1e-9 ? (a * e - b * dd) / den : 0;
    tc = Math.min(1, Math.max(0, tc));
    sc = Math.max(0, (b * tc - dd) / a);
    const px = ox + dx * sc - (ax + ux * tc), py = oy + dy * sc - (ay + uy * tc), pz = oz + dz * sc - (az + uz * tc);
    if (px * px + py * py + pz * pz <= r * r) en = Math.max(0, sc - r * 0.5);
    return en;
  }
  function kure(ox, oy, oz, dx, dy, dz, cx, cy, cz, r) {
    const lx = cx - ox, ly = cy - oy, lz = cz - oz, tca = lx * dx + ly * dy + lz * dz; if (tca < 0) return Infinity;
    const d2 = lx * lx + ly * ly + lz * lz - tca * tca; if (d2 > r * r) return Infinity;
    return tca - Math.sqrt(r * r - d2);
  }
  function vur(o, d, maxT) {
    let en = null;
    for (const h of liste) {
      if (h.olu) continue;
      const vx = h.x - o.x, vz = h.z - o.z; if (vx * vx + vz * vz > (maxT + 3) * (maxT + 3)) continue;
      // yerel uzay: öteleme + yön (eğim yok sayılır)
      const c = Math.cos(-h.yon), s = Math.sin(-h.yon), olcek = h.tur === 'tavsan' ? 1.25 : (h.erkek ? 1.06 : 0.95);
      const ox = ((o.x - h.x) * c + (o.z - h.z) * s) / olcek, oz = (-(o.x - h.x) * s + (o.z - h.z) * c) / olcek, oy = (o.y - h.y) / olcek;
      const dx = d.x * c + d.z * s, dz = -d.x * s + d.z * c, dy = d.y;
      let t, bolge = 'govde';
      if (h.tur === 'geyik') {
        t = kapsul(ox, oy, oz, dx, dy, dz, 0, 1.08, -0.55, 0, 1.1, 0.5, 0.3);
        const tb = kure(ox, oy, oz, dx, dy, dz, 0, 1.72, 1.02, 0.15), tn = kapsul(ox, oy, oz, dx, dy, dz, 0, 1.25, 0.62, 0, 1.62, 0.88, 0.12);
        if (tb < t) { t = tb; bolge = 'bas'; }
        if (tn < t) { t = tn; bolge = 'boyun'; }
      } else {
        t = kapsul(ox, oy, oz, dx, dy, dz, 0, 0.18, -0.15, 0, 0.21, 0.1, 0.12);
        const tb = kure(ox, oy, oz, dx, dy, dz, 0, 0.3, 0.17, 0.065); if (tb < t) { t = tb; bolge = 'bas'; }
      }
      if (!Number.isFinite(t)) continue;
      // yerel isabet noktası (+z ileri): rapor çizimi ve bölge (gövdede: göğüs/kalp-akciğer, omuz, sırt, karın, but)
      const lp = [ox + dx * (t + 0.05), oy + dy * (t + 0.05), oz + dz * (t + 0.05)];
      if (bolge === 'govde') {
        if (h.tur === 'geyik') bolge = lp[1] > 1.3 ? 'sirt' : lp[2] > 0.55 ? 'omuz' : lp[2] > 0.1 ? 'kalp' : lp[2] > -0.28 ? 'karin' : 'arka';
        else bolge = lp[2] > -0.02 ? 'on' : 'arka';
      }
      t *= olcek;
      if (t <= maxT && (!en || t < en.t)) en = { h, t, bolge, lp };
    }
    return en;
  }
  // isabet uygula. Geyik: baş, boyun, kalp-akciğer, omuz, sırt (omurga) → düşer; karın → uzun kaçar, but → kısa kaçar, sonra düşer.
  // Vuruş bilgisi (h.vurus) raporda ve satışta: bölge, yerel nokta(lar), uzaklık, silah
  function isabet(sonuc, mesafe, silah = 'tufek') {
    const h = sonuc.h;
    h.olumMesafe = mesafe;
    h.vurus = { bolge: sonuc.bolge, noktalar: [sonuc.lp], mesafe, silah, saçma: 0 };
    if (h.tur === 'geyik' && (sonuc.bolge === 'karin' || sonuc.bolge === 'arka')) {
      const karin = sonuc.bolge === 'karin';
      h.durum = 'yarali'; h.sure = karin ? 7 + rnd() * 4 : 3.5 + rnd() * 3; h.kacYon = h.yon + (rnd() - 0.5) * 1.2; h.yarali = 1;
      if (h.suru) for (const u of h.suru.uyeler) if (u !== h && !u.olu) kacisBaslat(u, h.x - Math.sin(h.yon) * 8, h.z - Math.cos(h.yon) * 8);
      return 'yarali';
    }
    olumBaslat(h);
    return 'oldu';
  }

  // saçma (çifte): her hayvana değen saçma taneleri. Tavşan 2+ tanede düşer (1 tanede yarı yarıya); geyiği saçma düşürmez, ürkütür
  function isabetSacma(h, taneler, mesafe) {
    if (h.olu) return 'yok';
    if (h.tur === 'geyik') { kacisBaslat(h, h.x - Math.sin(h.yon) * 10, h.z - Math.cos(h.yon) * 10, 1.3); return 'urktu'; }
    if (taneler.length >= 2 || rnd() < 0.5) {
      h.olumMesafe = mesafe;
      h.vurus = { bolge: 'sacma', noktalar: taneler.map((q) => q.lp), mesafe, silah: 'cifte', saçma: taneler.length };
      olumBaslat(h); return 'oldu';
    }
    kacisBaslat(h, h.x - Math.sin(h.yon) * 5, h.z - Math.cos(h.yon) * 5); return 'kacti';
  }

  return {
    grup, liste, isabetSacma,
    doldur, guncelle, yaz, vur, isabet, silahSesi, sil,
    kisAyarla(kis) { kisTonu = kis ? [0.86, 0.86, 0.9] : [1, 1, 1]; }, // kış postu: daha gri-kahve
    enYakinOlu(x, z, r = 2.6) { let en = null, ed = r; for (const h of liste) if (h.olu && h.dusme > 0.6) { const dd = Math.hypot(h.x - x, h.z - z); if (dd < ed) { ed = dd; en = h; } } return en; },
    sayim() { const s = { geyik: 0, tavsan: 0 }; for (const h of liste) if (!h.olu) s[h.tur]++; return s; },
  };
}
