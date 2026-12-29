// Büyük lüks arazi aracının tekerleği (merkez orijinde, eksen X, jant yüzü +X): 285/35 R24 lastik, on çift çatallı ince kollu parlak
// siyah jant (kollar göbekte beşer ikili, aralarında bijon), kenarda ince parlak çizgi, delikli büyük disk, altı pistonlu siyah kaliper.
import * as THREE from './lib/three.module.js';
import { M, Yigin } from './arac-ortak.js';
import { yaz } from './arac-yuzey.js';
import { R_TEKER } from './arac-buyuksuv-yuzey.js';
import { orgu } from './arac-buyuksuv-parca.js';
import { isaret } from './arac-buyuksuv-yuz.js';

export function tekerYigini(L, sade) {
  const y = new Yigin(), seg = L === 2 ? 72 : sade ? [12, 20][L] : 28, RJ = 0.3270, RD = R_TEKER, W = 0.1425;
  const torna = (prof, renk, m, s = seg) => { y.ayar(renk, m); y.geo(new THREE.LatheGeometry(prof.map(([r, x]) => new THREE.Vector2(r, -x)), s).rotateZ(Math.PI / 2)); };
  const ek = (uc) => yaz(y, uc, { yan: 1 });
  // ---- lastik: ince yanak, geniş sırt
  const yarim = [[RJ - 0.002, 0.1345], [0.3300, 0.1400], [0.3340, 0.1436], [0.3450, 0.1468], [0.3600, 0.1470], [0.3740, 0.1440], [0.3860, 0.1365], [0.3945, 0.1245], [0.3990, 0.1090], [RD - 0.0010, 0.0880], [RD, 0.0500]];
  torna(L === 2 ? [...yarim, ...yarim.slice().reverse().map(([r, x]) => [r, -x])] : L === 1 && !sade ? [[RJ - 0.002, 0.136], [0.345, 0.1465], [0.374, 0.144], [0.3945, 0.1245], [RD, 0.085], [RD, -0.085], [0.390, -0.130], [RJ, -0.140]] : [[RJ - 0.002, 0.137], [0.374, 0.145], [RD, 0.095], [RD, -0.095], [0.374, -0.140]], '#0f1011', M.LASTIK);
  if (L === 2) {
    for (const [r, x] of [[0.3385, 0.1454], [0.3710, 0.1452], [0.3800, 0.1410]]) torna([[r - 0.0014, x - 0.0010], [r, x + 0.0009], [r + 0.0014, x - 0.0013]], '#17181a', [0.80, 0]); // yanak halkaları
    y.ayar('#050506', M.LASTIK); for (const [x, w] of [[0.082, 0.007], [0.030, 0.0105], [-0.026, 0.0105], [-0.080, 0.0085]]) y.geo(new THREE.CylinderGeometry(RD + 0.0005, RD + 0.0005, w, 72, 1, true).rotateZ(Math.PI / 2).translate(x, 0, 0)); // sırt kanalları
    for (let i = 0; i < 66; i++) { // omuz ve iç bloklarda eğik yivler
      const m = new THREE.Matrix4().makeRotationX(i / 66 * Math.PI * 2); y.geo(new THREE.PlaneGeometry(0.036, 0.0040).rotateX(-Math.PI / 2).rotateY(0.30).rotateZ(-0.118).translate(0.1060, RD - 0.0020, 0), m);
      y.geo(new THREE.PlaneGeometry(0.044, 0.0036).rotateX(-Math.PI / 2).rotateY(-0.42).translate(-0.053, RD + 0.0002, 0), m); y.geo(new THREE.PlaneGeometry(0.034, 0.0030).rotateX(-Math.PI / 2).rotateY(0.42).translate(0.057, RD + 0.0002, 0.006), m);
    }
    for (let i = 0; i < 120; i++) { const m = new THREE.Matrix4().makeRotationX(i / 120 * Math.PI * 2); y.ayar('#1b1c1e', [0.82, 0]); y.geo(new THREE.PlaneGeometry(0.0010, 0.0075).rotateY(Math.PI / 2).translate(0.14735, 0.3545, 0), m); } // yanaktaki ince tarama
  }
  // ---- jant dudağı ve kovası
  const SY = '#0a0a0c', SM = [0.13, 0.35];
  torna(L === 2 ? [[RJ - 0.0230, 0.1120], [RJ - 0.0180, 0.1265], [RJ - 0.0120, 0.1345], [RJ - 0.0060, 0.1385]] : [[RJ - 0.022, 0.112], [RJ - 0.006, 0.1385]], SY, SM);
  torna(L === 2 ? [[RJ - 0.0060, 0.1385], [RJ - 0.0025, 0.1408], [RJ + 0.0010, 0.1414]] : [[RJ - 0.006, 0.1385], [RJ + 0.001, 0.1414]], '#6f747b', [0.20, 0.92]); // ince parlak çizgi
  torna([[RJ + 0.0010, 0.1414], [RJ + 0.0045, 0.1395], [RJ + 0.0035, 0.1330]], SY, SM);
  torna(L === 2 ? [[RJ - 0.0300, -0.1200], [RJ - 0.0360, -0.0300], [RJ - 0.0330, 0.0400], [RJ - 0.0300, 0.0850], [RJ - 0.0230, 0.1120]] : [[RJ - 0.034, -0.10], [RJ - 0.034, 0.04], [RJ - 0.022, 0.112]], '#0d0e10', [0.30, 0.45]); // kova: yüzü eksene bakar
  y.ayar('#070708', M.DOKULU); y.geo(new THREE.CircleGeometry(RJ - 0.030, [10, 18, 40][L]).rotateY(Math.PI / 2).translate(-0.050, 0, 0)); y.geo(new THREE.CircleGeometry(RJ - 0.004, [10, 14, 32][L]).rotateY(-Math.PI / 2).translate(-0.090, 0, 0));
  // ---- fren diski ve kaliper
  y.ayar('#8b8f95', M.DISK);
  if (L < 2) { if (!sade || L) y.geo(new THREE.CircleGeometry(0.208, 18).rotateY(Math.PI / 2).translate(0.030, 0, 0)); }
  else {
    y.geo(new THREE.RingGeometry(0.108, 0.208, 64, 1).rotateY(Math.PI / 2).translate(0.036, 0, 0)); y.ayar('#4b4e53', M.DISK); y.geo(new THREE.CylinderGeometry(0.208, 0.208, 0.034, 64, 1, true).rotateZ(Math.PI / 2).translate(0.019, 0, 0));
    y.ayar('#131416', [0.5, 0.3]); y.geo(new THREE.CylinderGeometry(0.106, 0.112, 0.030, 36).rotateZ(-Math.PI / 2).translate(0.030, 0, 0));
    y.ayar('#0c0d0e', M.DISK); for (let i = 0; i < 24; i++) for (let k = 0; k < 3; k++) { const a = (i / 24 + k * 0.0155) * Math.PI * 2, r = 0.128 + k * 0.030; y.geo(new THREE.CircleGeometry(0.0042, 8).rotateY(Math.PI / 2).translate(0.0363, Math.cos(a) * r, Math.sin(a) * r)); }
    y.s = 1; { // kaliper: aracın arkasına bakan yanda yay biçimli blok
      const n = 12, KE = [[0.148, 0.045], [0.150, 0.062], [0.160, 0.072], [0.176, 0.0745], [0.206, 0.0740], [0.222, 0.0690], [0.232, 0.0560], [0.233, 0.0100], [0.148, 0.0100]];
      y.ayar('#0c0c0e', [0.16, 0.20]); ek(orgu(n + 1, KE.length, (i, j) => { const t = i / n * 2 - 1, a = -Math.PI / 2 + t * 0.62 + 0.10, u = 1 - 0.10 * Math.pow(Math.abs(t), 6), [r, x] = KE[j]; return [0.010 + (x - 0.010) * u, Math.cos(a) * (0.19 + (r - 0.19) * u), Math.sin(a) * (0.19 + (r - 0.19) * u)]; }, { kapali: true, bas: true, son: true, keskin: [0, 7, 8] }));
      y.ayar('#c4c8cd', M.KROM); const a0 = -Math.PI / 2 + 0.10; isaret(y, new THREE.Matrix4().makeBasis(new THREE.Vector3(0, Math.cos(a0 + Math.PI / 2), Math.sin(a0 + Math.PI / 2)).negate(), new THREE.Vector3(0, -Math.cos(a0), -Math.sin(a0)).negate(), new THREE.Vector3(1, 0, 0)).setPosition(0.0746, Math.cos(a0) * 0.191, Math.sin(a0) * 0.191), 0.019, 0.0008);
    } y.s = 0;
  }
  // ---- kollar: on gövde kolu, her biri iki uca çatallanır
  const TAM = [[-1, -0.036], [-0.84, -0.0046], [-0.56, 0], [0.56, 0], [0.84, -0.0046], [1, -0.036]], AZ = [[-1, -0.026], [-0.62, 0], [0.62, 0], [1, -0.026]], KES = L === 2 ? TAM : AZ;
  const kol = (A, B, xa, xb, wa, wb, n, cuk = 0) => { // A, B: [y, z]; xa, xb: ön yüzün x'i; wa, wb: yarı taban genişliği
    const d = [B[0] - A[0], B[1] - A[1]], l = Math.hypot(...d), s = [-d[1] / l, d[0] / l];
    y.ayar(SY, SM); ek(orgu(n + 1, KES.length, (i, j) => { const t = i / n, w = wa + (wb - wa) * t, u = KES[j][0] * w; return [xa + (xb - xa) * t - cuk * Math.sin(Math.PI * t) + KES[j][1], A[0] + d[0] * t + s[0] * u, A[1] + d[1] * t + s[1] * u]; }, { bak: [1, 0, 0], keskin: true }));
  };
  const yer = (r, a) => [Math.cos(a) * r, Math.sin(a) * r], D = Math.PI / 180, RC = 0.192, RU = RJ - 0.013;
  if (sade && L === 0) for (let i = 0; i < 10; i++) { const a = i * 36 * D; y.ayar('#17181b', SM); const A = yer(0.05, a - 0.12), B2 = yer(0.05, a + 0.12), C2 = yer(RU, a + 0.10), D2 = yer(RU, a - 0.10); y.ucgen([0.098, ...A], [0.126, ...D2], [0.126, ...C2], [1, 0, 0]); y.ucgen([0.098, ...A], [0.126, ...C2], [0.098, ...B2], [1, 0, 0]); }
  else for (let i = 0; i < 5; i++) for (const s of [-1, 1]) {
    const g = i * 72 * D, a = g + s * 18 * D, J = yer(RC, a), H = yer(0.058, g + s * 11 * D); kol(H, J, 0.0900, 0.1080, 0.0125, 0.0108, L === 2 ? 5 : 1, 0.0030);
    for (const k of [-1, 1]) kol(yer(RC - 0.007, a + k * 0.4 * D), yer(RU, a + k * 9 * D), 0.1078, 0.1330, 0.0090, 0.0082, L === 2 ? 4 : 1, 0.0015);
  }
  // ---- göbek: bijon yuvaları, kapak, çift doruk
  torna(L === 2 ? [[0.036, 0.0760], [0.056, 0.0750], [0.074, 0.0710], [0.082, 0.0620], [0.084, 0.0350]] : [[0, 0.088], [0.066, 0.084], [0.080, 0.05]], SY, SM, [8, 12, 40][L]);
  if (L > 0 && !sade) for (let i = 0; i < 10; i++) {
    const a = i * 36 * D, [cy, cz] = yer(0.0635, a), t = i % 2 === 0; y.ayar('#040405', M.SIYAH); y.geo(new THREE.CircleGeometry(0.0125, L === 2 ? 18 : 6).rotateY(Math.PI / 2).translate(0.0762, cy, cz));
    if (L === 2) { y.ayar(t ? '#a4a9b0' : '#33363b', t ? M.KROM : [0.3, 0.6]); y.geo(new THREE.CylinderGeometry(t ? 0.0072 : 0.0050, t ? 0.0084 : 0.0062, 0.011, 6).rotateZ(-Math.PI / 2).translate(0.0800, cy, cz)); }
  }
  y.ayar(SY, SM); y.geo(new THREE.CylinderGeometry(0.0335, 0.0365, 0.016, [8, 12, 40][L]).rotateZ(-Math.PI / 2).translate(0.0890, 0, 0));
  if (L === 2) { torna([[0.0268, 0.0972], [0.0282, 0.0985], [0.0296, 0.0972]], '#c9cdd2', M.KROM, 40); y.ayar('#d5d9de', M.KROM); isaret(y, new THREE.Matrix4().makeRotationY(Math.PI / 2).setPosition(0.0971, 0.0015, 0), 0.0200, 0.0012); }
  return y;
}
