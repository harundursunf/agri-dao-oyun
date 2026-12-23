// Lastikli yükleyici (kodla, marka/logo yok): kırma şasi, V tırnaklı dev lastikler, Z bağlantılı kaldırma kolu, dişli kova,
// kapaklı motor bölmesi, yuvarlak camlı kabin (süspansiyonlu koltuk, direksiyon, gösterge, kollar). Gövde tek çizim
// (makine-orgu.js, iskeletli); cam, operatör ve kovadaki toprak ayrı. Parçalar: makine-parca.js.
// Ölçüler orta sınıf yükleyici: lastik Ø1,64 m, dingil arası 3,3 m, kova 2,9 m. +Z ileri, kök kırma mafsalının altında yerde.
import * as THREE from './lib/three.module.js';
import { makineSurucu } from './makine-surucu.js';
import { AYAR } from './sahne.js';
import { Orgu, yuvar, serit, egri, yayNokta, makineCam, govdeAgi, duzAg, pistonKur, operatorKur } from './makine-orgu.js';
import { Y, civata, civataSira, civataHalka, pimBasi, kapak, izgara, lambaKoy, camLamba, tepeLambasi, uyariSeridi, basamak, tutamak, platform, hortumlar, koltukKoy, kumandaKolu, direksiyon, pedal, pano, yanginTupu, ayna, silecek, lastik, jantBuyuk, kesekGeo } from './makine-parca.js';

const PI = Math.PI, R2 = PI / 2;

export function yukleyiciOlustur() {
  Orgu.sade = !!AYAR.mobil;
  const grup = new THREE.Group(); grup.name = 'yukleyici';
  const arka = new THREE.Group(), on = new THREE.Group(); grup.add(arka, on);
  const R = 0.82, IZ = 1.06, LW = 0.62, KW = 2.9, KOL_PIM = new THREE.Vector3(0, 2.2, 0.6), KOL_L = 3.34;
  const kab = new THREE.Group(); kab.position.set(0, 1.35, -0.75); arka.add(kab);
  const kol = new THREE.Group(); kol.position.copy(KOL_PIM); on.add(kol);
  const kova = new THREE.Group(); kova.position.set(0, 0, KOL_L); kol.add(kova);
  const teker = [[-IZ, -1.65, arka], [IZ, -1.65, arka], [-IZ, 1.65, on], [IZ, 1.65, on]].map(([x, z, u]) => { const t = new THREE.Group(); t.position.set(x, R, z); u.add(t); return t; });
  const kemikler = [grup, on, kol, kova, ...teker], o = new Orgu({ yerKiri: true }), H = { almaz: [4, 5, 6, 7], disi: [], kutular: [] };
  const simit = new THREE.Group(), simitYer = new THREE.Group(); simitYer.position.set(0, 0.90, 0.18); simitYer.rotation.set(0.80, PI, 0); simitYer.add(simit); kab.add(simitYer);
  const SIM = kemikler.push(simit) - 1; H.almaz.push(SIM); H.disi.push(SIM);

  // ================= arka şasi (kemik 0) =================
  o.kemik = 0;
  for (const s of [1, -1]) o.profil(Y.koyu, yuvar([[-3.7, 0.62], [-0.6, 0.62], [-0.18, 0.78], [-0.18, 1.12], [-0.7, 1.3], [-3.7, 1.3]], 0.06), 0.06, [s * 0.5, 0, 0], { pah: 0.014 });
  o.kutu(Y.koyu, 0.96, 0.1, 3.0, [0, 0.7, -2.2]); o.kutu(Y.koyu, 0.9, 0.36, 0.7, [0, 0.86, -2.6], { pah: 0.04 }); o.silindir(Y.koyu, 0.15, IZ * 2 - 0.5, 18, [0, R, -1.65]); o.geo(Y.koyu, new THREE.SphereGeometry(0.3, 18, 12), [0, R, -1.65]);
  for (const y of [0.72, 1.18]) { o.profilY(Y.koyu, yuvar([[-0.5, -0.7], [0.5, -0.7], [0.16, 0.12, 0.12], [-0.16, 0.12, 0.12]], 0.08, 4), 0.07, [0, y, 0], { pah: 0.014 }); } o.dikey(Y.celik, 0.075, 0.72, 18, 0, 0.95, 0); // kırma mafsalı
  // motor bölmesi: yuvarlak omuzlu, arkaya alçalan kaput; menteşeli kapaklar
  const kesit = (w, y0, y1) => yuvar([[-w, y0, 0.03], [w, y0, 0.03], [w, y1, 0.2], [-w, y1, 0.2]], 0.1, 6), A = kesit(0.80, 1.26, 2.44), B = kesit(0.76, 1.26, 2.24);
  { const n = A.length, N = A.map((p, i) => { const a = A[(i + n - 1) % n], b = A[(i + 1) % n], q = [b[1] - a[1], -(b[0] - a[0])], l = Math.hypot(...q) || 1; return [q[0] / l, q[1] / l, 0]; }); for (let i = 0; i < n; i++) { const j = (i + 1) % n, d = ([x, y], z) => [x, y, z]; o.dort(d(A[i], -1.52), d(A[j], -1.52), d(B[j], -3.66), d(B[i], -3.66), N[i], N[j], N[j], N[i], Y.sari); } }
  o.profilZ(Y.sari, A, 0.1, [0, 0, -1.52], { pah: 0.02 });
  for (const s of [1, -1]) {
    const e = s * (R2 + 0.0187); kapak(o, 0.86, 0.72, [s * 0.788, 1.76, -2.16, 0, e, 0], { mentese: s, panjur: [s * 0.12, 0.08, 0.44, 0.40, 8], etiket: ['el', 0.18, -s * 0.26, 0.24] }); kapak(o, 0.86, 0.68, [s * 0.771, 1.74, -3.08, 0, e, 0], { mentese: s, panjur: [0, 0.04, 0.64, 0.48, 9] });
    o.etiket(Y.sari, 'no_yukle', 0.34, [s * 0.807, 1.50, -2.03, 0, e, 0]); tutamak(o, [[s * 0.62, 2.40, -1.75], [s * 0.62, 2.62, -1.75], [s * 0.62, 2.50, -3.3], [s * 0.62, 2.24, -3.3]], Y.koyu, 0.017); tutamak(o, [[s * 0.62, 2.36, -2.52], [s * 0.62, 2.56, -2.52]], Y.koyu, 0.015);
  }
  platform(o, 0.7, 1.0, [0, 2.382, -2.3, -0.0935, 0, 0]); for (const z of [-1.9, -2.8]) o.kutu(Y.siyah, 1.3, 0.005, 0.012, [0, 2.44 - (-1.52 - z) * 0.0935, z, -0.0935, 0, 0], { pah: 0 });
  // karşı ağırlık (döküm, yuvarlak), radyatör ızgarası, lambalar, plaka yerine filo no
  o.profilY(Y.koyu, yuvar([[-1.06, -3.62, 0.05], [1.06, -3.62, 0.05], [1.06, -4.0, 0.1], [0.8, -4.24, 0.24], [-0.8, -4.24, 0.24], [-1.06, -4.0, 0.1]], 0.05, 6), 0.72, [0, 1.04, 0], { pah: 0.06, yum: 0.5 });
  o.profilZ(Y.sari, yuvar([[-0.8, 1.38, 0.04], [0.8, 1.38, 0.04], [0.76, 2.24, 0.18], [-0.76, 2.24, 0.18]], 0.1, 5), 0.28, [0, 0, -3.76], { pah: 0.04, delik: [yuvar([[-0.62, 1.5], [0.62, 1.5], [0.6, 2.1], [-0.6, 2.1]], 0.06)] }); izgara(o, 1.24, 0.62, 12, [0, 1.8, -3.8, 0, PI, 0]);
  uyariSeridi(o, 1.2, 0.12, [0, 0.82, -4.2425, 0, PI, 0]); o.etiket(Y.koyu, 'santiye_b', 1.2, [0, 1.12, -4.2425, 0, PI, 0]); for (const s of [1, -1]) { o.yer([s * 0.915, 1.28, -4.135, 0, PI - s * 0.83, 0], () => { camLamba(o, 'l_kirmizi', 0.13, 0.075, [s * 0.0, 0, 0.0]); }); camLamba(o, 'l_turuncu', 0.10, 0.07, [s * 0.66, 1.31, -4.245, 0, PI, 0]); o.etiket(Y.koyu, 'u_ezilme', 0.18, [s * 1.0625, 1.12, -3.8, 0, s * R2, 0]); }
  o.torna(Y.celik, [[-0.05, 0.05], [0, 0.065], [0.05, 0.05]], 16, [0, 0.72, -4.22, 0, 0, R2]); o.boru(Y.celik, [[-0.09, 0.7, -4.2], [-0.09, 0.7, -4.32], [0.09, 0.7, -4.32], [0.09, 0.7, -4.2]], 0.024, 8, 9, true);
  // egzoz, hava filtresi
  o.dikey(Y.koyu, 0.09, 0.34, 20, 0.36, 2.52, -2.72, { pah: 0.03 }); o.boru(Y.celik, [[0.36, 2.66, -2.72], [0.36, 3.05, -2.72], [0.36, 3.16, -2.76], [0.36, 3.22, -2.87]], 0.05, 12, 12); o.boru(Y.siyah, [[0.36, 3.19, -2.81], [0.36, 3.224, -2.877]], 0.043, 12, 1);
  o.dikey(Y.siyah, 0.055, 0.26, 12, -0.36, 2.45, -2.78); o.torna(Y.siyah, [[2.56, 0.05], [2.58, 0.135], [2.68, 0.14], [2.71, 0.10], [2.77, 0.085], [2.79, 0]], 20, [-0.36, 0, -2.78, 0, 0, R2]);
  // arka çamurluklar, basamak ve platform
  for (const s of [1, -1]) {
    o.profil(Y.sari, serit(yayNokta(-1.65, R, R + 0.13, PI * 0.97, PI * 0.16, 14), -0.045), 0.68, [s * IZ, 0, 0], { pah: 0.01, yum: 0.6 }); o.profil(Y.siyah, serit(yayNokta(-1.65, R, R + 0.14, PI * 0.98, PI * 0.15, 14), -0.06), 0.05, [s * (IZ + 0.35), 0, 0], { pah: 0.012, yum: 0.6 });
    o.profil(Y.koyu, yuvar([[-1.0, 1.28], [-0.12, 1.28], [-0.12, 1.36], [-1.0, 1.36]], 0.02), 0.56, [s * 1.06, 0, 0], { pah: 0.01 }); platform(o, 0.52, 0.82, [s * 1.07, 1.366, -0.55]);
    for (const [y, x] of [[0.42, 1.24], [0.72, 1.20], [1.02, 1.16]]) basamak(o, s * x, y, -0.5, 0.26, 0, 0.42); for (const z of [-0.30, -0.70]) o.cubuk(Y.koyu, [s * 1.27, 0.38, z], [s * 1.16, 1.3, z], 0.022, 0.022, 8); tutamak(o, [[s * 1.3, 1.36, -0.92], [s * 1.3, 2.2, -0.92], [s * 1.16, 2.42, -0.98]], Y.koyu, 0.017); tutamak(o, [[s * 1.3, 1.36, -0.18], [s * 1.3, 2.05, -0.18], [s * 1.1, 2.2, -0.06]], Y.koyu, 0.017);
    o.kutu(Y.koyu, 0.4, 0.42, 0.62, [s * 0.76, 1.02, -0.62], { pah: 0.03 }); kapak(o, 0.46, 0.3, [s * 0.961, 1.02, -0.62, 0, s * R2, 0], { yuz: Y.koyu, mentese: s, etiket: s > 0 ? ['aku', 0.15, 0, 0.08] : ['hidrolik', 0.2, 0, 0.09] });
  }
  hortumlar(o, [[0.3, 1.1, -0.55], [0.32, 1.18, -0.2], [0.26, 1.2, 0.12], [0.22, 1.2, 0.34]], 0.02, 3, 0.055, [0, 1, 0]); hortumlar(o, [[-0.3, 1.1, -0.55], [-0.32, 1.18, -0.2], [-0.26, 1.2, 0.12], [-0.22, 1.2, 0.34]], 0.02, 3, 0.055, [0, 1, 0]);

  // ================= kabin (kök kab: 0, 1.35, −0.75) =================
  const camlar = new Orgu(), CAM = Y.siyah;
  o.yer([0, 1.35, -0.75], () => {
    const yan = yuvar([[-0.86, 0.02, 0.04], [0.62, 0.02, 0.06], [0.90, 0.40, 0.14], [0.86, 0.9, 0.1], [0.70, 1.86, 0.1], [0.52, 2.0, 0.1], [-0.78, 2.0, 0.1], [-0.88, 1.8, 0.08]], 0.06, 4);
    const D1 = yuvar([[-0.76, 0.86], [-0.76, 1.84], [-0.40, 1.84], [-0.40, 0.86]], 0.05, 4), D2 = yuvar([[-0.31, 0.30], [-0.31, 1.84], [0.56, 1.84], [0.74, 0.9], [0.78, 0.45], [0.60, 0.22], [-0.2, 0.22]], 0.07, 4);
    for (const s of [1, -1]) {
      o.profil(Y.koyu, yan, 0.06, [s * 0.72, 0, 0], { pah: 0.016, delik: [D1, D2] }); kapak(o, 0.42, 0.62, [s * 0.748, 0.48, -0.56, 0, s * R2, 0], { mentese: 0, kol: false, etiket: s > 0 ? ['ezilme', 0.2, 0, 0.12] : ['genel', 0.2, 0, 0.12] });
      o.kutu(Y.siyah, 0.03, 0.05, 0.17, [s * 0.762, 0.82, -0.2], { pah: 0.01 }); o.kutu(Y.siyah, 0.006, 1.7, 0.012, [s * 0.751, 1.02, -0.355], { pah: 0 }); for (const y of [0.55, 1.5]) o.dikey(Y.koyu, 0.018, 0.1, 8, s * 0.758, y, 0.66 + (y > 1 ? -0.02 : 0.1), { pah: 0 });
      for (const [z, y] of [[-0.8, 0.98], [0.62, 0.98]]) if (z < 0) o.kutu(Y.sari, 0.12, 1.92, 0.12, [s * 0.70, y + 0.02, z - 0.06], { pah: 0.025 }); // arka ROPS direği
      camlar.profil(CAM, D1.map(([z, y]) => [z * 1.0, y]), 0.01, [s * 0.72, 1.35, -0.75], { pah: 0 }); camlar.profil(CAM, D2, 0.01, [s * 0.72, 1.35, -0.75], { pah: 0 });
      lambaKoy(o, [s * 0.52, 2.13, 0.60, 0.12, 0, 0], 0.18, 0.12, { ayak: 0.04 }); lambaKoy(o, [s * 0.52, 2.13, -0.9, 0.12, PI, 0], 0.18, 0.12, { ayak: 0.04 }); tutamak(o, [[s * 0.74, 1.8, 0.62], [s * 0.98, 1.86, 0.78], [s * 1.03, 1.86, 0.79]], Y.siyah, 0.013); ayna(o, [s * 1.06, 1.68, 0.8, 0, -s * 0.12, 0], 0.2, 0.36);
    }
    o.kutu(Y.koyu, 1.5, 0.1, 1.5, [0, 0.05, -0.11]); o.kutu(Y.koyu, 1.38, 0.8, 0.05, [0, 0.45, -0.85]); o.kutu(Y.koyu, 1.38, 0.1, 0.05, [0, 1.92, -0.85]); o.kutu(Y.koyu, 1.38, 0.07, 0.05, [0, 1.90, 0.68, 0.17]); o.kutu(Y.koyu, 1.38, 0.09, 0.06, [0, 0.10, 0.70, -0.5]);
    o.profil(Y.sari, yuvar([[-0.98, 1.98, 0.02], [0.72, 1.98, 0.02], [0.68, 2.09, 0.05], [0.3, 2.14, 0.3], [-0.9, 2.13, 0.08]], 0.03, 4), 1.62, null, { pah: 0.045 }); tepeLambasi(o, 0.52, 2.14, -0.55); o.boru(Y.siyah, [[-0.56, 2.12, -0.7], [-0.6, 2.5, -0.9], [-0.64, 2.8, -1.2]], 0.005, 5, 8); o.kutu(Y.koyu, 0.8, 0.12, 0.5, [0, 2.17, -0.5], { pah: 0.04 });
    camlar.yer([0, 1.35, -0.75], () => { camlar.kutu(CAM, 1.38, 1.05, 0.01, [0, 1.38, 0.79, -0.165]); camlar.kutu(CAM, 1.38, 0.72, 0.01, [0, 0.52, 0.84, 0.10]); camlar.kutu(CAM, 1.38, 1.02, 0.01, [0, 1.36, -0.85]); });
    silecek(o, [0.1, 0.88, 0.885], [0.3, 1.32, 0.812], 0.6); o.kutu(Y.koyu, 1.38, 0.05, 0.03, [0, 0.875, 0.865], { pah: 0.008 });
    // iç: koltuk, direksiyon, gösterge, sağda kova ve kol kumandası, ekran, pedallar
    koltukKoy(o, 0, 0.46, -0.32, { konsol: false }); o.kutu(Y.paspas, 1.3, 0.014, 0.95, [0, 0.107, 0.22]);
    o.kutu(Y.ic, 0.24, 0.42, 0.72, [-0.46, 0.34, -0.22], { pah: 0.03 }); o.kutu(Y.icKoyu, 0.22, 0.02, 0.68, [-0.46, 0.555, -0.22], { pah: 0.008 }); for (const x of [-0.40, -0.52]) kumandaKolu(o, [x, 0.56, 0.02], 1, 0.16); o.etiket(Y.icKoyu, 'dugmeler', 0.16, [-0.46, 0.567, -0.16, -R2, 0, 0]); o.kutu(Y.koltukYan, 0.12, 0.05, 0.28, [-0.42, 0.62, -0.36], { pah: 0.02 });
    o.profil(Y.ic, yuvar([[0.34, 0.1], [0.62, 0.1], [0.66, 0.6], [0.52, 0.80, 0.08], [0.40, 0.72, 0.05]], 0.04, 4), 0.30, null, { pah: 0.03 }); pano(o, 'panel_makine', 0.32, [0, 0.86, 0.50, 0.62, PI, 0], { cerceve: 0.018 }); o.cubuk(Y.icKoyu, [0, 0.62, 0.46], [0, 0.86, 0.22], 0.034, 0.028, 12);
    o.cubuk(Y.icKoyu, [-0.58, 0.55, 0.1], [-0.58, 0.95, 0.34], 0.015, 0.015, 8); pano(o, 'ekran', 0.2, [-0.56, 1.05, 0.36, 0.06, 2.66, 0], { cerceve: 0.016, isik: Y.ekran }); for (const x of [-0.18, 0.18]) pedal(o, x, 0.21, 0.52, 0.09, 0.17, 0);
    o.kutu(Y.icAcik, 1.4, 0.02, 1.4, [0, 1.972, -0.12], { pah: 0.004 }); pano(o, 'radyo', 0.18, [0.3, 1.9, 0.48, -0.5, PI, 0], { cerceve: 0.008 }); o.etiket(Y.icAcik, 'emniyet', 0.2, [0.4, 1.961, 0.25, R2, 0, PI]); yanginTupu(o, [0.56, 0.30, -0.72]); o.kutu(Y.ic, 1.3, 0.05, 0.2, [0, 0.84, -0.73], { pah: 0.012 });
  });
  o.kemik = SIM; direksiyon(o, [0, 0, 0], 0.19); o.kemik = 0;

  // ================= ön şasi (kemik 1) =================
  o.kemik = 1;
  for (const s of [1, -1]) {
    o.profil(Y.sari, yuvar([[0.16, 0.66], [2.28, 0.60], [2.46, 0.78], [2.42, 1.2, 0.1], [1.5, 1.42, 0.2], [1.0, 2.32, 0.1], [0.62, 2.42, 0.12], [0.34, 2.24, 0.1], [0.20, 1.34, 0.1]], 0.08, 4), 0.07, [s * 0.40, 0, 0], { pah: 0.016 }); pimBasi(o, 0.1, [s * 0.445, 2.2, 0.6, 0, s * R2, 0]); pimBasi(o, 0.075, [s * 0.445, 1.95, 0.85, 0, s * R2, 0]);
    o.profil(Y.siyah, serit(yayNokta(1.65, R, R + 0.12, PI * 0.80, PI * 0.12, 14), -0.045), 0.68, [s * IZ, 0, 0], { pah: 0.01, yum: 0.6 }); o.cubuk(Y.koyu, [s * 0.44, 1.5, 1.32], [s * 0.9, 1.72, 1.4], 0.03, 0.03, 8);
    o.kutu(Y.koyu, 0.2, 0.06, 0.06, [s * 0.60, 1.86, 1.02]); lambaKoy(o, [s * 0.76, 1.98, 1.08, 0.06, 0, 0], 0.22, 0.15, { ayak: 0.06, kafes: true }); camLamba(o, 'l_turuncu', 0.07, 0.12, [s * 0.94, 1.98, 1.10]); o.etiket(Y.sari, 'u_ezilme', 0.2, [s * 0.4365, 1.72, 0.86, 0, s * R2, 0]); civataSira(o, [s * 0.436, 0.82, 1.4], [s * 0.436, 0.82, 1.9], 4, 0.018, [0, s * R2, 0]);
  }
  o.kutu(Y.sari, 0.76, 0.12, 2.0, [0, 0.72, 1.3], { pah: 0.02 }); o.kutu(Y.sari, 0.76, 0.9, 0.08, [0, 1.5, 0.30, -0.06], { pah: 0.016 }); o.profil(Y.sari, serit([[2.40, 1.16], [1.48, 1.38], [1.0, 2.2]], 0.05), 0.76, null, { pah: 0.01 }); o.kutu(Y.sari, 0.76, 0.1, 0.4, [0, 2.32, 0.76], { pah: 0.02 });
  for (const y of [0.80, 1.10]) o.profilY(Y.sari, yuvar([[-0.42, 0.42], [0.42, 0.42], [0.17, -0.14, 0.14], [-0.17, -0.14, 0.14]], 0.08, 4), 0.06, [0, y, 0], { pah: 0.014 });
  o.silindir(Y.koyu, 0.15, IZ * 2 - 0.5, 18, [0, R, 1.65]); o.geo(Y.koyu, new THREE.SphereGeometry(0.3, 18, 12), [0, R, 1.65]); o.silindir(Y.celik, 0.085, 0.86, 18, [0, 2.2, 0.6]); o.silindir(Y.celik, 0.06, 0.86, 14, [0, 1.95, 0.85]);
  hortumlar(o, [[0.2, 1.6, 0.34], [0.2, 2.1, 0.42], [0.22, 2.48, 0.66], [0.26, 2.42, 1.0]], 0.018, 3, 0.05, [1, 0, 0]);

  // ================= kaldırma kolu (kemik 2): kıvrık iki sac kol, travers, Z külbütörü =================
  o.kemik = 2;
  const kolK = yuvar([[-0.16, -0.12, 0.14], [0.6, -0.26, 0.3], [1.5, -0.30, 0.4], [2.5, -0.36, 0.3], [KOL_L - 0.02, -0.17, 0.10], [KOL_L + 0.15, 0, 0.12], [KOL_L - 0.02, 0.16, 0.10], [2.5, 0.10, 0.3], [1.4, 0.34, 0.4], [0.5, 0.22, 0.3], [-0.16, 0.14, 0.14]], 0.1, 6);
  for (const s of [1, -1]) {
    o.profil(Y.sari, kolK, 0.075, [s * 0.60, 0, 0], { pah: 0.016, yum: 0.6 }); for (const [z, r] of [[0, 0.15], [KOL_L, 0.14]]) { o.silindir(Y.sari, r, 0.15, 24, [s * 0.60, 0, z]); pimBasi(o, r * 0.66, [s * 0.678, 0, z, 0, s * R2, 0]); }
    o.silindir(Y.sari, 0.11, 0.13, 20, [s * 0.56, -0.15, 1.1]); pimBasi(o, 0.065, [s * 0.64, -0.15, 1.1, 0, s * R2, 0]);
    o.etiket(Y.sari, 'no_yukle', 0.56, [s * 0.6385, 0.02, 1.72, 0, s * R2, s * 0.03]); uyariSeridi(o, 0.5, 0.09, [s * 0.6385, -0.10, 2.72, 0, s * R2, s * 0.05], 'sk_serit'); o.etiket(Y.sari, 'u_ezilme', 0.18, [s * 0.6385, 0.02, 0.62, 0, s * R2, 0]);
    o.boru(Y.acik, [[s * 0.55, 0.12, 0.2], [s * 0.55, 0.24, 0.9], [s * 0.55, 0.20, 1.6], [s * 0.55, 0.08, 2.3]], 0.017, 8, 14); o.boru(Y.acik, [[s * 0.55, 0.06, 0.2], [s * 0.55, 0.18, 0.9], [s * 0.55, 0.14, 1.6], [s * 0.55, 0.02, 2.3]], 0.017, 8, 14); for (const z of [0.7, 1.5, 2.1]) o.kutu(Y.koyu, 0.03, 0.12, 0.05, [s * 0.555, 0.19 - Math.abs(z - 1.1) * 0.05, z]);
  }
  o.silindir(Y.sari, 0.13, 1.2, 22, [0, -0.02, 1.95]); for (const s of [1, -1]) o.profil(Y.sari, yuvar([[1.86, -0.1], [2.06, -0.1], [2.02, 0.40, 0.1], [1.80, 0.40, 0.1]], 0.06, 4), 0.05, [s * 0.14, 0, 0], { pah: 0.01 }); pimBasi(o, 0.07, [0.17, 0.32, 1.92, 0, R2, 0]); pimBasi(o, 0.07, [-0.17, 0.32, 1.92, 0, -R2, 0]); o.silindir(Y.celik, 0.07, 1.36, 18, [0, 0, KOL_L]);

  // ================= kova (kemik 3) =================
  o.kemik = 3;
  const ic = egri([[-0.12, 0.25], [-0.27, -0.1], [-0.26, -0.45], [-0.08, -0.72], [0.2, -0.86], [0.6, -0.90], [1.02, -0.915]], 4); // iç yüz (z, y): pim (0,0), ağız ileride
  o.profil(Y.kova, serit(ic, -0.032), KW, null, { pah: 0.006 }); o.profil(Y.sari, serit(ic.slice(0, 18).map(([z, y]) => [z - 0.03 * (y > -0.7 ? 1 : 0.4), y - 0.034 * (y > -0.7 ? 0.2 : 1)]), -0.012), KW - 0.02, null, { pah: 0 });
  o.profil(Y.sari, yuvar([[-0.20, 0.24], [-0.06, 0.22], [0.18, 0.30], [0.16, 0.345], [-0.08, 0.30], [-0.2, 0.32]], 0.02), KW, null, { pah: 0.006 }); // üst siper
  for (const s of [1, -1]) {
    o.profil(Y.kova, yuvar([[-0.18, 0.28], [-0.32, -0.1, 0.2], [-0.30, -0.48, 0.2], [-0.10, -0.78, 0.2], [0.2, -0.935, 0.2], [1.04, -0.95, 0.02], [0.98, -0.72, 0.05], [0.44, -0.12, 0.2], [0.12, 0.30, 0.05]], 0.05, 5), 0.04, [s * (KW / 2), 0, 0], { pah: 0.01 }); o.profil(Y.palet, serit([[1.05, -0.94], [0.99, -0.72], [0.46, -0.13], [0.13, 0.29]], 0.075), 0.06, [s * (KW / 2 + 0.006), 0, 0], { pah: 0.01 });
    for (const x of [0.53, 0.67]) o.profil(Y.sari, yuvar([[-0.02, -0.14, 0.1], [0.12, 0, 0.1], [0.0, 0.14, 0.1], [-0.26, 0.24], [-0.30, -0.16], [-0.24, -0.5]], 0.06, 4), 0.045, [s * (x + 0.005), 0, 0], { pah: 0.01 }); o.profil(Y.sari, yuvar([[-0.36, 0.42, 0.1], [-0.10, 0.44, 0.1], [-0.1, 0.24], [-0.24, -0.1], [-0.30, -0.1]], 0.05, 4), 0.045, [s * 0.1, 0, 0], { pah: 0.01 });
  }
  o.silindir(Y.celik, 0.065, 0.3, 16, [0, 0.32, -0.18]); o.kutu(Y.asinmis, KW + 0.02, 0.034, 0.24, [0, -0.93, 1.0], { pah: 0.008 }); for (const x of [-1.0, -0.5, 0, 0.5, 1.0]) o.profil(Y.palet, serit(egri([[-0.28, -0.52], [-0.10, -0.80], [0.2, -0.93]], 4), -0.03), 0.09, [x, -0.02, -0.02], { pah: 0.006 });
  o.etiket(Y.sari, 'santiye', 1.3, [0, -0.17, -0.3245, 0, PI, 0]);
  for (let i = 0; i < 8; i++) o.yer([-KW / 2 + 0.16 + i * ((KW - 0.32) / 7), -0.925, 1.10, R2, 0, 0], () => { o.kutu(Y.palet, 0.1, 0.24, 0.09, [0, 0, 0], { pah: 0.014 }); o.kutu(Y.asinmis, 0.085, 0.18, 0.075, [0, 0.19, 0], { pah: 0.01, bic: (x, y, z) => (y > 0 ? [-x * 0.014, 0, -z * 0.029] : null) }); o.silindir(Y.koyu, 0.012, 0.11, 8, [0, 0.08, 0], { pah: 0 }); });

  // ================= tekerler =================
  teker.forEach((t, i) => { o.kemik = 4 + i; const s = i % 2 ? 1 : -1; o.yer([0, 0, 0], () => { lastik(o, -LW / 2, LW / 2, R + 0.02, 0.46, { tur: 'v', n: 20, d: 0.055, dilim: 40 }); jantBuyuk(o, LW, 0.46, s); }, 1); });

  // ================= hidrolikler: iki kaldırma, bir devirme; külbütör ve kova çubuğu =================
  const dugum = (u, x, y, z) => { const q = new THREE.Object3D(); q.position.set(x, y, z); u.add(q); return q; };
  const kaldirma = pistonKur(on, [0, 0.82, 1.92], dugum(kol, 0, -0.15, 1.1)); // iki yanda birer tane (x ±0,5)
  const kulbe = new THREE.Object3D(), cubuk = new THREE.Object3D(); kulbe.position.set(0, 0.32, 1.92); kol.add(kulbe, cubuk);
  const UST = 0.62, ALT = 0.60, ustUc = dugum(kulbe, 0, UST, 0), devirme = pistonKur(on, [0, 1.95, 0.85], ustUc), kovaPim = new THREE.Vector3(0, 0.32, -0.18), tv = new THREE.Vector3(), tw = new THREE.Vector3();
  // külbütör açısı: alt ucundan kova pimine sabit boylu çubuk (iki çember kesişimi)
  const CB = 1.02;
  function bagla() {
    kova.updateMatrix(); tv.copy(kovaPim).applyMatrix4(kova.matrix); const dz = tv.z - 1.92, dy = tv.y - 0.32, d = Math.min(ALT + CB - 1e-3, Math.max(CB - ALT + 1e-3, Math.hypot(dz, dy))), a = (ALT * ALT - CB * CB + d * d) / (2 * d), h = Math.sqrt(Math.max(0, ALT * ALT - a * a)), uz = dz / d, uy = dy / d;
    const ez = uz * a + uy * h, ey = uy * a - uz * h; kulbe.rotation.x = Math.atan2(-ez, -ey); cubuk.position.set(0, 0.32 + ey, 1.92 + ez); cubuk.rotation.x = Math.atan2(-(tv.y - 0.32 - ey), tv.z - 1.92 - ez);
  }
  const acilar = { kirma: 0, kol: -0.42, kova: 0 }; // kol: yükseliş (rad), kova: dünyaya göre taban eğimi (+ topla, − boşalt)
  const eklem = () => { on.rotation.y = acilar.kirma; kol.rotation.x = -acilar.kol; kova.rotation.x = -(acilar.kova - acilar.kol); bagla(); };
  const once = { ...acilar }; for (const [k, v] of [[-0.62, 0], [-0.62, 0.8], [-0.1, 0], [0.4, 0.7], [0.75, 0.6], [0.75, -0.8], [0.3, -0.9]]) { acilar.kol = k; acilar.kova = v; eklem(); kaldirma.olc(); devirme.olc(); } Object.assign(acilar, once); eklem();
  const k1 = kemikler.push(...kaldirma.kemikler) - 2; kaldirma.ciz(o, k1, { r: 0.085, xler: [0.5, -0.5], boya: Y.sari, krom: Y.krom, celik: Y.celik });
  const k2 = kemikler.push(...devirme.kemikler) - 2; devirme.ciz(o, k2, { r: 0.095, boya: Y.sari, krom: Y.krom, celik: Y.celik });
  const KU = o.kemik = kemikler.push(kulbe) - 1; for (const s of [1, -1]) o.profil(Y.sari, yuvar([[-0.09, UST + 0.08, 0.08], [0.09, UST + 0.08, 0.08], [0.15, 0.1, 0.2], [0.09, -ALT - 0.08, 0.08], [-0.09, -ALT - 0.08, 0.08], [-0.15, 0.1, 0.2]], 0.06, 5), 0.045, [s * 0.075, 0, 0], { pah: 0.012 }); o.silindir(Y.celik, 0.05, 0.26, 14, [0, UST, 0]); o.silindir(Y.celik, 0.05, 0.26, 14, [0, -ALT, 0]); o.silindir(Y.sari, 0.11, 0.24, 20);
  const CU = o.kemik = kemikler.push(cubuk) - 1; o.profil(Y.sari, yuvar([[-0.09, -0.09, 0.08], [0.14, -0.055, 0.05], [CB - 0.14, -0.055, 0.05], [CB + 0.09, -0.09, 0.08], [CB + 0.09, 0.09, 0.08], [CB - 0.14, 0.055, 0.05], [0.14, 0.055, 0.05], [-0.09, 0.09, 0.08]], 0.05, 5), 0.09, null, { pah: 0.014 });
  H.disi.push(k1, k1 + 1, k2, k2 + 1, KU, CU);

  const cam = duzAg(camlar, 'cam', makineCam(), false); cam.renderOrder = 2; arka.add(cam);
  const operator = operatorKur({ eller: [[0.18, 0.36, 0.42], [-0.18, 0.36, 0.42]], ayak: 0.66, baret: '#f3f1ea' }); operator.position.set(0, 0.60, -0.30); kab.add(operator);
  const surucu = makineSurucu({ kok: kab, goz: [0, 1.32, -0.28], taban: 0.115, merkez: [0, 0.90, 0.18], egim: 0.80, R: 0.19, operator, simitKemik: simit });
  const govde = govdeAgi(o, grup, kemikler, 'yukleyici_govde', [0, 1.8, 0.4, 6.4], H);

  // ================= kovadaki toprak: alttan üste sıralı kesekler (doluluk kadarı görünür) =================
  const TOPN = AYAR.mobil ? 160 : 340, toplar = new THREE.InstancedMesh(kesekGeo(), new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.96 }), TOPN); toplar.name = 'kova_yuku';
  toplar.castShadow = toplar.receiveShadow = true; toplar.frustumCulled = false; toplar.userData.eskitildi = toplar.material.userData.eskitildi = true;
  {
    const q = new THREE.Object3D(), c = new THREE.Color(), dizi = [], kat = AYAR.mobil ? 1.35 : 1; let s = 7; const rnd = () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296; };
    for (let i = 0; i < TOPN; i++) { const x = (rnd() - 0.5) * (KW - 0.25), z = 0.02 + rnd() * 0.92, tepe = 0.55 * Math.max(0, 1 - Math.abs(x) / (KW / 2)) ** 0.6 * (1 - Math.abs(z - 0.45) / 0.6); dizi.push({ x, z, y: -0.84 + rnd() * Math.max(0.12, tepe + 0.35), r: (0.05 + rnd() ** 2 * 0.11) * kat }); }
    dizi.sort((a, b) => a.y - b.y).forEach((t, i) => { q.position.set(t.x, t.y, t.z); q.rotation.set(rnd() * 6, rnd() * 6, 0); q.scale.set(t.r, t.r * 0.8, t.r); q.updateMatrix(); toplar.setMatrixAt(i, q.matrix); toplar.setColorAt(i, c.set('#ad8e66').multiplyScalar(0.72 + rnd() * 0.5)); });
  }
  toplar.count = 0; kova.add(toplar);

  let aOn = 0, aArka = 0;
  function uygula() { eklem(); kaldirma.guncelle(); devirme.guncelle(); teker[0].rotation.x = teker[1].rotation.x = aArka; teker[2].rotation.x = teker[3].rotation.x = aOn; }
  uygula();
  return {
    grup, on, arka, kol, kova, operator, surucu, acilar, uygula, govde, toplar, tepeLamba: new THREE.Object3D(), // tepe lambası gövdenin içinde; kip döndürmek isterse boş düğüm
    ogeler: { KOL_PIM, KOL_L },
    tekerDondur(dOn, dArka) { aOn += dOn; aArka += dArka; },
    kovaAgizDunya(v) { return v.set(0, -0.92, 1.1).applyMatrix4(kova.matrixWorld); }, // kesici kenarın ortası (dünya)
    kovaIcDunya(v) { return v.set(0, -0.5, 0.45).applyMatrix4(kova.matrixWorld); },   // kova içinin ortası
    onYon(v) { return v.set(0, 0, 1).transformDirection(on.matrixWorld); },
    kabinGoz(v) { return v.set(0, 1.36, -0.24).applyMatrix4(kab.matrixWorld); },
    egzozDunya(v) { return v.set(0.36, 3.24, -2.9).applyMatrix4(arka.matrixWorld); },
    toprakOran(k) { toplar.count = Math.round(Math.max(0, Math.min(1, k)) * TOPN); toplar.instanceMatrix.needsUpdate = true; },
  };
}
