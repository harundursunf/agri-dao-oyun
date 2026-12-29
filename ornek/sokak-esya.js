// Sokak ve çarşı eşyaları (kodla, marka/logo yok): aydınlatma direği, çöp konteyneri ve kutusu, bank, beton elektrik direği,
// manav tezgâhı, simit arabası, çay ocağı, dolmuş durağı, trafik ışığı, benzinlik, dükkân önü eşyaları.
// Parçalar makine-orgu.js'teki takımla (pahlı kutu, torna, boru) örülür; her eşya köşe renkli tek geometridir ve kasabanın
// 'bina' malzemesiyle çizilir (kar ve ıslaklık oradan gelir). Eksenler: +Z ön, +Y yukarı; taban y = 0. Birim metre.
import * as THREE from './lib/three.module.js';
import { Orgu, yuzey, yuvar, serit, egri, yayNokta } from './makine-orgu.js';

const R = {}, r = (hex) => (R[hex] ??= yuzey(hex, 0.6, 0, 0));
const PI = Math.PI;
const kur = (ciz, mobil = false) => { const e = Orgu.sade; Orgu.sade = mobil; const o = new Orgu(); ciz(o); Orgu.sade = e; return o; };
export const esyaGeo = (ciz, mobil = false) => kur(ciz, mobil).duzGeometri();

// ---------------- aydınlatma direği (6,3 m; lamba yüzü sokak.js 'lamba_basi': 0; 6,16; 1,24) ----------------
// galvaniz: Doğubayazıt'ın direği (videolar v04, v05): ince, açık gri, hafif yukarı bakan düz tek kol, yassı başlık
export function direkCiz(o, galvaniz = false) {
  if (galvaniz) {
    const G = r('#b3b7b6'), K = r('#8d9394'), B = r('#c6cac8');
    o.kutu(K, 0.36, 0.03, 0.36, [0, 0.015, 0], { pah: 0 });
    o.torna(G, [[0, 0.105], [0.5, 0.1], [0.56, 0.08], [3.2, 0.064], [6.02, 0.046]], 10, [0, 0.03, 0, 0, 0, PI / 2]);
    o.kutu(K, 0.1, 0.32, 0.02, [0, 0.85, -0.086], { pah: 0 });
    o.boru(G, [[0, 5.94, 0], [0, 6.01, 0.14], [0, 6.21, 0.96]], 0.032, 4, 6);
    o.profil(B, yuvar([[0.86, 6.185, 0.02], [1.52, 6.188, 0.03], [1.52, 6.235, 0.03], [1.12, 6.28, 0.08], [0.88, 6.272, 0.03]], 0.02, 2), 0.26, null, { pah: 0.02 });
    return;
  }
  const G = r('#878d92'), K = r('#5d6368');
  o.kutu(K, 0.34, 0.03, 0.34, [0, 0.015, 0], { pah: 0 });
  o.torna(G, [[0, 0.1], [0.55, 0.095], [0.62, 0.072], [4.6, 0.05], [5.5, 0.044]], 8, [0, 0.03, 0, 0, 0, PI / 2]);
  o.kutu(K, 0.09, 0.3, 0.02, [0, 0.85, -0.082], { pah: 0 });
  o.boru(G, [[0, 5.5, 0], [0, 5.95, 0.08], [0, 6.2, 0.36], [0, 6.26, 0.95]], 0.036, 6, 6);
  o.profil(K, yuvar([[0.86, 6.2, 0.02], [1.52, 6.18, 0.03], [1.48, 6.26, 0.05], [1.2, 6.34, 0.1], [0.9, 6.31, 0.04]], 0.03, 2), 0.27, null, { pah: 0.02 });
}
export function direkSadeCiz(o, galvaniz = false) { // uzaktakiler: ayrıntılının içinde kalan ince hâl (yakinGiydir)
  if (galvaniz) {
    o.torna(r('#b3b7b6'), [[0.03, 0.084], [0.56, 0.068], [6.0, 0.036]], 5, [0, 0, 0, 0, 0, PI / 2]);
    o.kutu(r('#b3b7b6'), 0.042, 0.042, 0.92, [0, 6.105, 0.54, -0.24], { pah: 0 }); o.kutu(r('#c6cac8'), 0.22, 0.05, 0.58, [0, 6.225, 1.18], { pah: 0 }); return;
  }
  const G = r('#878d92'), K = r('#5d6368');
  o.torna(G, [[0.03, 0.08], [0.7, 0.056], [5.5, 0.036], [5.86, 0.03]], 5, [0, 0, 0, 0, 0, PI / 2]);
  o.kutu(G, 0.045, 0.045, 0.94, [0, 6.05, 0.44, -0.464], { pah: 0 }); o.kutu(K, 0.22, 0.07, 0.5, [0, 6.235, 1.17], { pah: 0 });
}
// ---------------- çöp konteyneri (galvaniz, kubbe kapaklı, 4 teker) ----------------
export function konteynerCiz(o) {
  const G = r('#8d9498'), K = r('#5c6367'), S = r('#26282a'), a = [[-0.33, 0.24], [0.33, 0.24], [0.43, 0.98], [-0.43, 0.98]];
  o.profil(G, yuvar(a, 0.03, 1), 1.22, null, { pah: 0.02 });
  for (const s of [1, -1]) { // yanlarda ağız çerçevesi, kaldırma mili, dikey bükümler
    o.kutu(K, 0.03, 0.06, 0.92, [s * 0.63, 0.98, 0], { pah: 0 }); o.silindir(K, 0.035, 0.16, 8, [s * 0.7, 0.86, 0], { pah: 0 });
    for (const x of [0.2, 0.46]) o.kutu(G, 0.05, 0.7, 0.03, [s * x, 0.6, 0.39, 0.134], { pah: 0 });
    for (const x of [0.2, 0.46]) o.kutu(G, 0.05, 0.7, 0.03, [s * x, 0.6, -0.39, -0.134], { pah: 0 });
  }
  o.kutu(K, 1.3, 0.05, 0.04, [0, 0.99, 0.45], { pah: 0 }); o.kutu(K, 1.3, 0.05, 0.04, [0, 0.99, -0.45], { pah: 0 });
  o.profil(r('#7d858a'), yayNokta(0, 0.98, 0.44, 0, PI, 9).map(([z, y]) => [z, 0.99 + (y - 0.98) * 0.72]), 1.24, null, { pah: 0.015, yum: 0.5 });
  o.boru(S, [[-0.3, 1.2, 0.33], [-0.3, 1.24, 0.39], [0.3, 1.24, 0.39], [0.3, 1.2, 0.33]], 0.014, 5, 6, true);
  for (const x of [-0.5, 0.5]) for (const z of [-0.26, 0.26]) { o.silindir(S, 0.085, 0.05, 10, [x, 0.085, z], { pah: 0 }); o.kutu(K, 0.075, 0.14, 0.04, [x, 0.18, z], { pah: 0 }); }
}
export function konteynerSadeCiz(o) {
  const G = r('#8d9498'), S = r('#26282a');
  o.alti(G, [[-0.58, 0.26, -0.31], [0.58, 0.26, -0.31], [-0.58, 0.97, -0.4], [0.58, 0.97, -0.4], [-0.58, 0.26, 0.31], [0.58, 0.26, 0.31], [-0.58, 0.97, 0.4], [0.58, 0.97, 0.4]], 0);
  o.profil(r('#7d858a'), yayNokta(0, 0.98, 0.42, 0, PI, 4).map(([z, y]) => [z, 0.98 + (y - 0.98) * 0.68]), 1.18, null, { pah: 0, yum: 0.4 });
  for (const x of [-0.5, 0.5]) o.kutu(S, 0.045, 0.14, 0.62, [x, 0.09, 0], { pah: 0 });
}
// ---------------- sokak çöp kutusu ve bank ----------------
export function copKutusuCiz(o) {
  const K = r('#33393c'), Y = r('#3f5a45');
  o.kutu(K, 0.24, 0.02, 0.24, [0, 0.01, 0], { pah: 0 }); o.dikey(K, 0.035, 1.12, 8, 0, 0.56, 0, { pah: 0 });
  o.torna(Y, [[0, 0], [0, 0.15], [0.5, 0.19], [0.53, 0.2], [0.55, 0.19], [0.55, 0.16, r('#121314')], [0.4, 0.15, r('#121314')], [0.4, 0, r('#121314')]], 14, [0, 0.36, 0.24, 0, 0, PI / 2]);
  for (const y of [0.44, 0.78]) o.torna(K, [[-0.015, 0.17 + (y - 0.36) * 0.08], [-0.015, 0.18 + (y - 0.36) * 0.08], [0.015, 0.18 + (y - 0.36) * 0.08], [0.015, 0.17 + (y - 0.36) * 0.08]], 14, [0, y, 0.24, 0, 0, PI / 2]);
  o.torna(K, [[0, 0.23], [0.02, 0.23], [0.07, 0.12], [0.08, 0]], 14, [0, 1.12, 0.2, 0, 0, PI / 2]);
}
export function bankCiz(o, w = 1.7) {
  const D = r('#2b2f31'), A = r('#8a5a34'), B = r('#7c4f2d');
  for (const s of [1, -1]) { // döküm ayak: kolçaklı
    o.profil(D, serit(egri([[0.26, 0.0], [0.2, 0.2], [0.24, 0.4], [-0.02, 0.4], [-0.2, 0.38], [-0.26, 0.6], [-0.32, 0.86]], 2), 0.045), 0.05, [s * (w / 2 - 0.14), 0, 0], { pah: 0.008 });
    o.profil(D, serit(egri([[-0.2, 0.38], [-0.14, 0.2], [-0.24, 0.0]], 3), 0.045), 0.05, [s * (w / 2 - 0.14), 0, 0], { pah: 0.008 });
    o.profil(D, serit(egri([[0.24, 0.4], [0.27, 0.6], [0.05, 0.66], [-0.27, 0.64]], 2), 0.035), 0.045, [s * (w / 2 - 0.14), 0, 0], { pah: 0.008 });
  }
  for (let i = 0; i < 5; i++) o.kutu(i % 2 ? A : B, w, 0.035, 0.078, [0, 0.445, 0.21 - i * 0.098], { pah: 0.008 });
  for (let i = 0; i < 4; i++) o.kutu(i % 2 ? B : A, w, 0.075, 0.032, [0, 0.52 + i * 0.1, -0.22 - i * 0.03, -0.26], { pah: 0.008 });
}

// ---------------- beton elektrik direği (8,4 m) ----------------
export const DIREK_BOY = 8.4;
export function elektrikDirekCiz(o, sade = false) {
  const B = r('#a9a69e'), Bk = r('#8f8c85'), D = r('#6f7174'), P = r('#70402a');
  if (sade) { // uzaktan görünen hâl: ayrıntılının içinde kalır
    o.torna(B, [[0, 0.145], [DIREK_BOY - 0.03, 0.084]], 6, [0, 0, 0, 0, 0, PI / 2]); o.kutu(D, 0.08, 0.1, 1.7, [0.13, DIREK_BOY - 0.45, 0], { pah: 0 }); return;
  }
  o.torna(B, [[0, 0.17], [1.1, 0.158, Bk], [DIREK_BOY - 0.02, 0.1], [DIREK_BOY, 0.085], [DIREK_BOY, 0]], 10, [0, 0, 0, 0, 0, PI / 2]);
  o.kutu(D, 0.09, 0.11, 1.72, [0.13, DIREK_BOY - 0.45, 0], { pah: 0 });
  for (const s of [1, -1]) o.cubuk(D, [0.13, DIREK_BOY - 0.95, s * 0.05], [0.13, DIREK_BOY - 0.5, s * 0.62], 0.018, 0.018, 4, true);
  o.kutu(D, 0.3, 0.06, 0.05, [0, DIREK_BOY - 0.45, 0.12], { pah: 0 }); o.kutu(D, 0.3, 0.06, 0.05, [0, DIREK_BOY - 0.45, -0.12], { pah: 0 });
  for (const z of [-0.7, 0, 0.7]) o.torna(P, [[0, 0.02], [0.06, 0.02], [0.07, 0.055], [0.12, 0.05], [0.13, 0.03], [0.15, 0.045], [0.2, 0.035], [0.225, 0]], 7, [0.13, DIREK_BOY - 0.4, z, 0, 0, PI / 2], { yum: 0.4 });
  o.kutu(r('#e2bd2c'), 0.012, 0.2, 0.16, [-0.166, 2.35, 0], { pah: 0 }); o.kutu(r('#1c1c1c'), 0.014, 0.09, 0.035, [-0.168, 2.35, 0, 0.3], { pah: 0 }); // uyarı levhası
}

// ---------------- manav: basamaklı tezgâh, kasalar, meyve sebze ----------------
const MEYVE = [['#c9281f', 0.045, 1], ['#e98a1c', 0.048, 1], ['#e2c22d', 0.043, 1.25], ['#5f9a2f', 0.047, 1], ['#c1301f', 0.052, 0.86], ['#4b2a4c', 0.046, 1.7], ['#8f7a3f', 0.05, 1.2], ['#3f7d2c', 0.034, 2.6], ['#d8551c', 0.03, 3.2], ['#b9c94a', 0.055, 0.8]]; // elma, portakal, limon, yeşil elma, domates, patlıcan, patates, salatalık, havuç, lahana
export function kasaCiz(o, x, y, z, i, eg = 0, en = 0.5, d = 0.36, dolu = 1) {
  const [renk, mr, uz] = MEYVE[i % MEYVE.length], A = r(i % 3 === 1 ? '#2f6b8e' : '#a77b48'), m = r(renk), kk = r('#' + new THREE.Color(renk).multiplyScalar(0.72).getHexString());
  o.yer([x, y, z, eg], () => {
    o.kutu(A, en, 0.016, d, [0, 0.01, 0], { pah: 0 });
    for (const s of [1, -1]) { for (const h of [0.05, 0.12]) { o.kutu(A, en, 0.05, 0.012, [0, h, s * d / 2], { pah: 0 }); o.kutu(A, 0.012, 0.05, d, [s * en / 2, h, 0], { pah: 0 }); } for (const t of [1, -1]) o.kutu(A, 0.03, 0.15, 0.03, [s * (en / 2 - 0.015), 0.075, t * (d / 2 - 0.015)], { pah: 0 }); }
    if (!dolu) return;
    const g = Orgu.sade ? new THREE.IcosahedronGeometry(1, 0) : new THREE.SphereGeometry(1, 7, 5); if (Orgu.sade) { const p = g.attributes.position, n = g.attributes.normal; for (let k = 0; k < p.count; k++) n.setXYZ(k, p.getX(k), p.getY(k), p.getZ(k)); }
    const nx = Math.max(2, Math.round((en - 0.04) / (mr * 2.05))), nz = Math.max(2, Math.round((d - 0.04) / (mr * 2.05 * uz)));
    o.kutu(kk, en - 0.03, 0.06, d - 0.03, [0, 0.09, 0], { pah: 0 });
    for (let a = 0; a < nx; a++) for (let b = 0; b < nz; b++) { const h = Math.sin(a * 12.9 + b * 78.2 + i * 3.1) * 0.5 + 0.5, kub = 1 - ((a + 0.5) / nx * 2 - 1) ** 2 * 0.5 - ((b + 0.5) / nz * 2 - 1) ** 2 * 0.5; o.geo(h < 0.3 ? kk : m, g, [(-0.5 + (a + 0.5) / nx) * (en - 0.05) + (h - 0.5) * 0.012, 0.115 + kub * 0.045 + h * 0.012, (-0.5 + (b + 0.5) / nz) * (d - 0.05), h * 0.6, h * 3, 0], [mr, mr * 0.95, mr * uz]); }
    o.kutu(r('#f4e9a8'), 0.13, 0.085, 0.006, [en * 0.18, 0.225, -d * 0.3, -0.25], { pah: 0 }); o.kutu(r('#8a2a20'), 0.085, 0.018, 0.008, [en * 0.18, 0.232, -d * 0.3 + 0.003, -0.25], { pah: 0 }); // fiyat kartı
  });
}
export function manavCiz(o, { en = 2.2, tente = false, renk = '#2f7a3a' } = {}) {
  const A = r('#7a5433'), n = Math.max(2, Math.round(en / 0.55)), w = en / n;
  for (const s of [1, -1]) o.profil(A, [[-0.42, 0], [-0.36, 0], [-0.36, 0.86], [0.42, 0.42], [0.42, 0], [0.48, 0], [0.48, 0.46], [-0.42, 0.98]], 0.04, [s * (en / 2 - 0.03), 0, 0], { pah: 0 });
  o.kutu(r('#355f3b'), en, 0.36, 0.015, [0, 0.22, 0.44], { pah: 0 }); // yeşil örtü
  for (let k = 0; k < 2; k++) for (let i = 0; i < n; i++) kasaCiz(o, -en / 2 + w * (i + 0.5), k ? 0.7 : 0.47, k ? -0.12 : 0.26, i + k * n + (en > 2.5 ? 3 : 0), 0.42, w - 0.04, 0.38);
  for (let i = 0; i < 2; i++) kasaCiz(o, en / 2 + 0.35, i * 0.17, 0.12, 6 + i, 0, 0.5, 0.36, i === 1); // yanda yerde duran kasalar
  o.dikey(r('#c9ccce'), 0.012, 0.5, 6, -en / 2 + 0.3, 1.2, -0.3, { pah: 0 }); o.torna(r('#d6d9db'), [[0, 0], [0, 0.12], [0.03, 0.14], [0.035, 0.13], [0.01, 0.1], [0.01, 0]], 14, [-en / 2 + 0.3, 0.98, -0.3, 0, 0, PI / 2]); // terazi
  if (tente) {
    const T = [r(renk), r('#ece7da')], p = 12, pw = (en + 0.5) / p;
    for (const s of [1, -1]) { o.dikey(r('#6d7276'), 0.022, 2.2, 6, s * (en / 2 + 0.15), 1.1, 0.75, { pah: 0 }); o.dikey(r('#6d7276'), 0.022, 2.5, 6, s * (en / 2 + 0.15), 1.25, -0.55, { pah: 0 }); }
    for (let i = 0; i < p; i++) { const x = -en / 2 - 0.25 + pw * (i + 0.5); o.kutu(T[i % 2], pw, 0.014, 1.56, [x, 2.36, 0.12, 0.2], { pah: 0 }); o.kutu(T[i % 2], pw, 0.18, 0.012, [x, 2.12, 0.885], { pah: 0 }); }
  }
}

// ---------------- çay masası, simit arabası, çay ocağı ----------------
export function cayMasasiCiz(o, { x = 0, z = 0, tabure = 3, renk = '#a8683a' } = {}) {
  const D = r('#33383b'), A = r(renk);
  o.yer([x, 0, z], () => {
    o.kutu(A, 0.62, 0.03, 0.62, [0, 0.52, 0], { pah: 0.01 }); for (const s of [1, -1]) for (const t of [1, -1]) o.cubuk(D, [s * 0.27, 0, t * 0.27], [s * 0.22, 0.5, t * 0.22], 0.014, 0.014, 5, true);
    for (let i = 0; i < tabure; i++) o.yer([0, 0, 0, 0, (i / tabure) * PI * 2 + 0.4, 0], () => o.yer([0, 0, 0.58], () => { // alçak hasır tabure
      o.kutu(r('#c79a55'), 0.31, 0.045, 0.31, [0, 0.33, 0], { pah: 0.014 }); for (const s of [1, -1]) for (const t of [1, -1]) o.cubuk(r('#6b4426'), [s * 0.14, 0, t * 0.14], [s * 0.125, 0.33, t * 0.125], 0.016, 0.016, 5, true);
      for (const s of [1, -1]) o.kutu(r('#6b4426'), 0.018, 0.02, 0.26, [s * 0.133, 0.14, 0], { pah: 0 });
    }));
    for (const [bx, bz] of [[0.12, 0.14], [-0.15, -0.05]]) { o.torna(r('#eeeae0'), [[0, 0], [0, 0.05], [0.008, 0.055], [0.008, 0]], 10, [bx, 0.536, bz, 0, 0, PI / 2]); o.torna(r('#9c3d14'), [[0, 0], [0, 0.02], [0.03, 0.016], [0.075, 0.025], [0.075, 0]], 8, [bx, 0.545, bz, 0, 0, PI / 2], { yum: 0.4 }); }
  });
}
export function cayOcagiCiz(o) {
  const A = r('#6d4529'), P = r('#c9ccd0'), B = r('#b5703a');
  o.kutu(A, 1.7, 0.86, 0.68, [0, 0.45, 0], { pah: 0.02 }); for (let i = 0; i < 4; i++) o.kutu(r('#835733'), 0.36, 0.66, 0.02, [-0.6 + i * 0.4, 0.46, 0.345], { pah: 0.006 }); o.kutu(P, 1.78, 0.045, 0.76, [0, 0.905, 0], { pah: 0.012 });
  const T = [0, 0, 0, 0, 0, PI / 2], tt = (x, y, z) => [x, y, z, ...T.slice(3)]; // semaver
  o.torna(B, [[0, 0], [0, 0.17], [0.04, 0.17], [0.07, 0.12], [0.13, 0.11], [0.2, 0.17], [0.42, 0.19], [0.5, 0.17], [0.54, 0.1], [0.62, 0.09], [0.66, 0.11], [0.68, 0]], 18, tt(-0.45, 0.93, 0), { yum: 0.55 });
  for (const s of [1, -1]) o.boru(r('#3b2a1c'), [[-0.45 + s * 0.18, 1.32, 0], [-0.45 + s * 0.27, 1.3, 0], [-0.45 + s * 0.27, 1.18, 0], [-0.45 + s * 0.18, 1.16, 0]], 0.014, 5, 6);
  o.torna(r('#e8e3d8'), [[0, 0], [0, 0.07], [0.05, 0.09], [0.11, 0.075], [0.13, 0.03], [0.15, 0]], 12, tt(-0.45, 1.61, 0), { yum: 0.4 }); o.boylama(B, 0.018, 0.12, 6, -0.45, 1.05, 0.22, { pah: 0 });
  for (let i = 0; i < 8; i++) { const x = 0.05 + (i % 4) * 0.13, z = -0.1 + Math.floor(i / 4) * 0.16; o.torna(r(i % 3 ? '#a9440f' : '#cfdde0'), [[0, 0], [0, 0.022], [0.035, 0.017], [0.085, 0.028], [0.085, 0]], 8, tt(x, 0.932, z), { yum: 0.4 }); }
  o.torna(P, [[0, 0], [0, 0.17], [0.02, 0.18], [0.02, 0]], 16, tt(0.7, 0.93, 0.05));
  cayMasasiCiz(o, { x: 1.75, z: 0.75 }); cayMasasiCiz(o, { x: 2.75, z: -0.45, tabure: 4 });
}
export function simitArabasiCiz(o, cam = false) { // cam: yalnız cam yüzler
  const K = r('#b8261c'), S = r('#e0a838'), P = r('#d8dbdd');
  if (cam) { for (const s of [1, -1]) { o.kutu(P, 1.36, 0.58, 0.008, [0, 1.3, s * 0.4], { pah: 0 }); o.kutu(P, 0.008, 0.58, 0.8, [s * 0.68, 1.3, 0], { pah: 0 }); } return; }
  o.profilZ(K, yuvar([[-0.7, 0.42], [0.7, 0.42], [0.74, 1.0], [-0.74, 1.0]], 0.04), 0.86, null, { pah: 0.025 });
  for (const s of [1, -1]) { o.kutu(r('#f3ead2'), 1.2, 0.36, 0.012, [0, 0.7, s * 0.436], { pah: 0.004 }); o.kutu(S, 1.24, 0.02, 0.014, [0, 0.9, s * 0.438], { pah: 0 }); o.kutu(S, 1.24, 0.02, 0.014, [0, 0.5, s * 0.438], { pah: 0 }); for (const t of [1, -1]) o.kutu(K, 0.035, 0.6, 0.035, [s * 0.69, 1.3, t * 0.41], { pah: 0 }); }
  o.kutu(P, 1.4, 0.02, 0.84, [0, 1.01, 0], { pah: 0 }); o.kutu(P, 1.36, 0.012, 0.36, [0, 1.3, -0.2], { pah: 0 });
  o.profil(K, yuvar([[-0.5, 1.6, 0.02], [0.5, 1.6, 0.02], [0.44, 1.7, 0.06], [0, 1.78, 0.3], [-0.44, 1.7, 0.06]], 0.05), 1.56, null, { pah: 0.02 });
  for (let i = 0; i < 14; i++) { const x = -0.6 + i * 0.0923; o.kutu(i % 2 ? r('#f3ead2') : K, 0.0923, 0.1, 0.01, [x, 1.56, 0.5], { pah: 0 }); }
  const T = new THREE.TorusGeometry(0.068, 0.024, 6, 12), y = [r('#b5691f'), r('#c67c2a')];
  for (let k = 0; k < 24; k++) o.geo(y[k % 2], T, [-0.54 + (k % 6) * 0.215, k < 12 ? 1.05 + Math.floor(k / 6) * 0.045 : 1.335 + Math.floor((k - 12) / 6) * 0.045, (k < 12 ? 0.16 : -0.2) + ((k * 7) % 3 - 1) * 0.02, PI / 2, 0, 0]);
  for (const x of [-0.42, 0.42]) for (const s of [1, -1]) o.yer([x, 0.3, s * 0.48, 0, PI / 2, 0], () => { // telli teker
    o.geo(r('#1e1f21'), new THREE.TorusGeometry(0.28, 0.02, 6, 22), [0, 0, 0, 0, PI / 2, 0]); o.silindir(P, 0.035, 0.07, 8, null, { pah: 0 }); for (let i = 0; i < 8; i++) { const a = i / 8 * PI; o.kutu(P, 0.008, 0.54, 0.008, [0, 0, 0, a], { pah: 0 }); }
  });
  o.boru(P, [[-0.72, 0.92, 0.3], [-1.02, 0.98, 0.3], [-1.02, 0.98, -0.3], [-0.72, 0.92, -0.3]], 0.018, 6, 9, true);
}

// ---------------- dolmuş durağı ----------------
export function durakCiz(o, cam = false) {
  const M = r('#1f5fa8'), G = r('#a9afb4'), S = r('#2a2e31');
  if (cam) { for (const x of [-1.02, 0, 1.02]) o.kutu(G, 0.98, 1.7, 0.012, [x, 1.32, -0.66], { pah: 0 }); for (const s of [1, -1]) o.kutu(G, 0.012, 1.7, 0.86, [s * 1.54, 1.32, -0.2], { pah: 0 }); return; }
  for (const s of [1, -1]) { o.kutu(G, 0.075, 2.36, 0.075, [s * 1.54, 1.18, -0.66], { pah: 0.01 }); o.kutu(G, 0.06, 2.3, 0.06, [s * 1.54, 1.15, 0.26], { pah: 0.01 }); for (const y of [0.44, 2.2]) o.kutu(G, 0.05, 0.05, 0.9, [s * 1.54, y, -0.2], { pah: 0 }); o.kutu(S, 0.2, 0.02, 0.2, [s * 1.54, 0.01, -0.66], { pah: 0 }); }
  for (const x of [-0.51, 0.51]) o.kutu(G, 0.045, 1.8, 0.045, [x, 1.32, -0.66], { pah: 0 }); for (const y of [0.44, 2.2]) o.kutu(G, 3.08, 0.05, 0.05, [0, y, -0.66], { pah: 0 });
  o.profil(M, serit(egri([[0.86, 2.34], [0.5, 2.46], [-0.1, 2.5], [-0.8, 2.4]], 4), 0.05), 3.4, null, { pah: 0.01 }); o.kutu(M, 3.42, 0.16, 0.05, [0, 2.36, 0.86], { pah: 0.012 });
  for (let i = 0; i < 4; i++) o.kutu(r(i % 2 ? '#8f5f38' : '#83552f'), 2.3, 0.035, 0.09, [-0.12, 0.47, -0.2 - i * 0.105], { pah: 0.008 }); for (const x of [-1.05, 0.8]) { o.kutu(S, 0.05, 0.45, 0.05, [x, 0.225, -0.35], { pah: 0 }); o.kutu(S, 0.05, 0.04, 0.38, [x, 0.44, -0.35], { pah: 0 }); }
  o.kutu(S, 0.6, 0.84, 0.04, [1.02, 1.5, -0.62], { pah: 0.01 }); o.kutu(r('#eceae2'), 0.54, 0.78, 0.01, [1.02, 1.5, -0.597], { pah: 0 }); o.kutu(M, 0.5, 0.1, 0.012, [1.02, 1.81, -0.594], { pah: 0 }); for (let i = 0; i < 7; i++) o.kutu(r('#7f8790'), 0.44 - (i % 3) * 0.06, 0.018, 0.012, [1.0 - (i % 3) * 0.03, 1.68 - i * 0.075, -0.594], { pah: 0 }); // saat çizelgesi
  o.yer([-1.95, 0, 0.1], () => copKutusuCiz(o));
}

// ---------------- trafik ışığı (direk + konsol + başlık; lamba yüzleri hayat.js'te) ----------------
export function trafikDirekCiz(o) {
  const K = r('#3c4247'), S = r('#1c1f21'), Sr = r('#d8b52c');
  o.kutu(K, 0.36, 0.03, 0.36, [0, 0.015, 0], { pah: 0 }); o.torna(K, [[0, 0.11], [0.7, 0.105], [0.78, 0.08], [5.4, 0.06], [5.43, 0]], 12, [0, 0.03, 0, 0, 0, PI / 2]); o.kutu(S, 0.1, 0.3, 0.02, [0, 0.9, -0.1], { pah: 0 });
  o.boru(K, [[0, 5.05, 0], [-0.4, 5.32, 0], [-1.1, 5.42, 0], [-1.9, 5.44, 0]], 0.045, 8, 10);
  const bas = (x, y, z, k) => o.yer([x, y, z], () => { // üç gözlü başlık: siperlikler ve arka pano
    o.kutu(S, 0.56, 1.32, 0.02, [0, 0, -0.06], { pah: 0 }); o.kutu(Sr, 0.6, 1.36, 0.012, [0, 0, -0.074], { pah: 0 }); o.kutu(S, 0.38, 1.14, 0.24, [0, 0, 0.03], { pah: 0.03 });
    for (const yy of [0.35, 0, -0.35]) { o.profil(S, serit(yayNokta(0, 0, 0.155, 0.1, PI - 0.1, 7), 0.012), 0.16, [0, yy, 0.22, 0, PI / 2, 0], { pah: 0 }); o.torna(r('#0c0d0e'), [[0, 0.15], [0.02, 0.15], [0.006, 0.13], [0.006, 0]], 12, [0, yy, 0.146, 0, -PI / 2, 0]); }
  }, k);
  bas(-1.9, 4.95, 0, 1); bas(0, 3.0, 0.14, 0.72); o.kutu(K, 0.08, 0.08, 0.2, [0, 3.2, 0.06], { pah: 0 });
  o.kutu(Sr, 0.12, 0.2, 0.1, [0, 1.15, 0.12], { pah: 0.015 }); o.boylama(r('#c62a20'), 0.028, 0.02, 10, 0, 1.17, 0.175, { pah: 0 }); // yaya düğmesi
}

// ---------------- benzinlik ----------------
export function benzinlikCiz(o, cam = false) {
  const B = r('#eceae3'), K = r('#c22e24'), G = r('#8d9297'), S = r('#25282b'), Z = r('#8b8c8c');
  if (cam) { for (const x of [-1.9, -0.63, 0.63, 1.9]) o.kutu(G, 1.2, 1.9, 0.012, [x, 1.45, -5.46], { pah: 0 }); return; }
  o.kutu(Z, 13.5, 0.35, 9.5, [0, 0.12, 0], { pah: 0.02 });
  for (const s of [1, -1]) for (const z of [-3.2, 3.2]) { o.kutu(B, 0.42, 4.7, 0.42, [s * 4.8, 2.6, z], { pah: 0.05 }); o.kutu(K, 0.45, 0.8, 0.45, [s * 4.8, 0.7, z], { pah: 0.04 }); o.kutu(S, 0.62, 0.16, 0.62, [s * 4.8, 0.36, z], { pah: 0.03 }); }
  // kanopi: köşesi yuvarlak saçak, kırmızı bant, alttan ışık panelleri
  o.profilY(B, yuvar([[-6.9, -4.9], [6.9, -4.9], [6.9, 4.9], [-6.9, 4.9]], 0.6, 5), 0.86, [0, 5.3, 0], { pah: 0.05 }); o.profilY(K, yuvar([[-6.98, -4.98], [6.98, -4.98], [6.98, 4.98], [-6.98, 4.98]], 0.64, 5), 0.24, [0, 5.66, 0], { pah: 0.03 }); o.profilY(r('#d5d3cb'), yuvar([[-6.7, -4.7], [6.7, -4.7], [6.7, 4.7], [-6.7, 4.7]], 0.5, 4), 0.1, [0, 4.85, 0], { pah: 0 });
  for (const x of [-4, 0, 4]) for (const z of [-2.2, 2.2]) o.kutu(r('#ffffff'), 1.3, 0.04, 0.5, [x, 4.79, z], { pah: 0 });
  for (const px of [-2.4, 2.4]) { // pompa adası
    o.profilY(r('#bdbab2'), yuvar([[-0.75, -1.5], [0.75, -1.5], [0.75, 1.5], [-0.75, 1.5]], 0.5, 4), 0.16, [px, 0.37, 0], { pah: 0.03 });
    o.kutu(B, 0.86, 1.62, 0.5, [px, 1.26, 0], { pah: 0.04 }); o.kutu(K, 0.9, 0.3, 0.54, [px, 2.16, 0], { pah: 0.05 }); o.kutu(S, 0.88, 0.14, 0.52, [px, 0.5, 0], { pah: 0.02 });
    for (const s of [1, -1]) {
      o.kutu(S, 0.6, 0.4, 0.02, [px, 1.72, s * 0.255], { pah: 0.006 }); o.kutu(r('#9fc7a8'), 0.5, 0.1, 0.012, [px, 1.82, s * 0.268], { pah: 0 }); o.kutu(r('#9fc7a8'), 0.5, 0.1, 0.012, [px, 1.68, s * 0.268], { pah: 0 });
      for (const [k, c] of [[-0.3, '#2c7a3f'], [0.0, '#1d1f21'], [0.3, '#c22e24']]) { o.kutu(r('#d9d7d0'), 0.18, 0.4, 0.05, [px + k, 1.16, s * 0.27], { pah: 0.012 }); o.kutu(r(c), 0.07, 0.24, 0.1, [px + k, 1.2, s * 0.32], { pah: 0.014 }); o.boru(S, [[px + k, 1.08, s * 0.34], [px + k + 0.06, 0.75, s * 0.42], [px + k + 0.1, 0.62, s * 0.36], [px + k + 0.09, 0.85, s * 0.27]], 0.014, 5, 7); }
    }
    o.boylama(K, 0.09, 0.5, 10, px, 0.7, 1.05, { pah: 0.03 }); o.dikey(r('#c22e24'), 0.085, 0.46, 10, px + 0.35, 0.68, -1.15, { pah: 0.03 });
  }
  // ofis: cam cepheli, saçaklı
  o.kutu(B, 5.2, 0.5, 3.4, [0, 0.3, -7.2], { pah: 0.02 }); for (const s of [1, -1]) o.kutu(B, 0.2, 2.8, 3.4, [s * 2.5, 1.7, -7.2], { pah: 0.02 }); o.kutu(B, 5.2, 2.8, 0.2, [0, 1.7, -8.8], { pah: 0.02 }); o.kutu(K, 5.5, 0.42, 3.9, [0, 3.2, -7.0], { pah: 0.05 }); o.kutu(r('#6b6e70'), 5.0, 0.04, 3.2, [0, 0.57, -7.2], { pah: 0 });
  for (const x of [-2.5, -1.26, 0, 1.26, 2.5]) o.kutu(G, 0.07, 2.5, 0.07, [x, 1.75, -5.46], { pah: 0 }); for (const y of [0.52, 2.42, 2.95]) o.kutu(G, 5.0, 0.07, 0.07, [0, y, -5.46], { pah: 0 });
  o.kutu(r('#7a5a3c'), 1.8, 0.95, 0.5, [-1.2, 1.05, -7.0], { pah: 0.02 }); for (let k = 0; k < 3; k++) { o.kutu(G, 1.6, 0.03, 0.4, [1.4, 0.95 + k * 0.5, -8.4], { pah: 0 }); for (let i = 0; i < 9; i++) o.kutu(r(['#c23a2a', '#2f6da8', '#e0b13a', '#3f8a46', '#e8e4da'][(i * 3 + k) % 5]), 0.13, 0.24 + (i % 3) * 0.05, 0.16, [0.7 + i * 0.175, 1.1 + k * 0.5, -8.35], { pah: 0 }); }
}

// ---------------- dükkân önü eşyaları (cadde-tabela.js listesindeki iş koluna göre) ----------------
export const DUKKAN_ONU = {
  manav: (o) => manavCiz(o, { en: 2.2 }),
  dolap(o) { // cam kapaklı içecek dolabı + üst üste plastik kasalar
    o.kutu(r('#e6e7e6'), 0.68, 1.9, 0.62, [-0.3, 0.98, 0], { pah: 0.03 }); o.kutu(r('#2b6ea3'), 0.66, 0.22, 0.02, [-0.3, 1.78, 0.312], { pah: 0.006 }); o.kutu(r('#1f2f38'), 0.58, 1.4, 0.012, [-0.3, 0.92, 0.312], { pah: 0 }); o.kutu(r('#c9ccce'), 0.025, 0.5, 0.03, [-0.05, 0.98, 0.33], { pah: 0 });
    for (let k = 0; k < 4; k++) { o.kutu(r('#b9bdbf'), 0.56, 0.015, 0.012, [-0.3, 0.36 + k * 0.33, 0.322], { pah: 0 }); for (let i = 0; i < 6; i++) o.kutu(r(['#c4382a', '#d98a24', '#3d8d4a', '#e4e2da', '#7a3a1c', '#c9b23a'][(i + k * 2) % 6]), 0.06, 0.2, 0.01, [-0.52 + i * 0.088, 0.47 + k * 0.33, 0.32], { pah: 0 }); }
    for (let k = 0; k < 3; k++) { o.kutu(r(k % 2 ? '#a83226' : '#2f6d44'), 0.44, 0.26, 0.32, [0.36, 0.14 + k * 0.275, 0], { pah: 0.02 }); o.kutu(r('#1c1e1f'), 0.14, 0.05, 0.01, [0.36, 0.2 + k * 0.275, 0.163], { pah: 0 }); }
  },
  ekmek(o) { // camlı ekmek dolabı
    o.kutu(r('#8a5a32'), 1.0, 1.0, 0.5, [0, 0.62, 0], { pah: 0.02 }); o.kutu(r('#6d4424'), 1.08, 0.05, 0.56, [0, 1.15, 0], { pah: 0.012 }); for (const x of [-0.42, 0.42]) o.kutu(r('#6d4424'), 0.06, 0.14, 0.4, [x, 0.07, 0], { pah: 0 });
    o.kutu(r('#3a2a1c'), 0.88, 0.82, 0.01, [0, 0.64, 0.251], { pah: 0 }); for (let k = 0; k < 3; k++) { o.kutu(r('#b98a55'), 0.88, 0.02, 0.02, [0, 0.27 + k * 0.27, 0.255], { pah: 0 }); for (let i = 0; i < 5; i++) o.geo(r(i % 2 ? '#c98a3e' : '#bd7a30'), new THREE.SphereGeometry(1, 8, 5), [-0.34 + i * 0.17, 0.34 + k * 0.27, 0.25], [0.075, 0.05, 0.03]); }
  },
  cay: (o) => { cayMasasiCiz(o, { x: -0.7, tabure: 3 }); cayMasasiCiz(o, { x: 0.85, tabure: 4 }); },
  cicek(o) { // kovada çiçekler ve saksılar
    for (let i = 0; i < 6; i++) { const x = -0.95 + i * 0.38, k = i % 2, h = k ? 0 : 0.28; if (!k) o.kutu(r('#7a5433'), 0.36, 0.28, 0.34, [x, 0.14, -0.12], { pah: 0.01 }); o.torna(r(['#4c6b52', '#9aa0a4', '#a85a34'][i % 3]), [[0, 0], [0, 0.1], [0.26, 0.14], [0.28, 0.14], [0.27, 0.12], [0.24, 0]], 10, [x, h, k ? 0.12 : -0.12, 0, 0, PI / 2]);
      for (let j = 0; j < 9; j++) { const a = j * 2.4, d = 0.03 + (j % 3) * 0.05, y = h + 0.42 + ((j * 7) % 5) * 0.03, bx = x + Math.cos(a) * d, bz = (k ? 0.12 : -0.12) + Math.sin(a) * d; o.kutu(r('#3f6f33'), 0.012, 0.22, 0.012, [bx, y - 0.1, bz], { pah: 0 }); o.geo(r(['#c9284a', '#e8b52c', '#e9e4ea', '#d86a9c', '#8a4bb0'][(i + (j % 2)) % 5]), new THREE.IcosahedronGeometry(1, 0), [bx, y, bz], [0.038, 0.03, 0.038]); } }
  },
  hirdavat(o) { // el arabası, kürek, merdiven, boya kovaları
    o.yer([-0.6, 0, 0], () => { o.alti(r('#3a6a48'), [[-0.2, 0.34, -0.26], [0.2, 0.34, -0.26], [-0.3, 0.62, -0.4], [0.3, 0.62, -0.4], [-0.2, 0.34, 0.24], [0.2, 0.34, 0.24], [-0.3, 0.62, 0.44], [0.3, 0.62, 0.44]], 0.02); o.silindir(r('#1f2022'), 0.18, 0.08, 14, [0, 0.18, 0.48]); for (const s of [1, -1]) o.boru(r('#8a2f22'), [[s * 0.05, 0.18, 0.48], [s * 0.2, 0.32, 0.2], [s * 0.26, 0.36, -0.3], [s * 0.28, 0.58, -0.85]], 0.018, 6, 8); for (const s of [1, -1]) o.kutu(r('#8a2f22'), 0.03, 0.34, 0.03, [s * 0.2, 0.17, -0.22], { pah: 0 }); });
    for (const s of [1, -1]) o.kutu(r('#c9ccce'), 0.05, 2.2, 0.03, [0.35 + s * 0.2, 1.08, -0.28, -0.12], { pah: 0 }); for (let i = 0; i < 7; i++) o.kutu(r('#c9ccce'), 0.4, 0.03, 0.04, [0.35, 0.25 + i * 0.28, -0.18 - i * 0.034], { pah: 0 });
    for (let i = 0; i < 5; i++) o.dikey(r(['#e6e3da', '#3a78b0', '#d9a62c', '#c2412e', '#e6e3da'][i]), 0.13, 0.26, 12, 0.75 + (i % 3) * 0.29 - (i > 2 ? -0.14 : 0), 0.13 + (i > 2 ? 0.265 : 0), 0, { pah: 0.012 });
  },
  lastik(o) { for (const [x, n] of [[-0.45, 4], [0.25, 3]]) for (let i = 0; i < n; i++) o.torna(r('#202122'), [[0, 0.19], [0.0, 0.28], [0.04, 0.315], [0.16, 0.315], [0.2, 0.28], [0.2, 0.19], [0.1, 0.2], [0, 0.19]], 18, [x + (i % 2) * 0.03, i * 0.205, (i % 3) * 0.02, 0, 0, PI / 2]); },
  hali(o) { [['#8a2436', '#e0cfa0'], ['#27466b', '#d8c9a4'], ['#7a5a2f', '#efe2c0'], ['#3d5c43', '#d9c08a'], ['#6b2a4c', '#e4d2b0']].forEach(([a, b], i) => { o.yer([-0.7 + i * 0.33, 0, 0, -0.1, 0, 0.03 * (i - 2)], () => { o.dikey(r(a), 0.12, 1.7, 12, 0, 0.85, 0, { pah: 0 }); for (const y of [0.2, 0.85, 1.5]) o.dikey(r(b), 0.123, 0.09, 12, 0, y, 0, { pah: 0 }); }); }); },
  aski(o) { for (const x of [-0.6, 0.6]) o.yer([x, 0, 0], () => askiCiz(o, 1.0, x > 0 ? 3 : 0)); },
};
export const IS_ONU = { MANAV: 'manav', MARKET: 'dolap', 'TOPTAN GIDA': 'dolap', 'SU BAYİİ': 'dolap', FIRIN: 'ekmek', 'ÇAY EVİ': 'cay', 'KAHVALTI SALONU': 'cay', CAFE: 'cay', 'ÇİÇEKÇİ': 'cicek', NALBUR: 'hirdavat', BOYA: 'hirdavat', 'OTO PARÇA': 'lastik', 'HALI · PERDE': 'hali', 'GİYİM': 'aski', 'ÇOCUK GİYİM': 'aski', 'SPOR GİYİM': 'aski', 'TEKSTİL': 'aski' };

// ---------------- çarşı (carsi.js): giysi askısı, manken, çöp kutusu, dolap, masa ----------------
const GIYSI = ['#1d1e22', '#e9e6df', '#2b2d33', '#8d2f35', '#d8d3c6', '#3c4a63', '#1d1e22', '#a9a194', '#27382f', '#f0eee8'];
export function askiCiz(o, en = 1.24, kay = 0) {
  const G = r('#9da1a3'), n = Math.round(en / 0.115);
  for (const s of [1, -1]) { o.dikey(G, 0.014, 1.34, 6, s * en / 2, 0.69, 0, { pah: 0 }); o.kutu(G, 0.035, 0.025, 0.52, [s * en / 2, 0.035, 0], { pah: 0 }); for (const z of [1, -1]) o.silindir(r('#232527'), 0.024, 0.02, 8, [s * en / 2, 0.024, z * 0.24], { pah: 0 }); }
  o.silindir(G, 0.014, en + 0.04, 6, [0, 1.36, 0], { pah: 0 });
  for (let i = 0; i < n; i++) { const boy = 0.66 + ((i + kay) % 3) * 0.08, a = r(GIYSI[(i + kay) % GIYSI.length]); o.profil(a, [[-0.05, 1.31], [0.05, 1.31], [0.21, 1.24], [0.235, 1.0], [0.18, 1.02], [0.17, 1.3 - boy], [-0.17, 1.3 - boy], [-0.18, 1.02], [-0.235, 1.0], [-0.21, 1.24]], 0.062, [-en / 2 + 0.07 + i * (en - 0.14) / Math.max(1, n - 1), 0, 0, 0, ((i * 5) % 3 - 1) * 0.07, 0], { pah: 0.012 }); }
}
export function askiSadeCiz(o) { // uzaktan: giysiler düz dilim
  const G = r('#9da1a3'); for (const s of [1, -1]) o.kutu(G, 0.02, 1.34, 0.02, [s * 0.62, 0.69, 0], { pah: 0 }); o.kutu(G, 1.24, 0.02, 0.02, [0, 1.36, 0], { pah: 0 });
  for (let i = 0; i < 11; i++) { const boy = 0.62 + (i % 3) * 0.08; o.kutu(r(GIYSI[i % GIYSI.length]), 0.045, boy, 0.33, [-0.55 + i * 0.11, 1.285 - boy / 2, 0], { pah: 0 }); }
}
export function mankenSadeCiz(o) {
  o.kutu(r('#5f6d82'), 0.2, 0.8, 0.07, [0, 0.46, 0.005], { pah: 0 }); o.kutu(r('#26282d'), 0.26, 0.6, 0.14, [0, 1.1, 0], { pah: 0 }); o.kutu(r('#e9e6df'), 0.09, 0.14, 0.11, [0, 1.62, 0.02], { pah: 0 });
}
export function mankenCiz(o) {
  const B = r('#e9e6df'), S = r('#26282d'), P = r('#5f6d82');
  o.dikey(r('#6d7072'), 0.15, 0.02, 14, 0, 0.01, 0, { pah: 0 });
  const el = (y, a) => a.map(([h, q]) => [h, q]);
  o.yer(null, () => o.torna(S, el(0, [[0.8, 0], [0.8, 0.17], [0.96, 0.155], [1.1, 0.165], [1.28, 0.2], [1.4, 0.17], [1.46, 0.07], [1.47, 0]]), 12, [0, 0, 0, 0, 0, PI / 2], { yum: 0.4 }), [1.1, 1, 0.66]);
  for (const s of [1, -1]) { o.cubuk(P, [s * 0.09, 0.86, 0], [s * 0.095, 0.46, 0.02], 0.085, 0.062, 9); o.cubuk(P, [s * 0.095, 0.46, 0.02], [s * 0.1, 0.1, -0.01], 0.06, 0.048, 9); o.kutu(S, 0.085, 0.07, 0.24, [s * 0.1, 0.05, 0.04], { pah: 0.02 }); o.cubuk(S, [s * 0.2, 1.38, 0], [s * 0.27, 1.12, 0.02], 0.055, 0.045, 8); o.cubuk(S, [s * 0.27, 1.12, 0.02], [s * 0.24, 0.9, 0.1], 0.043, 0.034, 8); o.geo(B, new THREE.SphereGeometry(1, 7, 5), [s * 0.235, 0.86, 0.115], [0.034, 0.05, 0.04]); }
  o.cubuk(B, [0, 1.44, 0], [0, 1.54, 0.01], 0.045, 0.042, 9); o.geo(B, new THREE.SphereGeometry(1, 12, 9), [0, 1.62, 0.02], [0.075, 0.105, 0.09]);
}
export function carsiCopCiz(o) { // pirinç ayak, yanında çıtalı kova
  const S = r('#b9a14a'), A = r('#5d4a30');
  o.torna(S, [[0, 0], [0, 0.11], [0.04, 0.11], [0.1, 0.06], [0.96, 0.045], [0.99, 0.065], [1.02, 0.045]], 10, [0, 0, 0, 0, 0, PI / 2]); o.geo(S, new THREE.SphereGeometry(1, 10, 7), [0, 1.07, 0], [0.07, 0.07, 0.07]);
  o.torna(r('#17181a'), [[0.36, 0], [0.36, 0.155], [0.87, 0.18], [0.87, 0.16], [0.75, 0.15], [0.75, 0]], 12, [0.27, 0, 0, 0, 0, PI / 2]); for (let i = 0; i < 14; i++) { const a = i / 14 * PI * 2; o.kutu(A, 0.055, 0.5, 0.018, [0.27 + Math.sin(a) * 0.186, 0.62, Math.cos(a) * 0.186, 0, a, 0], { pah: 0 }); }
  for (const y of [0.42, 0.84]) o.torna(S, [[-0.012, 0.19], [-0.012, 0.202], [0.012, 0.202], [0.012, 0.19]], 14, [0.27, y, 0, 0, 0, PI / 2]); o.kutu(S, 0.1, 0.03, 0.03, [0.06, 0.72, 0], { pah: 0 });
}
export function carsiDolapCiz(o) {
  o.kutu(r('#9a9fa1'), 1.0, 1.35, 0.55, [0, 0.72, 0], { pah: 0.02 }); o.kutu(r('#84898b'), 1.08, 0.07, 0.63, [0, 1.42, 0], { pah: 0.015 }); o.kutu(r('#6f7476'), 1.02, 0.06, 0.57, [0, 0.03, 0], { pah: 0 });
  for (const s of [1, -1]) { o.kutu(r('#a4a9ab'), 0.47, 1.24, 0.012, [s * 0.245, 0.74, 0.279], { pah: 0.004 }); for (let i = 0; i < 4; i++) o.kutu(r('#5f6466'), 0.26, 0.012, 0.008, [s * 0.245, 1.2 + i * 0.03, 0.287], { pah: 0 }); o.kutu(r('#3b3f41'), 0.025, 0.12, 0.025, [s * 0.05, 0.76, 0.29], { pah: 0 }); }
  o.kutu(r('#e2bd2c'), 0.16, 0.14, 0.004, [-0.245, 0.98, 0.287], { pah: 0 });
}
export function carsiMasaCiz(o) {
  const D = r('#33383b'), M = r('#2f4470');
  o.kutu(r('#a8683a'), 0.8, 0.035, 0.8, [0, 0.74, 0], { pah: 0.012 }); o.kutu(D, 0.82, 0.018, 0.82, [0, 0.715, 0], { pah: 0 }); o.dikey(D, 0.032, 0.7, 8, 0, 0.36, 0, { pah: 0 }); for (const a of [0, PI / 2]) o.kutu(D, 0.56, 0.03, 0.06, [0, 0.02, 0, 0, a + PI / 4, 0], { pah: 0 });
  for (const a of [PI / 2, -PI / 2]) o.yer([0, 0, 0, 0, a, 0], () => o.yer([0, 0, 0.72], () => {
    o.kutu(M, 0.43, 0.045, 0.42, [0, 0.45, 0], { pah: 0.018 }); o.kutu(M, 0.41, 0.36, 0.035, [0, 0.76, 0.215, 0.14], { pah: 0.014 });
    for (const s of [1, -1]) { o.cubuk(D, [s * 0.2, 0, -0.2], [s * 0.18, 0.44, -0.17], 0.013, 0.013, 6, true); o.boru(D, [[s * 0.2, 0, 0.24], [s * 0.19, 0.44, 0.19], [s * 0.185, 0.92, 0.25]], 0.013, 6, 4); }
  }));
  for (const [x, z] of [[0.16, 0.1], [-0.18, -0.12]]) { o.torna(r('#eeeae0'), [[0, 0], [0, 0.05], [0.008, 0.055], [0.008, 0]], 10, [x, 0.758, z, 0, 0, PI / 2]); o.torna(r('#9c3d14'), [[0, 0], [0, 0.02], [0.03, 0.016], [0.075, 0.025], [0.075, 0]], 8, [x, 0.767, z, 0, 0, PI / 2], { yum: 0.4 }); }
  o.dikey(r('#d9d6cd'), 0.045, 0.07, 10, 0.02, 0.795, 0.24, { pah: 0 });
}

// ---------------- yakındakine ayrıntı giydirme ----------------
// Kalabalık eşyanın (binlerce direk) hepsi sade hâliyle çizilir; kameranın R metre çevresindeki en yakın N tanesinin üstüne ayrıntılısı
// giydirilir. Sade hâl ayrıntılının içinde kaldığından gizlemek gerekmez, malzeme aynıdır (yeni gölgelendirici yok). Döner: eklenecek ağ.
export function yakinGiydir(im, geo, { R = 60, N = 40 } = {}) {
  const n = im.count, M = im.instanceMatrix.array.slice(0, n * 16), k = Math.min(N, n), y = new THREE.InstancedMesh(geo, im.material, k);
  y.instanceMatrix.setUsage(THREE.DynamicDrawUsage); y.count = 0; y.visible = false; y.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1); Object.assign(y, { name: im.name + '_yakin', castShadow: im.castShadow, receiveShadow: im.receiveShadow });
  let sx = 1e9, sz = 1e9; const aday = [];
  im.onBeforeRender = (_r, _s, kam) => {
    const e = kam.matrixWorld.elements, x = e[12], z = e[14]; if ((x - sx) ** 2 + (z - sz) ** 2 < 25) return; sx = x; sz = z; aday.length = 0;
    for (let i = 0; i < n; i++) { const d = (M[i * 16 + 12] - x) ** 2 + (M[i * 16 + 14] - z) ** 2; if (d < R * R) aday.push([d, i]); }
    if (aday.length > k) { aday.sort((a, b) => a[0] - b[0]); aday.length = k; }
    aday.forEach(([, i], j) => y.instanceMatrix.array.set(M.subarray(i * 16, i * 16 + 16), j * 16));
    y.count = aday.length; y.visible = aday.length > 0; y.instanceMatrix.needsUpdate = true; y.boundingSphere.center.set(x, aday.length ? M[aday[0][1] * 16 + 13] : 0, z); y.boundingSphere.radius = R + 12;
  };
  return y;
}

// ---------------- cadde dükkânlarının önü ----------------
// liste: caddeTabelalari().liste ({ x, z, nx, nz, en, ad }). Eşya duvarın dibinde, dükkânın bir yanında durur (kapı ve yürüyüş payı kalır);
// bos(x, z): oraya eşya konabilir mi. Hepsi tek çizim (BatchedMesh), yalnız yakındakiler. Döner: { ag, engelMi, sayi } ya da null.
export function dukkanOnuKur(liste, zemin, malzeme, { mobil = false, bos = () => true } = {}) {
  const G = {}, yer = [], sayi = {}, H = 8, kova = new Map(), rast = (a, b) => { const v = Math.sin(a * 12.9898 + b * 78.233) * 43758.5453; return v - Math.floor(v); };
  for (const q of liste) {
    const tur = IS_ONU[q.ad]; if (!tur) continue;
    if (!G[tur]) { G[tur] = esyaGeo(DUKKAN_ONU[tur], mobil); G[tur].computeBoundingBox(); }
    const b = G[tur].boundingBox, en = b.max.x - b.min.x, der = b.max.z - b.min.z, ox = (b.max.x + b.min.x) / 2, sx = q.nz, sz = -q.nx; if (q.en < en + 1.1) continue; // kapıya yer
    const ilk = rast(q.x, q.z) < 0.5 ? -1 : 1;
    for (const yan of [ilk, -ilk]) {
      const k = yan * (q.en / 2 - en / 2 - 0.2), nokta = (u, d) => [q.x + sx * (k + u) + q.nx * d, q.z + sz * (k + u) + q.nz * d]; // u dükkân boyunca, d duvardan dışarı
      if (![-en / 2, 0, en / 2].every((u) => bos(...nokta(u, 0.3), 0) && bos(...nokta(u, der + 0.12), 0) && bos(...nokta(u, der + 0.95), 1))) continue; // önünden bir kişi geçer
      const m = 0.12 - b.min.z, [x, z] = nokta(-ox, m); yer.push({ tur, x, z, yon: Math.atan2(q.nx, q.nz) }); sayi[tur] = (sayi[tur] ?? 0) + 1;
      const [cx, cz] = nokta(0, 0.12 + der / 2), kutu = [cx, cz, sx, sz, en / 2, der / 2 + 0.06], R = Math.hypot(en, der) / 2;
      for (let a = Math.floor((cx - R) / H); a <= Math.floor((cx + R) / H); a++) for (let c = Math.floor((cz - R) / H); c <= Math.floor((cz + R) / H); c++) { const an = a * 65536 + c; if (!kova.has(an)) kova.set(an, []); kova.get(an).push(kutu); }
      break;
    }
  }
  if (!yer.length) return null;
  let v = 0; for (const t in sayi) v += G[t].attributes.position.count;
  const ag = new THREE.BatchedMesh(yer.length, v, 0, malzeme), no = {}, M = new THREE.Matrix4(), YON = new THREE.Vector3(0, 1, 0), R = mobil ? 38 : 100; ag.name = 'dukkan_onu'; ag.castShadow = !mobil; ag.receiveShadow = true; ag.frustumCulled = false;
  for (const t in G) { if (sayi[t]) no[t] = ag.addGeometry(G[t]); G[t].dispose(); }
  yer.forEach((q) => { q.id = ag.addInstance(no[q.tur]); q.var = false; ag.setMatrixAt(q.id, M.makeRotationAxis(YON, q.yon).setPosition(q.x, 0, q.z)); ag.setVisibleAt(q.id, false); });
  let ex = 1e9, ez = 1e9; const eski = ag.onBeforeRender;
  ag.onBeforeRender = function (ren, sah, kam, ...o) {
    const e = kam.matrixWorld.elements, x = e[12], z = e[14];
    if ((x - ex) ** 2 + (z - ez) ** 2 > 16) { ex = x; ez = z; for (const q of yer) { const g = (q.x - x) ** 2 + (q.z - z) ** 2 < R * R; if (g === q.var) continue; q.var = g; ag.setVisibleAt(q.id, g);
      if (g && q.y === undefined) { q.y = (zemin.yuzeyY?.(q.x, q.z) ?? zemin.y(q.x, q.z)) + 0.005; ag.setMatrixAt(q.id, M.makeRotationAxis(YON, q.yon).setPosition(q.x, q.y, q.z)); } } } // kaldırım yüksekliği dünya kurulunca belli olur
    eski.call(this, ren, sah, kam, ...o);
  };
  const engelMi = (x, z) => { const l = kova.get(Math.floor(x / H) * 65536 + Math.floor(z / H)); if (!l) return false; for (const [cx, cz, sx, sz, a, b] of l) { const dx = x - cx, dz = z - cz; if (Math.abs(dx * sx + dz * sz) < a && Math.abs(dx * sz - dz * sx) < b) return true; } return false; };
  return { ag, engelMi, sayi, yer };
}
