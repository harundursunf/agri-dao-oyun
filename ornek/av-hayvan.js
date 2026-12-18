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
// iHal: (adım evresi 0..1, adım genliği 0..1 (eksi: yatma 0..1, bacaklar gövde altına katlanır), baş eğimi (+ aşağı), baş dönüşü) · iEk: (yürüyüş 0 adım / 1 dörtnala / 2 sıçrama, boynuz, kuyruk kalkık, kulak dik)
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
    float f = 6.2831853 * (iHal.x + off), g = max(0.0, iHal.y), yt = max(0.0, -iHal.y);
    float kalca = -sin(f) * amp * g;
    float diz = (on ? 1.0 : -1.0) * max(0.0, sin(f + 1.3)) * dz * g;
    // yatış: üst bacak öne yatar, alt bacak geriye katlanıp gövdenin altına girer (ön: dirsek göğüste, toynak geride)
    kalca += yt * (on ? -1.2 : -1.1);
    diz += yt * (on ? 2.77 : 2.67);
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

// ---- dört ayaklı yardımcıları (yeni türler): bacak çifti ve kulak ----
function bacakKur(A, seg, i, kalca, diz, ayak, ruUst, ruAlt, ustRenk, altRenk, ayakRenk) {
  const [kx, ky, kz] = kalca, [dx, dy, dz] = diz, [ax, ay, az] = ayak;
  A.tup([[kx, ky + ruUst * 1.4, kz, ruUst * 1.25, ruUst * 1.5], [kx, ky, kz, ruUst, ruUst * 1.2], [(kx + dx) / 2, (ky + dy) / 2, (kz + dz) / 2, ruUst * 0.75, ruUst * 0.85], [dx, dy, dz, ruAlt * 1.3, ruAlt * 1.4]], seg,
    (t) => new THREE.Color().copy(ustRenk).lerp(altRenk, smo(0.3, 1, t)), 1 + i, kalca);
  A.tup([[dx, dy, dz, ruAlt * 1.2, ruAlt * 1.3], [ax, ay + Math.max(0.05, ruAlt * 2), az, ruAlt * 0.9, ruAlt * 0.95], [ax, ay + ruAlt, az + 0.01, ruAlt * 1.05, ruAlt * 1.1], [ax, ay, az + ruAlt * 0.6, ruAlt * 0.95, ruAlt * 0.6]], 6,
    (t) => new THREE.Color().copy(altRenk).lerp(ayakRenk, smo(0.55, 0.8, t)), 5 + i, kalca, diz);
}
const ren2 = (alt, ust, r, oran = 0.1) => (t, a) => new THREE.Color().copy(alt).lerp(ust, smo(-0.35, 0.55, Math.sin(a))).multiplyScalar(1 - oran / 2 + r() * oran);

// ---- yaban domuzu (omuz ~0,85 m; önü ağır, yeleli sırt, uzun kama baş, kısa ince bacak; erkekte azı dişi) ----
const D = { sirt: R('#3d332b'), karin: R('#2a231d'), yele: R('#1e1915'), uc: R('#6d6257'), burun: R('#4f403b'), toynak: R('#141110'), dis: R('#e6dfcf'), goz: R('#0a0807') };
function domuzGeometrisi(ayr = 1) {
  const A = new HayvanAg(), seg = ayr > 0.7 ? 11 : 7, r = rastgele(931);
  const kil = (t, a) => ren2(D.karin, D.sirt, r, 0.25)(t, a).lerp(D.uc, Math.max(0, Math.sin(a)) * 0.18 * r());
  A.tup([[0, 0.6, -0.64, 0.05, 0.06], [0, 0.6, -0.58, 0.17, 0.2], [0, 0.61, -0.44, 0.22, 0.26], [0, 0.63, -0.16, 0.24, 0.29], [0, 0.65, 0.14, 0.25, 0.32], [0, 0.67, 0.38, 0.23, 0.33], [0, 0.65, 0.55, 0.18, 0.27], [0, 0.6, 0.65, 0.1, 0.16]], seg, kil);
  A.tup([[0, 0.9, -0.15, 0.025, 0.04], [0, 0.96, 0.15, 0.035, 0.06], [0, 0.98, 0.38, 0.035, 0.06], [0, 0.9, 0.56, 0.02, 0.04]], 5, () => D.yele, 0, [0, 0, 0], null, true); // yele
  const BP = [0, 0.62, 0.55];
  A.tup([[0, 0.62, 0.56, 0.16, 0.22], [0, 0.57, 0.72, 0.13, 0.17], [0, 0.49, 0.88, 0.085, 0.115], [0, 0.42, 1.0, 0.055, 0.065], [0, 0.4, 1.07, 0.05, 0.055]], seg, (t, a) => kil(t, a).lerp(D.burun, smo(0.75, 1, t)), 9, BP);
  A.geo(new THREE.CylinderGeometry(0.052, 0.052, 0.02, 10).rotateX(Math.PI / 2), D.burun, new THREE.Matrix4().setPosition(0, 0.4, 1.08), 9, BP); // burun diski
  for (const s of [-1, 1]) {
    A.geo(new THREE.SphereGeometry(0.014, 6, 4), D.goz, new THREE.Matrix4().setPosition(s * 0.09, 0.62, 0.78), 9, BP);
    const kd = [s * 0.07, 0.74, 0.66];
    A.tup([[...kd, 0.035, 0.015], [s * 0.1, 0.84, 0.62, 0.025, 0.01], [s * 0.115, 0.9, 0.6, 0.006, 0.004]], 5, () => D.sirt, 12, BP, kd, true);
    A.tup([[s * 0.05, 0.41, 0.98, 0.011, 0.011], [s * 0.08, 0.47, 0.97, 0.008, 0.008], [s * 0.075, 0.52, 0.93, 0.003, 0.003]], 4, () => D.dis, 11, BP, null, false); // azı dişi (erkek)
  }
  const ust = new THREE.Color().copy(D.sirt), alt = new THREE.Color().copy(D.karin).multiplyScalar(0.9);
  bacakKur(A, 6, 0, [-0.11, 0.5, 0.42], [-0.11, 0.26, 0.45], [-0.11, 0, 0.44], 0.075, 0.03, ust, alt, D.toynak);
  bacakKur(A, 6, 1, [0.11, 0.5, 0.42], [0.11, 0.26, 0.45], [0.11, 0, 0.44], 0.075, 0.03, ust, alt, D.toynak);
  bacakKur(A, 6, 2, [-0.12, 0.52, -0.42], [-0.12, 0.27, -0.5], [-0.12, 0, -0.45], 0.095, 0.03, ust, alt, D.toynak);
  bacakKur(A, 6, 3, [0.12, 0.52, -0.42], [0.12, 0.27, -0.5], [0.12, 0, -0.45], 0.095, 0.03, ust, alt, D.toynak);
  A.tup([[0, 0.62, -0.62, 0.02, 0.02], [0, 0.52, -0.68, 0.012, 0.012], [0, 0.42, -0.69, 0.02, 0.025]], 5, () => D.yele, 10, [0, 0.62, -0.62]);
  return A.geometri();
}

// ---- kızıl tilki (omuz ~0,38 m; turuncu sırt, beyaz göğüs ve çene, kara bacak ve kulak arkası, gür kuyruk beyaz uçlu) ----
const F = { sirt: R('#c0602a'), karin: R('#efe4d2'), kara: R('#1c1714'), burun: R('#141110'), goz: R('#2b1a08'), kuyruk: R('#b55a28') };
function tilkiGeometrisi(ayr = 1) {
  const A = new HayvanAg(), seg = ayr > 0.7 ? 10 : 7, r = rastgele(941);
  A.tup([[0, 0.36, -0.32, 0.03, 0.03], [0, 0.36, -0.28, 0.08, 0.09], [0, 0.36, -0.15, 0.1, 0.11], [0, 0.36, 0.05, 0.1, 0.12], [0, 0.38, 0.2, 0.09, 0.11], [0, 0.41, 0.29, 0.06, 0.08]], seg, ren2(F.karin, F.sirt, r));
  const BP = [0, 0.4, 0.27];
  A.tup([[0, 0.43, 0.29, 0.06, 0.07], [0, 0.47, 0.36, 0.075, 0.068], [0, 0.45, 0.43, 0.052, 0.048], [0, 0.425, 0.5, 0.026, 0.024], [0, 0.415, 0.54, 0.01, 0.01]], seg,
    (t, a) => new THREE.Color().copy(F.sirt).lerp(F.karin, (1 - smo(-0.8, 0.1, Math.sin(a))) * 0.9).lerp(F.burun, smo(0.85, 1, t)), 9, BP);
  for (const s of [-1, 1]) {
    A.geo(new THREE.SphereGeometry(0.009, 6, 4), F.goz, new THREE.Matrix4().setPosition(s * 0.04, 0.48, 0.42), 9, BP);
    const kd = [s * 0.04, 0.51, 0.37];
    A.tup([[...kd, 0.028, 0.01], [s * 0.05, 0.56, 0.365, 0.02, 0.007], [s * 0.06, 0.61, 0.36, 0.003, 0.002]], 5, (t, a) => (Math.cos(a) * s > 0 ? F.kara : F.sirt), 12, BP, kd, true);
  }
  for (const [i, k, dz, az, ru] of [[0, [-0.05, 0.33, 0.21], [-0.05, 0.17, 0.23], [-0.05, 0, 0.22], 0.032], [1, [0.05, 0.33, 0.21], [0.05, 0.17, 0.23], [0.05, 0, 0.22], 0.032], [2, [-0.055, 0.34, -0.22], [-0.055, 0.16, -0.29], [-0.055, 0, -0.24], 0.042], [3, [0.055, 0.34, -0.22], [0.055, 0.16, -0.29], [0.055, 0, -0.24], 0.042]])
    bacakKur(A, 5, i, k, dz, az, ru, 0.014, F.sirt, F.kara, F.kara);
  A.tup([[0, 0.36, -0.3, 0.035, 0.035], [0, 0.33, -0.42, 0.065, 0.065], [0, 0.28, -0.57, 0.075, 0.075], [0, 0.24, -0.71, 0.05, 0.05], [0, 0.23, -0.77, 0.014, 0.014]], 7,
    (t) => new THREE.Color().copy(F.kuyruk).lerp(F.karin, smo(0.82, 0.92, t)).multiplyScalar(0.94 + r() * 0.12), 10, [0, 0.36, -0.3]);
  return A.geometri();
}

// ---- boz ayı (omuz kamburu ~1,0 m; iri, yuvarlak baş, kısa burun, küçük yuvarlak kulak, kalın bacak) ----
const Y = { sirt: R('#5b3e27'), uc: R('#86653f'), karin: R('#3f2b1c'), burun: R('#2a1d15'), pence: R('#1a1310'), goz: R('#0a0706') };
function ayiGeometrisi(ayr = 1) {
  const A = new HayvanAg(), seg = ayr > 0.7 ? 12 : 8, r = rastgele(951);
  const kurk = (t, a) => ren2(Y.karin, Y.sirt, r, 0.2)(t, a).lerp(Y.uc, smo(0.4, 1, Math.sin(a)) * 0.35);
  A.tup([[0, 0.85, -0.84, 0.08, 0.08], [0, 0.85, -0.76, 0.3, 0.32], [0, 0.86, -0.55, 0.38, 0.42], [0, 0.88, -0.2, 0.4, 0.45], [0, 0.9, 0.15, 0.4, 0.46], [0, 0.97, 0.43, 0.37, 0.45], [0, 0.98, 0.63, 0.28, 0.35], [0, 0.93, 0.79, 0.16, 0.21]], seg, kurk);
  const BP = [0, 0.92, 0.74];
  A.tup([[0, 0.9, 0.76, 0.19, 0.21], [0, 0.93, 0.93, 0.21, 0.21], [0, 0.88, 1.08, 0.15, 0.145], [0, 0.82, 1.2, 0.085, 0.078], [0, 0.8, 1.26, 0.052, 0.05]], seg,
    (t, a) => kurk(t, a).lerp(Y.uc, smo(0.5, 0.8, t) * 0.4).lerp(Y.burun, smo(0.88, 1, t)), 9, BP);
  for (const s of [-1, 1]) {
    A.geo(new THREE.SphereGeometry(0.016, 6, 4), Y.goz, new THREE.Matrix4().setPosition(s * 0.1, 0.99, 1.06), 9, BP);
    A.geo(new THREE.SphereGeometry(0.055, 7, 5).scale(1, 1, 0.55), Y.sirt, new THREE.Matrix4().setPosition(s * 0.15, 1.1, 0.9), 12, BP, [s * 0.14, 1.06, 0.9]);
  }
  for (const [i, k, dz, az, ru, ra] of [[0, [-0.2, 0.75, 0.55], [-0.2, 0.38, 0.6], [-0.2, 0, 0.62], 0.14, 0.09], [1, [0.2, 0.75, 0.55], [0.2, 0.38, 0.6], [0.2, 0, 0.62], 0.14, 0.09], [2, [-0.22, 0.75, -0.55], [-0.21, 0.38, -0.5], [-0.21, 0, -0.48], 0.16, 0.09], [3, [0.22, 0.75, -0.55], [0.21, 0.38, -0.5], [0.21, 0, -0.48], 0.16, 0.09]])
    bacakKur(A, seg > 8 ? 8 : 6, i, k, dz, az, ru, ra, Y.sirt, Y.karin, Y.pence);
  A.tup([[0, 0.9, -0.83, 0.04, 0.04], [0, 0.86, -0.88, 0.03, 0.03]], 5, () => Y.sirt, 10, [0, 0.9, -0.83]);
  return A.geometri();
}

// ---- kurt (omuz ~0,75 m; gri, sırtta koyu eyer, açık karın ve yüz, gür sarkık kuyruk koyu uçlu) ----
const K = { sirt: R('#7e766a'), eyer: R('#4a443c'), karin: R('#d2c9b8'), kara: R('#24201c'), goz: R('#6b5a1c') };
function kurtGeometrisi(ayr = 1) {
  const A = new HayvanAg(), seg = ayr > 0.7 ? 10 : 7, r = rastgele(961);
  const kurk = (t, a) => ren2(K.karin, K.sirt, r, 0.14)(t, a).lerp(K.eyer, smo(0.55, 0.95, Math.sin(a)) * smo(0.1, 0.4, t) * (1 - smo(0.7, 0.95, t)) * 0.8);
  A.tup([[0, 0.68, -0.52, 0.05, 0.05], [0, 0.68, -0.46, 0.13, 0.15], [0, 0.68, -0.3, 0.16, 0.19], [0, 0.69, -0.05, 0.16, 0.21], [0, 0.71, 0.2, 0.16, 0.22], [0, 0.74, 0.4, 0.14, 0.2], [0, 0.78, 0.5, 0.1, 0.14]], seg, kurk);
  const BP = [0, 0.76, 0.47];
  A.tup([[0, 0.8, 0.5, 0.11, 0.12], [0, 0.84, 0.6, 0.12, 0.11], [0, 0.8, 0.72, 0.08, 0.072], [0, 0.765, 0.84, 0.045, 0.042], [0, 0.755, 0.9, 0.024, 0.022]], seg,
    (t, a) => new THREE.Color().copy(K.sirt).lerp(K.karin, (1 - smo(-0.7, 0.2, Math.sin(a))) * 0.8).lerp(K.kara, smo(0.88, 1, t)), 9, BP);
  for (const s of [-1, 1]) {
    A.geo(new THREE.SphereGeometry(0.012, 6, 4), K.goz, new THREE.Matrix4().setPosition(s * 0.055, 0.86, 0.7), 9, BP);
    const kd = [s * 0.06, 0.92, 0.6];
    A.tup([[...kd, 0.035, 0.013], [s * 0.07, 0.98, 0.59, 0.024, 0.009], [s * 0.08, 1.03, 0.58, 0.004, 0.003]], 5, (t, a) => (Math.cos(a) * s > 0 ? K.eyer : K.sirt), 12, BP, kd, true);
  }
  for (const [i, k, dz, az, ru] of [[0, [-0.08, 0.62, 0.38], [-0.08, 0.32, 0.42], [-0.08, 0, 0.41], 0.058], [1, [0.08, 0.62, 0.38], [0.08, 0.32, 0.42], [0.08, 0, 0.41], 0.058], [2, [-0.09, 0.63, -0.38], [-0.09, 0.3, -0.48], [-0.09, 0, -0.42], 0.075], [3, [0.09, 0.63, -0.38], [0.09, 0.3, -0.48], [0.09, 0, -0.42], 0.075]])
    bacakKur(A, 6, i, k, dz, az, ru, 0.026, K.sirt, new THREE.Color().copy(K.karin).multiplyScalar(0.85), K.kara);
  A.tup([[0, 0.68, -0.5, 0.05, 0.05], [0, 0.58, -0.6, 0.07, 0.07], [0, 0.46, -0.67, 0.068, 0.068], [0, 0.36, -0.7, 0.04, 0.04], [0, 0.3, -0.71, 0.012, 0.012]], 7,
    (t) => new THREE.Color().copy(K.sirt).lerp(K.kara, smo(0.75, 0.9, t)), 10, [0, 0.68, -0.5]);
  return A.geometri();
}

// ---- yaban keçisi / dağ keçisi (omuz ~0,85 m; kum-gri, erkekte kara sakal, göğüs ve böğür çizgisi, geriye kıvrık uzun boynuz) ----
const C = { sirt: R('#9c8463'), karin: R('#d8cbb3'), kara: R('#2b241d'), boynuz: R('#6e6252'), boynuzUc: R('#a99a83'), toynak: R('#1b1714'), goz: R('#3a2a0c') };
function keciGeometrisi(ayr = 1) {
  const A = new HayvanAg(), seg = ayr > 0.7 ? 10 : 7, r = rastgele(971);
  A.tup([[0, 0.78, -0.52, 0.05, 0.05], [0, 0.78, -0.46, 0.15, 0.18], [0, 0.78, -0.3, 0.18, 0.22], [0, 0.77, -0.05, 0.19, 0.24], [0, 0.79, 0.2, 0.18, 0.25], [0, 0.83, 0.38, 0.16, 0.23], [0, 0.88, 0.48, 0.1, 0.15]], seg,
    (t, a, x, y, z) => { const c = ren2(C.karin, C.sirt, r)(t, a); if (Math.abs(Math.sin(a) + 0.05) < 0.12 && z > -0.3 && z < 0.35) c.lerp(C.kara, 0.55); return c; }); // böğür çizgisi
  const BP = [0, 0.86, 0.45];
  A.tup([[0, 0.86, 0.45, 0.11, 0.14], [0, 1.0, 0.56, 0.08, 0.1], [0, 1.1, 0.61, 0.07, 0.08]], seg, (t, a) => ren2(C.kara, C.sirt, r)(t, a), 9, BP);
  A.tup([[0, 1.14, 0.6, 0.07, 0.08], [0, 1.13, 0.68, 0.07, 0.075], [0, 1.07, 0.78, 0.05, 0.05], [0, 1.03, 0.84, 0.028, 0.03]], seg, (t, a) => new THREE.Color().copy(C.sirt).lerp(C.kara, smo(0.6, 1, t) * 0.7), 9, BP);
  A.tup([[0, 1.01, 0.76, 0.02, 0.02], [0, 0.95, 0.74, 0.025, 0.02], [0, 0.89, 0.72, 0.008, 0.008]], 5, () => C.kara, 9, BP); // sakal
  for (const s of [-1, 1]) {
    A.geo(new THREE.SphereGeometry(0.011, 6, 4), C.goz, new THREE.Matrix4().setPosition(s * 0.055, 1.16, 0.68), 9, BP);
    const kd = [s * 0.05, 1.16, 0.62];
    A.tup([[...kd, 0.02, 0.012], [s * 0.1, 1.15, 0.6, 0.022, 0.008], [s * 0.13, 1.14, 0.585, 0.004, 0.003]], 5, () => C.sirt, 12, BP, kd, true);
    // dişide kısa boynuz (baş parçası), erkekte uzun pala boynuz (11)
    A.tup([[s * 0.03, 1.2, 0.62, 0.02, 0.02], [s * 0.04, 1.31, 0.55, 0.014, 0.014], [s * 0.045, 1.36, 0.47, 0.005, 0.005]], 5, () => C.boynuz, 9, BP, null, false);
    const yol = [[0.035, 1.2, 0.62], [0.05, 1.35, 0.56], [0.07, 1.5, 0.44], [0.08, 1.6, 0.28], [0.085, 1.6, 0.13], [0.08, 1.52, 0.02]].map(([x, y, z]) => [s * x, y, z]);
    const yr = [0.04, 0.034, 0.028, 0.022, 0.015, 0.008];
    A.tup(yol.map((p, i) => [...p, yr[i], yr[i] * 0.8]), 5, (t) => new THREE.Color().copy(C.boynuz).lerp(C.boynuzUc, t).multiplyScalar(Math.sin(t * 60) > 0.3 ? 0.8 : 1), 11, BP, null, false); // boğumlu
  }
  for (const [i, k, dz, az, ru] of [[0, [-0.09, 0.7, 0.36], [-0.09, 0.38, 0.4], [-0.09, 0, 0.39], 0.06], [1, [0.09, 0.7, 0.36], [0.09, 0.38, 0.4], [0.09, 0, 0.39], 0.06], [2, [-0.1, 0.72, -0.38], [-0.1, 0.36, -0.48], [-0.1, 0, -0.42], 0.08], [3, [0.1, 0.72, -0.38], [0.1, 0.36, -0.48], [0.1, 0, -0.42], 0.08]])
    bacakKur(A, 6, i, k, dz, az, ru, 0.028, C.sirt, i < 2 ? C.kara : C.karin, C.toynak);
  A.tup([[0, 0.8, -0.5, 0.03, 0.025], [0, 0.86, -0.58, 0.02, 0.015]], 5, () => C.kara, 10, [0, 0.8, -0.5]);
  return A.geometri();
}

// ---- tür bilgileri ----
// govde/bas/boyun: vuruş kapsülü ve küreleri (yerel, ölçeksiz); bolge(lp): gövde isabetinin bölgesi; korunan: vurulursa ceza (₺)
// etkin: günün saatine göre etkinlik [şafak 5–9, öğle 11–15, akşam 17–21, gece] (0..1)
const TUR = {
  geyik: { ad: 'Geyik', govdeY: 1.07, yariEn: 0.27, yurume: 1.1, kosu: 12.5, isitme: 1.0, gorme: 1.0, panik: 20, adimBoy: 1.15, dortnalaBoy: 4.6, kafaY: 1.75, kafaZ: 1.05,
    govde: [0, 1.08, -0.55, 0, 1.1, 0.5, 0.3], bas: [0, 1.72, 1.02, 0.15], boyun: [0, 1.25, 0.62, 0, 1.62, 0.88, 0.12],
    bolge: (lp) => (lp[1] > 1.3 ? 'sirt' : lp[2] > 0.55 ? 'omuz' : lp[2] > 0.1 ? 'kalp' : lp[2] > -0.28 ? 'karin' : 'arka'), etkin: [1, 0.3, 1, 0.6], ayak: 'toynak', yatAlcak: 0.72 },
  tavsan: { ad: 'Tavşan', govdeY: 0.18, yariEn: 0.11, yurume: 1.4, kosu: 10.5, isitme: 0.5, gorme: 0.35, panik: 7, adimBoy: 0.55, dortnalaBoy: 1.9, kafaY: 0.3, kafaZ: 0.18,
    govde: [0, 0.18, -0.15, 0, 0.21, 0.1, 0.12], bas: [0, 0.3, 0.17, 0.065], bolge: (lp) => (lp[2] > -0.02 ? 'on' : 'arka'), etkin: [0.85, 0.35, 1, 0.9], ayak: 'pati', yatAlcak: 0.04 },
  domuz: { ad: 'Yaban domuzu', govdeY: 0.64, yariEn: 0.25, yurume: 1.0, kosu: 10, isitme: 0.9, gorme: 0.45, panik: 14, adimBoy: 0.75, dortnalaBoy: 2.6, kafaY: 0.55, kafaZ: 0.9,
    govde: [0, 0.62, -0.5, 0, 0.66, 0.45, 0.27], bas: [0, 0.52, 0.85, 0.14],
    bolge: (lp) => (lp[1] > 0.86 ? 'sirt' : lp[2] > 0.38 ? 'omuz' : lp[2] > 0.02 ? 'kalp' : lp[2] > -0.3 ? 'karin' : 'arka'), etkin: [0.6, 0.12, 0.9, 1], ayak: 'toynak', toynak: [0.075, 0.085], yatAlcak: 0.33 },
  tilki: { ad: 'Tilki', govdeY: 0.37, yariEn: 0.1, yurume: 1.3, kosu: 11, isitme: 1.1, gorme: 0.7, panik: 16, adimBoy: 0.5, dortnalaBoy: 1.6, kafaY: 0.46, kafaZ: 0.42,
    govde: [0, 0.36, -0.28, 0, 0.38, 0.25, 0.1], bas: [0, 0.45, 0.42, 0.07], bolge: (lp) => (lp[2] > -0.02 ? 'on' : 'arka'), etkin: [0.75, 0.3, 1, 0.9], ayak: 'pati', pati: [0.05, 0.06], yatAlcak: 0.25 },
  ayi: { ad: 'Boz ayı', govdeY: 0.9, yariEn: 0.4, yurume: 0.9, kosu: 11, isitme: 0.8, gorme: 0.5, panik: 22, adimBoy: 1.0, dortnalaBoy: 3.0, kafaY: 0.95, kafaZ: 1.05,
    govde: [0, 0.88, -0.7, 0, 0.94, 0.7, 0.42], bas: [0, 0.9, 1.05, 0.2],
    bolge: (lp) => (lp[1] > 1.22 ? 'sirt' : lp[2] > 0.5 ? 'omuz' : lp[2] > 0.08 ? 'kalp' : lp[2] > -0.35 ? 'karin' : 'arka'), etkin: [0.8, 0.4, 0.8, 0.55], ayak: 'pati', pati: [0.15, 0.24], korunan: 40000, yatAlcak: 0.45 },
  kurt: { ad: 'Kurt', govdeY: 0.69, yariEn: 0.18, yurume: 1.5, kosu: 13, isitme: 1.2, gorme: 0.9, panik: 45, adimBoy: 0.95, dortnalaBoy: 2.8, kafaY: 0.82, kafaZ: 0.7,
    govde: [0, 0.68, -0.45, 0, 0.72, 0.45, 0.19], bas: [0, 0.8, 0.7, 0.12], bolge: (lp) => (lp[2] > -0.05 ? 'on' : 'arka'), etkin: [0.7, 0.2, 0.8, 1], ayak: 'pati', pati: [0.09, 0.11], korunan: 15000, yatAlcak: 0.47 },
  keci: { ad: 'Dağ keçisi', govdeY: 0.78, yariEn: 0.2, yurume: 0.9, kosu: 9, isitme: 0.9, gorme: 1.2, panik: 35, adimBoy: 0.75, dortnalaBoy: 2.4, kafaY: 1.12, kafaZ: 0.7,
    govde: [0, 0.78, -0.45, 0, 0.8, 0.42, 0.21], bas: [0, 1.1, 0.7, 0.1], boyun: [0, 0.88, 0.45, 0, 1.08, 0.6, 0.09],
    bolge: (lp) => (lp[1] > 1.0 ? 'sirt' : lp[2] > 0.3 ? 'omuz' : lp[2] > 0.0 ? 'kalp' : lp[2] > -0.25 ? 'karin' : 'arka'), etkin: [0.9, 0.6, 0.9, 0.25], ayak: 'toynak', toynak: [0.06, 0.075], korunan: 30000, yatAlcak: 0.53 },
};
export const AV_TURLERI = TUR;
// saat → [şafak, öğle, akşam, gece] arası yumuşak geçişle etkinlik
export function etkinlik(tur, saat) {
  const e = TUR[tur]?.etkin ?? [1, 1, 1, 1], s = ((saat % 24) + 24) % 24;
  const nok = [[0, e[3]], [4, e[3]], [7, e[0]], [10, (e[0] + e[1]) / 2], [13, e[1]], [16, (e[1] + e[2]) / 2], [19, e[2]], [22, e[3]], [24, e[3]]];
  for (let i = 0; i < nok.length - 1; i++) if (s <= nok[i + 1][0]) { const [a, va] = nok[i], [b, vb] = nok[i + 1], t = (s - a) / (b - a); return va + (vb - va) * (t * t * (3 - 2 * t)); }
  return e[3];
}

// saha: { icinde(x,z), zeminY(x,z), engelVar(x,z,r), suMu(x,z), rastgeleNokta(tur, cx, cz, r, cayirP) → [x,z] | null, zeminSesi(x,z) }
// ayak basışları (yerel x, z; +z ileri), yürüyüşe göre adım evresi kaymaları (gölgelendiricideki bacak evreleriyle aynı)
const AYAKLAR = {
  geyik: [[-0.15, 0.53], [0.15, 0.53], [-0.14, -0.56], [0.14, -0.56]], domuz: [[-0.11, 0.44], [0.11, 0.44], [-0.12, -0.45], [0.12, -0.45]],
  tilki: [[-0.05, 0.22], [0.05, 0.22], [-0.055, -0.24], [0.055, -0.24]], ayi: [[-0.2, 0.62], [0.2, 0.62], [-0.21, -0.48], [0.21, -0.48]],
  kurt: [[-0.08, 0.41], [0.08, 0.41], [-0.09, -0.42], [0.09, -0.42]], keci: [[-0.09, 0.39], [0.09, 0.39], [-0.1, -0.42], [0.1, -0.42]],
};
const ADIM_KAYMA = [[0.25, 0.75, 0.0, 0.5], [0.0, 0.09, 0.5, 0.59]];
const GEOMETRI = { geyik: geyikGeometrisi, tavsan: tavsanGeometrisi, domuz: domuzGeometrisi, tilki: tilkiGeometrisi, ayi: ayiGeometrisi, kurt: kurtGeometrisi, keci: keciGeometrisi };
// sürü: [en az, en çok] üye (tek yaşayanlar yok); hedef sayı [masaüstü, telefon]
const SURU = { geyik: [2, 4], domuz: [2, 5], kurt: [2, 4], keci: [3, 6] };
const SAYI = { geyik: [12, 8], tavsan: [14, 8], domuz: [7, 5], tilki: [3, 2], ayi: [1, 1], kurt: [3, 3], keci: [6, 5] };

export function hayvanlarKur({ sahne, saha, mobil = false, ses = null, izBirak = null, kanBirak = null, saldiri = null }) {
  const ayr = mobil ? 0.6 : 1;
  const malz = hayvanMalzemesi();
  const HEDEF = {}, KAP = {};
  for (const t of Object.keys(TUR)) { HEDEF[t] = SAYI[t][mobil ? 1 : 0]; KAP[t] = HEDEF[t] + (SURU[t] ? SURU[t][1] : 2) + 2; }
  const grup = new THREE.Group(); grup.name = 'av_hayvanlar';
  const meshler = {};
  for (const tur of Object.keys(TUR)) {
    const geo = GEOMETRI[tur](ayr);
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
  let kimlik = 1, saat = 13, kisMi = false;
  const rnd = Math.random;
  const OLCEK = { geyik: (e) => (e ? 1.06 : 0.95), tavsan: () => 1.25, domuz: (e) => (e ? 1.08 : 0.9) * (0.94 + rnd() * 0.12), tilki: () => 0.95 + rnd() * 0.1, ayi: () => 0.95 + rnd() * 0.15, kurt: () => 0.95 + rnd() * 0.1, keci: (e) => (e ? 1.05 : 0.88) };

  function hayvanEkle(tur, x, z, suru = null, erkek = false) {
    const h = {
      id: kimlik++, tur, T: TUR[tur], x, z, y: saha.zeminY(x, z), yon: rnd() * 6.283, hiz: 0, hedefHiz: 0, durum: 'otla', sure: 2 + rnd() * 6,
      faz: rnd(), genlik: 0, bas: 0.9, basDon: 0, kuyruk: 0, kulak: 0.4, uyari: 0, suru, erkek, olu: false, dusme: 0, yarali: 0,
      hedefX: x, hedefZ: z, zikzak: 0, tazelik: 0, renk: 0.9 + rnd() * 0.2, egim: 0, ziplaY: 0, havlama: 0, kacYon: 0, kacSure: 0, olumMesafe: 0,
      olcek: OLCEK[tur](erkek), yat: 0, kanYol: 0, kanGuc: 0, sesT: 5 + rnd() * 20, _d: 1e9,
    };
    liste.push(h); if (suru) suru.uyeler.push(h);
    return h;
  }
  function suruKur(tur, x, z, n) {
    const s = { tur, x, z, uyeler: [], kacYon: null, kacT: 0, hedefX: x, hedefZ: z, sure: 0 };
    suruler.push(s);
    const erkekVar = rnd() < 0.6;
    for (let i = 0; i < n; i++) {
      const a = rnd() * 6.283, d = 2 + rnd() * (tur === 'geyik' ? 9 : 6);
      let px = x + Math.cos(a) * d, pz = z + Math.sin(a) * d;
      if (!saha.icinde(px, pz) || saha.engelVar(px, pz, 0.8)) { px = x; pz = z; }
      hayvanEkle(tur, px, pz, s, tur === 'kurt' ? i === 0 : erkekVar && i === 0);
    }
    return s;
  }
  // etkin olmayan saatte hayvan sık koruda yatar; şafakta ve akşamüstü çayıra çıkar
  const etk = (tur) => etkinlik(tur, saat);
  function doldur(oyuncu, ilk = false) {
    if (oyuncu.saat !== undefined) saat = oyuncu.saat;
    const say = (tur) => liste.filter((h) => h.tur === tur && !h.olu).length, hepsi = (tur) => liste.filter((h) => h.tur === tur).length;
    const uzakNokta = (tur, enAz) => {
      const e = etk(tur), cayirP = tur === 'geyik' ? 0.15 + 0.65 * e : tur === 'tavsan' ? 0.1 + 0.5 * e : null;
      for (let k = 0; k < 40; k++) {
        const p = saha.rastgeleNokta(tur, null, null, 0, cayirP); if (!p) continue;
        const dx = p[0] - oyuncu.x, dz = p[1] - oyuncu.z, d = Math.hypot(dx, dz);
        if (d < enAz) continue;
        if (!ilk && d < 320 && (dx * (oyuncu.fx ?? 0) + dz * (oyuncu.fz ?? 0)) / d > 0.2) continue; // görüş alanında belirmesin
        return p;
      }
      return null;
    };
    for (const tur of Object.keys(TUR)) {
      if (tur === 'ayi' && kisMi) continue; // ayı kış uykusunda
      if ((tur === 'ayi' || tur === 'kurt') && ilk && rnd() < 0.35) continue; // nadir: her çıkışta olmayabilir
      const hedef = Math.max(1, Math.round(HEDEF[tur] * (0.45 + 0.55 * etk(tur))));
      let n = say(tur);
      while (n < hedef && hepsi(tur) < KAP[tur] - 1) {
        const p = uzakNokta(tur, ilk ? (tur === 'tavsan' ? 45 : 110) : (tur === 'tavsan' ? 120 : 230)); if (!p) break;
        let yeni;
        if (SURU[tur]) {
          const k = Math.min(KAP[tur] - hepsi(tur), SURU[tur][0] + Math.floor(rnd() * (SURU[tur][1] - SURU[tur][0] + 1))); if (k <= 0) break;
          yeni = suruKur(tur, p[0], p[1], k).uyeler; n += k;
        } else { yeni = [hayvanEkle(tur, p[0], p[1], null, rnd() < 0.5)]; n++; }
        if (etk(tur) < 0.5) for (const h of yeni) if (rnd() < 0.75) { h.durum = 'yat'; h.sure = 40 + rnd() * 160; } // öğlen: yatakta
        if (!ilk) break; // sonradan tek tek gelsin
      }
    }
  }
  function sil(h) {
    const i = liste.indexOf(h); if (i >= 0) liste.splice(i, 1);
    if (h.suru) { const j = h.suru.uyeler.indexOf(h); if (j >= 0) h.suru.uyeler.splice(j, 1); if (!h.suru.uyeler.length) suruler.splice(suruler.indexOf(h.suru), 1); }
  }

  // ---- davranış ----
  function kacisBaslat(h, ox, oz, siddet = 1) {
    if (h.olu || h.durum === 'saldir') return;
    const uzak = Math.atan2(h.x - ox, h.z - oz);
    if (h.suru) {
      const s = h.suru;
      if (s.kacT <= 0) { s.kacYon = h.tur === 'keci' ? (saha.yokusYukari?.(h.x, h.z) ?? uzak) + (rnd() - 0.5) * 0.6 : uzak + (rnd() - 0.5) * 0.7; s.kacT = 6 + rnd() * 4; }
      for (const u of s.uyeler) if (!u.olu && u.durum !== 'yarali' && u.durum !== 'saldir') { u.durum = 'kac'; u.sure = s.kacT; u.uyari = 1.2; u.kacYon = s.kacYon + (rnd() - 0.5) * 0.4; }
    } else if (h.durum !== 'kac') {
      h.durum = 'kac'; h.sure = (h.tur === 'tavsan' ? 2.2 : h.tur === 'tilki' ? 4 : 6) + rnd() * 2.5 * siddet; h.kacYon = uzak + (rnd() - 0.5) * 0.6; h.uyari = 1.2; h.zikzak = 0;
    }
    if (h.tur === 'keci' && h.havlama <= 0) { h.havlama = 8; ses?.keciIslik?.(h._d); } // keçi ıslık gibi alarm verip kayalıktan yukarı kaçar
  }
  function silahSesi(x, z) {
    for (const h of liste) {
      if (h.olu || h.durum === 'saldir') continue;
      const d = Math.hypot(h.x - x, h.z - z), duyar = h.tur === 'tavsan' ? 90 : h.tur === 'tilki' ? 200 : 340;
      if (d < duyar) kacisBaslat(h, x, z, 1.2);
      else h.uyari = Math.max(h.uyari, 0.7);
    }
  }
  // kan: yaralı hayvan koşarken damlar (kalp ve buttan vurulan çok), vurulduğu yerde sıçrar, öldüğü yerde birikir
  function kanDamlat(h, n, yay = 0.35, boy = 0.09) {
    if (!kanBirak) return;
    for (let k = 0; k < n; k++) { const a = rnd() * 6.283, r = Math.sqrt(rnd()) * yay; kanBirak(h.x + Math.cos(a) * r, h.z + Math.sin(a) * r, boy * (0.6 + rnd() * 0.8)); }
  }
  const silinecek = [];
  function guncelle(dt, oyuncu) {
    if (oyuncu.saat !== undefined) saat = oyuncu.saat;
    for (const h of silinecek.splice(0)) sil(h);
    for (const s of suruler) if (s.kacT > 0) s.kacT -= dt;
    const gece = saat < 5 || saat > 20.5;
    for (const h of liste) {
      const T0 = h.T;
      if (h.olu) {
        const once = h.dusme;
        h.dusme = Math.min(1, h.dusme + dt * 1.8); h.genlik *= Math.exp(-6 * dt); h.oluSure = (h.oluSure ?? 0) + dt;
        if (once < 1 && h.dusme >= 1 && h.tur !== 'tavsan' && h.tur !== 'tilki') kanDamlat(h, 4, 0.5, 0.2); // altında kan birikintisi
        if (h.oluSure > 420 && Math.hypot(oyuncu.x - h.x, oyuncu.z - h.z) > 150) silinecek.push(h); // 7 dk toplanmayan av kalkar (yeni hayvana yer açılsın)
        continue;
      }
      const dx = oyuncu.x - h.x, dz = oyuncu.z - h.z, d = Math.hypot(dx, dz);
      h._d = d;
      // algı (kaçmıyorsa); yatan hayvan zor görür ama yakına gelince fırlar
      if (h.durum !== 'kac' && h.durum !== 'yarali' && h.durum !== 'saldir') {
        const sesR = oyuncu.gurultu * T0.isitme, gorR = oyuncu.siluet * T0.gorme * (h.durum === 'yat' ? 0.5 : 1);
        let art = 0;
        if (d < sesR) art += 1.7 * (1 - d / sesR) + 0.25;
        if (d < gorR && (oyuncu.hareketli || d < gorR * 0.45)) art += 1.1 * (1 - d / gorR);
        if (h.durum === 'saklan') art *= 0.45; // saklanan tavşan yakına kadar kıpırdamaz
        h.uyari = art > 0 ? h.uyari + art * dt : Math.max(0, h.uyari - dt * 0.07);
        if (d < T0.panik * (oyuncu.comel ? 0.6 : 1) || h.uyari > 1) {
          if (h.tur === 'ayi' && d < 18 && !h.kukredi) { h.kukredi = true; ses?.ayiKukre?.(d); } // yakında ayı önce kükrer, sonra uzaklaşır
          kacisBaslat(h, oyuncu.x, oyuncu.z);
        } else if (h.uyari > 0.32 && h.durum !== 'dikkat') { h.durum = 'dikkat'; h.sure = 3 + rnd() * 3; }
        if (h.durum === 'dikkat' && h.uyari > 0.62 && h.havlama <= 0) { // alarm sesi (sürüyü uyarır)
          h.havlama = 6 + rnd() * 6;
          if (h.tur === 'geyik') ses?.geyikHavla?.(d); else if (h.tur === 'domuz') ses?.domuzHomur?.(d, true); else if (h.tur === 'tilki') ses?.tilkiHavla?.(d); else if (h.tur === 'keci') ses?.keciIslik?.(d);
          if (h.suru) for (const u of h.suru.uyeler) if (u !== h && !u.olu) u.uyari = Math.max(u.uyari, 0.5);
        }
      }
      // kendi sesleri: domuz homurtusu, akşam ve gece kurt ulur, tilki ara sıra havlar
      h.sesT -= dt;
      if (h.sesT <= 0 && d < 600) {
        h.sesT = 12 + rnd() * 30;
        if (h.tur === 'domuz' && (h.durum === 'otla' || h.durum === 'yuru') && d < 250) ses?.domuzHomur?.(d);
        else if (h.tur === 'kurt' && (gece || saat < 6.5 || saat > 19) && (!h.suru || h.suru.uyeler[0] === h)) { ses?.kurtUlu?.(d); h.sesT = 50 + rnd() * 70; }
        else if (h.tur === 'tilki' && (gece || saat > 18) && rnd() < 0.4) ses?.tilkiHavla?.(d);
      }
      h.havlama -= dt; h.sure -= dt;
      let hedefYon = h.yon, hedefHiz = 0, hedefBas = 0.1, hedefKulak = 0.4, hedefKuyruk = 0, basDon = 0;
      const otlaBas = { geyik: 1.15, tavsan: 0.35, domuz: 0.75, tilki: 0.5, ayi: 0.7, kurt: 0.3, keci: 1.0 }[h.tur];
      switch (h.durum) {
        case 'otla': {
          hedefBas = otlaBas; hedefKulak = 0.2;
          if (h.sure <= 0) {
            // etkin değilse yatağa çekilir; değilse yürüyüşe geç: sürü hedefi ya da yakın rastgele nokta
            const e = etk(h.tur);
            if (e < 0.5 && rnd() < 0.7 - e) { h.durum = 'yat'; h.sure = 60 + rnd() * 180; break; }
            const s = h.suru, a = rnd() * 6.283, r0 = h.tur === 'tavsan' ? 2 + rnd() * 8 : h.tur === 'tilki' ? 8 + rnd() * 25 : 6 + rnd() * 18;
            let bx = h.x, bz = h.z;
            if (s) { if (s.sure <= 0) { const p = saha.rastgeleNokta(h.tur, s.x, s.z, 70); if (p) { s.hedefX = p[0]; s.hedefZ = p[1]; } s.sure = 25 + rnd() * 30; } bx = s.hedefX; bz = s.hedefZ; }
            h.hedefX = bx + Math.cos(a) * r0; h.hedefZ = bz + Math.sin(a) * r0;
            if (!saha.icinde(h.hedefX, h.hedefZ)) { h.hedefX = h.x - Math.cos(a) * r0; h.hedefZ = h.z - Math.sin(a) * r0; }
            h.durum = 'yuru'; h.sure = 6 + rnd() * 10;
          }
          break;
        }
        case 'yat': { // yatakta: baş dik, kulaklar oynar; etkinlik artınca kalkar
          hedefBas = -0.1; hedefKulak = 0.5;
          if (h.sure <= 0) { if (etk(h.tur) >= 0.5 || rnd() < 0.3) { h.durum = 'otla'; h.sure = 2 + rnd() * 4; } else h.sure = 40 + rnd() * 80; }
          break;
        }
        case 'yuru': {
          const hx = h.hedefX - h.x, hz = h.hedefZ - h.z, hd = Math.hypot(hx, hz);
          hedefYon = Math.atan2(hx, hz); hedefHiz = T0.yurume * (h.tur === 'tavsan' ? (Math.sin(h.tazelik * 2.1) > 0.2 ? 1 : 0) : 1);
          hedefBas = h.tur === 'geyik' ? 0.25 : h.tur === 'domuz' ? 0.45 : 0.2;
          if (hd < 1.2 || h.sure <= 0) { h.durum = 'otla'; h.sure = (h.tur === 'tavsan' ? 3 : 5) + rnd() * 10; }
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
        case 'saldir': { // yaralı domuz ya da ayı avcıya saldırır; değince geri döner, kaçar (yaralı sayacı sürer)
          hedefYon = Math.atan2(dx, dz); hedefHiz = T0.kosu * 0.85; hedefBas = 0.2; hedefKulak = 0; hedefKuyruk = 1;
          if (d < (h.tur === 'ayi' ? 2.0 : 1.5)) { saldiri?.(h); h.durum = 'yarali'; h.sure = Math.max(h.sure, 4 + rnd() * 3); h.kacYon = Math.atan2(-dx, -dz) + (rnd() - 0.5); h.saldirdi = true; }
          else if (h.sure <= 0 || d > 45) { h.durum = 'yarali'; h.sure = 3 + rnd() * 3; h.kacYon = Math.atan2(-dx, -dz); h.saldirdi = true; }
          break;
        }
        case 'kac': case 'yarali': {
          const yarali = h.durum === 'yarali';
          if (yarali && !h.saldirdi && (h.tur === 'domuz' || h.tur === 'ayi') && d < (h.tur === 'ayi' ? 35 : 22) && h.saldiriT === undefined) { // ilk anda: saldırır mı?
            h.saldiriT = 0;
            if (rnd() < (h.tur === 'ayi' ? 0.7 : 0.45)) { h.durum = 'saldir'; h.yaraliSure = h.sure; h.sure = 6; if (h.tur === 'ayi') ses?.ayiKukre?.(d); else ses?.domuzHomur?.(d, true); break; }
          }
          if ((h.tur === 'tavsan' || h.tur === 'tilki') && !yarali) { h.zikzak -= dt; if (h.zikzak <= 0) { h.kacYon += (rnd() - 0.5) * (h.tur === 'tilki' ? 0.9 : 1.6); h.zikzak = 0.35 + rnd() * 0.5; } }
          const uzak = Math.atan2(-dx, -dz);
          if (d < 60 && Math.abs(acıFark(h.kacYon, uzak)) > 1.4) h.kacYon = uzak + (rnd() - 0.5) * 0.8; // oyuncuya doğru koşmasın
          hedefYon = h.kacYon; hedefHiz = T0.kosu * (yarali ? 0.8 : 1) * (h.sure < 2 && h.tur !== 'tavsan' ? 0.45 : 1);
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
      if (h.tur === 'tilki' || h.tur === 'kurt') hedefKuyruk *= 0.22; // tilki ve kurt koşarken kuyruk yatay uzanır
      // sürü üyesi yürürken başkalarından ayrılmasın
      if (h.suru && h.durum === 'yuru') { const s = h.suru; if (Math.hypot(h.x - s.hedefX, h.z - s.hedefZ) > 45) { h.hedefX = s.hedefX; h.hedefZ = s.hedefZ; } }
      // engel ve sınır: ileriye bak, ağaç ya da su varsa yön değiştir; sınır dışında merkeze dön
      const buyuk = h.tur === 'geyik' || h.tur === 'ayi';
      if (hedefHiz > 0.05) {
        const ileri = Math.max(1.6, h.hiz * 0.45), ix = h.x + Math.sin(hedefYon) * ileri, iz = h.z + Math.cos(hedefYon) * ileri;
        if (!saha.icinde(ix, iz)) { const m = saha.merkezYakin?.(h.x, h.z) ?? saha.merkez; hedefYon = Math.atan2(m.x - h.x, m.z - h.z) + (rnd() - 0.5) * 0.5; if (h.durum === 'kac') h.kacYon = hedefYon; }
        else if (h.durum !== 'saldir' && (saha.engelVar(ix, iz, buyuk ? 0.7 : h.tur === 'tavsan' ? 0.25 : 0.45) || saha.suMu(ix, iz))) {
          const sol = saha.engelVar(h.x + Math.sin(hedefYon + 0.8) * ileri, h.z + Math.cos(hedefYon + 0.8) * ileri, 0.6);
          hedefYon += sol ? -0.9 : 0.9; if (h.durum === 'kac') h.kacYon = hedefYon;
        }
      }
      // hareket
      const donHiz = h.durum === 'kac' || h.durum === 'saldir' ? 3.2 : 1.6;
      h.yon += Math.max(-donHiz * dt, Math.min(donHiz * dt, acıFark(hedefYon, h.yon)));
      h.hiz += (hedefHiz - h.hiz) * Math.min(1, dt * (hedefHiz > h.hiz ? 2.6 : 3.5));
      if (h.hiz > 0.02) {
        const nx = h.x + Math.sin(h.yon) * h.hiz * dt, nz = h.z + Math.cos(h.yon) * h.hiz * dt;
        if (!saha.engelVar(nx, nz, buyuk ? 0.45 : h.tur === 'tavsan' ? 0.15 : 0.3)) { h.x = nx; h.z = nz; }
        else { h.hiz *= 0.3; h.yon += 0.6; }
        // yaralıyken kan izi: birkaç metrede bir damla
        if (h.kanGuc > 0) {
          h.kanYol += h.hiz * dt;
          const ara = 2.6 / h.kanGuc;
          if (h.kanYol > ara) { h.kanYol = rnd() * ara * 0.4; kanDamlat(h, 1 + (rnd() < h.kanGuc * 0.5 ? 1 : 0), 0.3, 0.07 + h.kanGuc * 0.04); }
        }
      }
      h.yat += ((h.durum === 'yat' ? 1 : 0) - h.yat) * Math.min(1, dt * 2.5);
      h.tazelik += dt;
      // yürüyüş evresi ve genlik
      const gal = h.tur === 'tavsan' ? 2 : h.hiz > (h.tur === 'tilki' ? 2.6 : h.tur === 'domuz' ? 3.2 : 4.2) ? 1 : 0;
      h.yuruyus = gal;
      const boy = gal === 0 ? T0.adimBoy : T0.dortnalaBoy;
      const fazOnce = h.faz;
      h.faz = (h.faz + dt * Math.max(h.hiz / boy, h.hiz > 0.05 ? 0.6 : 0)) % 1;
      // ayak izleri: yere basan her ayak (oyuncunun 350 m yakınında)
      if (izBirak && h.hiz > 0.15 && d < 350) {
        const c = Math.cos(h.yon), s = Math.sin(h.yon), dunya = (lx, lz) => [h.x + lx * c + lz * s, h.z - lx * s + lz * c];
        if (h.tur !== 'tavsan') {
          const olc = h.olcek, K = ADIM_KAYMA[gal === 1 ? 1 : 0], AY = AYAKLAR[h.tur], [en, by] = T0.pati ?? T0.toynak ?? [0.1, 0.13];
          for (let k = 0; k < 4; k++) {
            const a = (fazOnce + K[k]) % 1, b = (h.faz + K[k]) % 1; if (b >= a) continue; // bu ayak yere bastı
            const [px, pz] = dunya(AY[k][0] * olc, AY[k][1] * olc + (gal === 1 ? 0.25 : 0.08));
            izBirak(T0.ayak, px, pz, h.yon, en * olc, by * olc, saha.zeminSesi?.(px, pz) ?? 'cim');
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
      if ((h.durum === 'kac' || h.durum === 'saldir') && h.tur !== 'tavsan' && h.tur !== 'tilki' && h.hiz > 5 && d < 70) { // yakında dörtnala toynak/pençe sesi
        h.toynakT = (h.toynakT ?? 0) - dt; if (h.toynakT <= 0) { h.toynakT = 0.36; ses?.toynak?.(d); }
      }
    }
  }
  function olumBaslat(h) {
    h.olu = true; h.durum = 'olu'; h.hiz = 0; h.dusme = 0; h.kuyruk = 0; h.kanGuc = 0;
    if (h.suru) for (const u of h.suru.uyeler) if (u !== h && !u.olu) kacisBaslat(u, h.x - Math.sin(h.yon) * 5, h.z - Math.cos(h.yon) * 5);
  }

  // ---- çizim: örnek matrisleri ve nitelikleri ----
  const _m = new THREE.Matrix4(), _m2 = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _p = new THREE.Vector3(), _s = new THREE.Vector3(1, 1, 1);
  function yaz() {
    const say = {}; for (const t of Object.keys(TUR)) say[t] = 0;
    for (const h of liste) {
      const M = meshler[h.tur], i = say[h.tur]++;
      if (i >= KAP[h.tur]) continue;
      const T0 = h.T, olcek = h.olcek;
      // gövde salınımı: dörtnala/sıçrama yukarı-aşağı ve öne-arkaya
      let ek = 0, ekEgim = 0;
      if (h.yuruyus === 1) { const s = Math.sin(h.faz * 6.283); ek = Math.abs(s) * 0.14 * h.genlik * (T0.govdeY / 1.07); ekEgim = s * 0.1 * h.genlik; }
      else if (h.yuruyus === 2 && h.hiz > 0.1) { const s = Math.sin(h.faz * 6.283 + 0.6); ek = Math.max(0, s) * (0.06 + h.hiz * 0.012) * h.genlik; ekEgim = -s * 0.22 * h.genlik; }
      ek -= h.yat * T0.yatAlcak * olcek; // yatan hayvan: göbeği yere değer, bacaklar gölgelendiricide altına katlanır
      _q.setFromEuler(_e.set(-(h.egim * 0.8) - ekEgim, h.yon, 0, 'YXZ'));
      _m.compose(_p.set(h.x, h.y + ek, h.z), _q, _s.setScalar(olcek));
      if (h.dusme > 0) { // yana devrilme: gövde merkezi etrafında, yere yaslanana dek alçal
        const t = h.dusme * h.dusme * (3 - 2 * h.dusme), c = T0.govdeY, w = T0.yariEn;
        _m2.makeTranslation(0, c + (w - c) * t, 0).multiply(new THREE.Matrix4().makeRotationZ(t * Math.PI / 2 * (h.id % 2 ? 1 : -1))).multiply(new THREE.Matrix4().makeTranslation(0, -c, 0));
        _m.multiply(_m2);
      }
      M.m.setMatrixAt(i, _m);
      const kh = M.iHal.array, ke = M.iEk.array;
      kh[i * 4] = h.faz; kh[i * 4 + 1] = h.olu ? h.genlik * 0.3 : h.yat > 0.01 && h.tur !== 'tavsan' ? -h.yat : h.genlik; kh[i * 4 + 2] = h.olu ? 0.6 * h.dusme : h.bas; kh[i * 4 + 3] = h.basDon;
      ke[i * 4] = h.yuruyus ?? 0; ke[i * 4 + 1] = h.erkek ? 1 : 0; ke[i * 4 + 2] = h.kuyruk; ke[i * 4 + 3] = h.kulak;
      const ic = M.m.instanceColor.array, kis = h.tur === 'domuz' || h.tur === 'ayi' ? [1, 1, 1] : kisTonu; ic[i * 3] = h.renk * kis[0]; ic[i * 3 + 1] = h.renk * kis[1]; ic[i * 3 + 2] = h.renk * kis[2];
    }
    for (const tur of Object.keys(TUR)) {
      const M = meshler[tur]; M.m.count = Math.min(KAP[tur], say[tur]);
      M.m.instanceMatrix.needsUpdate = true; M.iHal.needsUpdate = true; M.iEk.needsUpdate = true; M.m.instanceColor.needsUpdate = true;
    }
  }
  let kisTonu = [1, 1, 1];

  // ---- vuruş: ışın (o, d birim) → en yakın isabet { h, t, bolge } ----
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
      // yerel uzay: öteleme + yön (eğim yok sayılır); yatan hayvan alçakta
      const c = Math.cos(-h.yon), s = Math.sin(-h.yon), olcek = h.olcek, T0 = h.T;
      const ox = ((o.x - h.x) * c + (o.z - h.z) * s) / olcek, oz = (-(o.x - h.x) * s + (o.z - h.z) * c) / olcek, oy = (o.y - h.y) / olcek + h.yat * T0.yatAlcak;
      const dx = d.x * c + d.z * s, dz = -d.x * s + d.z * c, dy = d.y;
      let t = kapsul(ox, oy, oz, dx, dy, dz, ...T0.govde), bolge = 'govde';
      const tb = kure(ox, oy, oz, dx, dy, dz, ...T0.bas); if (tb < t) { t = tb; bolge = 'bas'; }
      if (T0.boyun) { const tn = kapsul(ox, oy, oz, dx, dy, dz, ...T0.boyun); if (tn < t) { t = tn; bolge = 'boyun'; } }
      if (!Number.isFinite(t)) continue;
      // yerel isabet noktası (+z ileri): rapor çizimi ve bölge (gövdede: göğüs/kalp-akciğer, omuz, sırt, karın, but)
      const lp = [ox + dx * (t + 0.05), oy + dy * (t + 0.05), oz + dz * (t + 0.05)];
      if (bolge === 'govde') bolge = T0.bolge(lp);
      t *= olcek;
      if (t <= maxT && (!en || t < en.t)) en = { h, t, bolge, lp };
    }
    return en;
  }
  // isabet uygula → 'oldu' | 'yarali'. Büyük av: baş, boyun, sırt (omurga) → düşer; kalp-akciğer → geyik düşer, domuz ve ayı biraz
  // koşar; karın → uzun kaçar, but → kısa kaçar, sonra düşer. Yaralı domuz ve ayı yakındaki avcıya saldırabilir.
  // Vuruş bilgisi (h.vurus) raporda ve satışta: bölge, yerel nokta(lar), uzaklık, silah
  function isabet(sonuc, mesafe, silah = 'tufek') {
    const h = sonuc.h, b = sonuc.bolge;
    h.olumMesafe = mesafe;
    h.vurus = { bolge: b, noktalar: [sonuc.lp], mesafe, silah, saçma: 0 };
    const kucuk = h.tur === 'tavsan' || h.tur === 'tilki';
    kanDamlat(h, kucuk ? 2 : 5, kucuk ? 0.2 : 0.6, kucuk ? 0.06 : 0.1); // vurulduğu yerde kan sıçrar
    let sure = 0;
    if (!kucuk && b !== 'bas' && b !== 'boyun' && b !== 'sirt') {
      if (b === 'karin') sure = 7 + rnd() * 5;
      else if (b === 'arka') sure = 3.5 + rnd() * 3;
      else if (b === 'kalp' && (h.tur === 'domuz' || h.tur === 'ayi')) sure = 2.5 + rnd() * 3; // kalbinden vurulan domuz biraz koşar
      else if (b === 'omuz' && h.tur === 'ayi') sure = 4 + rnd() * 3;
      else if (b === 'on' && h.tur === 'kurt' && rnd() < 0.4) sure = 2 + rnd() * 2;
    }
    if (h.tur === 'kurt' && b === 'arka') sure = 3 + rnd() * 2;
    if (sure > 0) {
      h.durum = 'yarali'; h.sure = sure; h.kacYon = h.yon + (rnd() - 0.5) * 1.2; h.yarali = 1; h.saldiriT = undefined;
      h.kanGuc = b === 'karin' ? 0.55 : b === 'kalp' ? 1.0 : 0.8;
      if (h.suru) for (const u of h.suru.uyeler) if (u !== h && !u.olu) kacisBaslat(u, h.x - Math.sin(h.yon) * 8, h.z - Math.cos(h.yon) * 8);
      return 'yarali';
    }
    olumBaslat(h);
    return 'oldu';
  }

  // saçma (çifte): her hayvana değen saçma taneleri. Tavşan (2+) ve tilki (3+ tane) düşer; büyük avı saçma düşürmez, ürkütür
  function isabetSacma(h, taneler, mesafe) {
    if (h.olu) return 'yok';
    if (h.tur !== 'tavsan' && h.tur !== 'tilki') { h.sacmaYedi = true; kacisBaslat(h, h.x - Math.sin(h.yon) * 10, h.z - Math.cos(h.yon) * 10, 1.3); return 'urktu'; }
    if (taneler.length >= (h.tur === 'tilki' ? 3 : 2) || rnd() < 0.5) {
      h.olumMesafe = mesafe;
      h.vurus = { bolge: 'sacma', noktalar: taneler.map((q) => q.lp), mesafe, silah: 'cifte', saçma: taneler.length };
      kanDamlat(h, 2, 0.2, 0.05);
      olumBaslat(h); return 'oldu';
    }
    h.kanGuc = 0.35; kanDamlat(h, 1, 0.1, 0.05);
    kacisBaslat(h, h.x - Math.sin(h.yon) * 5, h.z - Math.cos(h.yon) * 5); return 'kacti';
  }

  return {
    grup, liste, isabetSacma,
    doldur, guncelle, yaz, vur, isabet, silahSesi, sil,
    kisAyarla(kis) { // kış postu: daha gri-kahve; ayı kış uykusunda (kış gelince sahadan çekilir)
      kisTonu = kis ? [0.86, 0.86, 0.9] : [1, 1, 1]; kisMi = kis;
      if (kis) for (const h of liste.filter((q) => q.tur === 'ayi' && !q.olu)) sil(h);
    },
    enYakinOlu(x, z, r = 2.6) { let en = null, ed = r; for (const h of liste) if (h.olu && h.dusme > 0.6) { const dd = Math.hypot(h.x - x, h.z - z); if (dd < ed) { ed = dd; en = h; } } return en; },
    sayim() { const s = {}; for (const t of Object.keys(TUR)) s[t] = 0; for (const h of liste) if (!h.olu) s[h.tur]++; return s; },
    get saat() { return saat; },
  };
}
