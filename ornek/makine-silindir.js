// Keçi ayaklı toprak silindiri (kodla, marka/logo yok): kırma şasi, ayaklı titreşimli tambur, tırnaklı arka lastikler,
// kapaklı motor bölmesi, camlı kabin. Gövde tek çizim (makine-orgu.js, iskeletli); parçalar makine-parca.js.
// silindirSikistir: tamburun bastığı şeridi kazı alanında sıkıştırır. +Z ileri, kök kırma mafsalının altında yerde.
import * as THREE from './lib/three.module.js';
import { makineSurucu } from './makine-surucu.js';
import { AYAR } from './sahne.js';
import { Orgu, yuvar, serit, egri, yayNokta, makineCam, govdeAgi, duzAg, operatorKur } from './makine-orgu.js';
import { Y, civata, civataSira, civataHalka, pimBasi, kapak, izgara, lambaKoy, camLamba, tepeLambasi, uyariSeridi, basamak, tutamak, platform, hortumlar, koltukKoy, kumandaKolu, direksiyon, pedal, pano, yanginTupu, ayna, silecek, lastik, jantBuyuk } from './makine-parca.js';

const PI = Math.PI, R2 = PI / 2;

export function silindirOlustur() {
  Orgu.sade = !!AYAR.mobil;
  const RT = 0.78, AY = 0.09, TW = 2.13, TZ = 1.75, TY = RT + AY, RL = 0.78, LW = 0.6, LZ = -2.55, IZ = 0.96; // tambur yarıçapı, ayak boyu, en, mafsala uzaklık, mil yüksekliği; arka lastik
  const grup = new THREE.Group(); grup.name = 'silindir';
  const arka = new THREE.Group(), on = new THREE.Group(), kab = new THREE.Group(); grup.add(arka, on); kab.position.set(0, 1.42, -1.05); arka.add(kab);
  const tambur = new THREE.Group(); tambur.position.set(0, TY, TZ); on.add(tambur);
  const lastikSol = new THREE.Group(), lastikSag = new THREE.Group(); lastikSol.position.set(-IZ, RL, LZ); lastikSag.position.set(IZ, RL, LZ); arka.add(lastikSol, lastikSag);
  const kemikler = [grup, on, tambur, lastikSol, lastikSag], o = new Orgu({ yerKiri: true });
  const simit = new THREE.Group(), simitYer = new THREE.Group(); simitYer.position.set(0, 0.86, 0.17); simitYer.rotation.set(0.80, PI, 0); simitYer.add(simit); kab.add(simitYer);
  const SIM = kemikler.push(simit) - 1;

  // ================= tambur (kemik 2): kabuk, sıra sıra keçi ayakları, bombeli yan kapaklar =================
  o.kemik = 2;
  o.torna(Y.palet, [[-TW / 2, RT - 0.05], [-TW / 2, RT - 0.012], [-TW / 2 + 0.012, RT], [TW / 2 - 0.012, RT], [TW / 2, RT - 0.012], [TW / 2, RT - 0.05]], 48);
  const SIRA = AYAR.mobil ? 6 : 8, CEV = AYAR.mobil ? 14 : 20;
  for (let q = 0; q < SIRA; q++) for (let i = 0; i < CEV; i++) {
    const a = (i + (q % 2) * 0.5) / CEV * PI * 2, x = (q / (SIRA - 1) - 0.5) * (TW - 0.24);
    o.yer([x, Math.cos(a) * RT, Math.sin(a) * RT, a, 0, 0], () => { const u = [0.092, 0.075], t = [0.058, 0.046]; o.alti(Y.palet, [[-u[0], -0.02, -u[1]], [u[0], -0.02, -u[1]], [-t[0], AY, -t[1]], [t[0], AY, -t[1]], [-u[0], -0.02, u[1]], [u[0], -0.02, u[1]], [-t[0], AY, t[1]], [t[0], AY, t[1]]], AYAR.mobil ? 0 : 0.012); if (!AYAR.mobil) o.kutu(Y.asinmis, t[0] * 1.72, 0.004, t[1] * 1.72, [0, AY + 0.001, 0], { pah: 0 }); });
  }
  for (const s of [1, -1]) {
    const D = (L) => (s > 0 ? L : L.map(([a, b]) => [-a, b]).reverse()); o.torna(Y.koyu, D([[TW / 2 - 0.004, RT - 0.02], [TW / 2 - 0.05, RT - 0.06], [TW / 2 - 0.07, 0.5], [TW / 2 - 0.02, 0.36], [TW / 2 - 0.02, 0]]), 36);
    for (let i = 0; i < 8; i++) { const a = i / 8 * PI * 2; o.yer([s * (TW / 2 - 0.045), 0, 0, a, 0, 0], () => o.kutu(Y.koyu, 0.05, 0.36, 0.03, [0, 0.54, 0], { pah: 0.006 })); } civataHalka(o, 0.31, 14, 0.017, [s * (TW / 2 - 0.018), 0, 0, 0, s * R2, 0]);
  }

  // ================= ön çatal (kemik 1) =================
  o.kemik = 1; const PX = TW / 2 + 0.17;
  for (const s of [1, -1]) {
    o.profil(Y.sari, yuvar([[-0.06, 1.44], [0.55, 1.34], [1.18, 1.34, 0.2], [1.42, 0.74, 0.2], [1.75, 0.52, 0.3], [2.08, 0.74, 0.2], [2.36, 1.34, 0.2], [2.86, 1.34], [2.94, 1.46], [2.94, 1.74], [2.86, 1.80], [0.0, 1.80]], 0.06, 6), 0.09, [s * PX, 0, 0], { pah: 0.018, yum: 0.6 });
    o.profil(Y.sari, yuvar([[0.3, 1.74], [2.7, 1.74], [2.7, 1.86], [0.3, 1.86]], 0.02), 0.16, [s * PX, 0, 0], { pah: 0.016 }); o.torna(Y.koyu, s > 0 ? [[PX - 0.08, 0.30], [PX + 0.06, 0.30], [PX + 0.09, 0.27], [PX + 0.09, 0.15], [PX + 0.16, 0.13], [PX + 0.16, 0]] : [[-PX - 0.16, 0], [-PX - 0.16, 0.13], [-PX - 0.09, 0.15], [-PX - 0.09, 0.27], [-PX - 0.06, 0.30], [-PX + 0.08, 0.30]], 32, [0, TY, TZ]);
    civataHalka(o, 0.225, 10, 0.017, [s * (PX + 0.091), TY, TZ, 0, s * R2, 0]); hortumlar(o, [[s * (PX + 0.15), TY + 0.03, TZ - 0.02], [s * (PX + 0.17), TY + 0.3, TZ - 0.22], [s * (PX + 0.10), 1.6, 1.28], [s * (PX + 0.07), 1.72, 0.7], [s * 0.6, 1.66, 0.28]], 0.018, 2, 0.045, [0, 0, 1]);
    o.etiket(Y.sari, 'no_silin', 0.5, [s * (PX + 0.0465), 1.56, 2.42, 0, s * R2, 0]); o.etiket(Y.sari, 'u_ezilme', 0.18, [s * (PX + 0.0465), 1.56, 0.62, 0, s * R2, 0]); uyariSeridi(o, 0.5, 0.08, [s * (PX + 0.0455), 1.42, 1.0, 0, s * R2, 0], 'sk_serit');
  }
  const EN = PX * 2; o.kutu(Y.sari, EN, 0.32, 0.18, [0, 1.60, 2.86], { pah: 0.04 }); o.kutu(Y.sari, EN, 0.36, 0.42, [0, 1.62, 0.36], { pah: 0.04 }); platform(o, EN - 0.3, 0.32, [0, 1.806, 0.36]); uyariSeridi(o, 1.6, 0.12, [0, 1.60, 2.9515]); o.etiket(Y.sari, 'santiye', 1.0, [0, 1.735, 2.9515], { boy: 0.1 });
  for (const s of [1, -1]) { lambaKoy(o, [s * 1.02, 1.90, 2.84, 0.05, 0, 0], 0.2, 0.13, { ayak: 0.06, kafes: true }); camLamba(o, 'l_turuncu', 0.09, 0.09, [s * 1.12, 1.6, 2.953]); }
  for (const z of [TZ + RT + 0.17, TZ - RT - 0.17]) { o.kutu(Y.koyu, TW, 0.09, 0.05, [0, 0.52, z], { pah: 0.01 }); for (let i = 0; i < (AYAR.mobil ? 8 : 15); i++) o.kutu(Y.palet, 0.09, 0.14, 0.02, [(i / (AYAR.mobil ? 7 : 14) - 0.5) * (TW - 0.12), 0.56, z + (z > TZ ? -0.055 : 0.055), z > TZ ? -0.5 : 0.5], { pah: 0 }); for (const s of [1, -1]) o.cubuk(Y.koyu, [s * (TW / 2 + 0.02), 0.52, z], [s * PX, 1.4, z > TZ ? 2.72 : 0.92], 0.032, 0.032, 8); } // sıyırıcılar
  o.kutu(Y.sari, 0.8, 0.66, 0.5, [0, 1.16, 0.32], { pah: 0.05 }); for (const y of [0.82, 1.32]) o.profilY(Y.sari, yuvar([[-0.4, 0.4], [0.4, 0.4], [0.18, -0.16, 0.14], [-0.18, -0.16, 0.14]], 0.08, 4), 0.07, [0, y, 0], { pah: 0.014 });

  // ================= arka şasi (kemik 0) =================
  o.kemik = 0;
  for (const s of [1, -1]) o.profil(Y.koyu, yuvar([[-3.86, 0.72], [-0.7, 0.72], [-0.2, 0.86], [-0.2, 1.2], [-0.6, 1.32], [-3.86, 1.24]], 0.06), 0.07, [s * 0.46, 0, 0], { pah: 0.014 }); o.kutu(Y.koyu, 0.9, 0.08, 3.1, [0, 0.78, -2.2]); for (const y of [0.92, 1.22]) o.profilY(Y.koyu, yuvar([[-0.46, -0.66], [0.46, -0.66], [0.16, 0.14, 0.12], [-0.16, 0.14, 0.12]], 0.08, 4), 0.07, [0, y, 0], { pah: 0.014 }); o.dikey(Y.celik, 0.075, 0.74, 18, 0, 1.06, 0);
  o.silindir(Y.koyu, 0.14, IZ * 2 - 0.5, 16, [0, RL, LZ]); o.geo(Y.koyu, new THREE.SphereGeometry(0.28, 18, 12), [0, RL, LZ]); for (const s of [1, -1]) { o.cubuk(Y.koyu, [s * 0.32, 1.02, -0.62], [s * 0.36, 1.06, -0.05], 0.06, 0.06, 14); o.cubuk(Y.krom, [s * 0.36, 1.06, -0.05], [s * 0.38, 1.07, 0.16], 0.03, 0.03, 12); }
  // motor kaputu: arkaya alçalan yuvarlak gövde, kapaklar, arka ızgara
  const kesit = (w, y0, y1) => yuvar([[-w, y0, 0.03], [w, y0, 0.03], [w, y1, 0.2], [-w, y1, 0.2]], 0.1, 6), A = kesit(0.62, 1.2, 2.24), B = kesit(0.60, 1.2, 2.04);
  { const n = A.length, N = A.map((p, i) => { const a = A[(i + n - 1) % n], b = A[(i + 1) % n], q = [b[1] - a[1], -(b[0] - a[0])], l = Math.hypot(...q) || 1; return [q[0] / l, q[1] / l, 0]; }); for (let i = 0; i < n; i++) { const k = (i + 1) % n, d = ([x, y], z) => [x, y, z]; o.dort(d(A[i], -1.86), d(A[k], -1.86), d(B[k], -3.78), d(B[i], -3.78), N[i], N[k], N[k], N[i], Y.sari); } }
  o.profilZ(Y.sari, A, 0.1, [0, 0, -1.86], { pah: 0.02 }); o.profilZ(Y.sari, yuvar([[-0.64, 1.3, 0.04], [0.64, 1.3, 0.04], [0.60, 2.04, 0.18], [-0.60, 2.04, 0.18]], 0.1, 5), 0.24, [0, 0, -3.86], { pah: 0.04, delik: [yuvar([[-0.48, 1.4], [0.48, 1.4], [0.46, 1.9], [-0.46, 1.9]], 0.06)] }); izgara(o, 0.96, 0.52, 11, [0, 1.65, -3.88, 0, PI, 0]);
  for (const s of [1, -1]) { const e = s * (R2 + 0.0104); kapak(o, 0.78, 0.42, [s * 0.619, 1.9, -2.38, 0, e, 0], { mentese: s, panjur: [s * 0.10, 0, 0.42, 0.28, 6] }); kapak(o, 0.78, 0.40, [s * 0.611, 1.86, -3.24, 0, e, 0], { mentese: s, panjur: [0, 0, 0.6, 0.28, 6] }); tutamak(o, [[s * 0.48, 2.18, -2.05], [s * 0.48, 2.38, -2.05], [s * 0.48, 2.26, -3.5], [s * 0.48, 2.02, -3.5]], Y.koyu, 0.016); }
  platform(o, 0.6, 1.1, [0, 2.176, -2.75, -0.104, 0, 0]); o.etiket(Y.sari, 'sicak', 0.18, [0.2, 2.115, -3.5, -R2 - 0.104, 0, 0]);
  o.profilY(Y.koyu, yuvar([[-1.0, -3.72, 0.05], [1.0, -3.72, 0.05], [1.0, -4.02, 0.1], [0.78, -4.2, 0.2], [-0.78, -4.2, 0.2], [-1.0, -4.02, 0.1]], 0.05, 6), 0.52, [0, 1.02, 0], { pah: 0.05, yum: 0.5 }); uyariSeridi(o, 1.2, 0.12, [0, 0.88, -4.2025, 0, PI, 0]); o.etiket(Y.koyu, 'santiye_b', 1.1, [0, 1.10, -4.2025, 0, PI, 0]); for (const s of [1, -1]) camLamba(o, 'l_kirmizi', 0.13, 0.07, [s * 0.70, 1.33, -4.02, 0, PI, 0], Y.siyah);
  o.dikey(Y.koyu, 0.085, 0.3, 20, 0.34, 2.28, -3.1, { pah: 0.03 }); o.boru(Y.celik, [[0.34, 2.4, -3.1], [0.34, 2.72, -3.1], [0.34, 2.84, -3.14], [0.34, 2.90, -3.25]], 0.046, 12, 12); o.dikey(Y.siyah, 0.05, 0.22, 12, -0.34, 2.26, -3.05); o.torna(Y.siyah, [[2.34, 0.05], [2.36, 0.12], [2.45, 0.125], [2.48, 0.09], [2.53, 0.075], [2.55, 0]], 20, [-0.34, 0, -3.05, 0, 0, R2]);
  for (const s of [1, -1]) {
    o.profil(Y.sari, serit(yayNokta(LZ, RL, RL + 0.12, PI * 0.92, PI * 0.10, 14), -0.045), 0.64, [s * IZ, 0, 0], { pah: 0.01, yum: 0.6 }); o.etiket(Y.sari, 'filo3', 0.24, [s * 0.6305, 1.55, -2.05, 0, s * R2, 0]);
    o.profil(Y.koyu, yuvar([[-1.72, 1.24], [-0.32, 1.24], [-0.32, 1.33], [-1.72, 1.33]], 0.02), 0.36, [s * 0.92, 0, 0], { pah: 0.01 }); platform(o, 0.34, 1.34, [s * 0.92, 1.336, -1.02]); for (const y of [0.46, 0.86]) basamak(o, s * 1.02, y, -0.98, 0.22, 0, 0.42); for (const z of [-0.78, -1.18]) o.cubuk(Y.koyu, [s * 1.02, 0.42, z], [s * 1.02, 1.28, z], 0.022, 0.022, 8);
    tutamak(o, [[s * 1.08, 1.33, -1.62], [s * 1.08, 2.0, -1.62], [s * 0.9, 2.2, -1.7]], Y.koyu, 0.016); tutamak(o, [[s * 1.08, 1.33, -0.40], [s * 1.08, 2.1, -0.40], [s * 0.82, 2.3, -0.30]], Y.koyu, 0.016);
  }
  hortumlar(o, [[0, 1.26, -0.5], [0, 1.42, -0.22], [0, 1.46, 0.0], [0, 1.4, 0.14]], 0.02, 5, 0.06, [1, 0, 0]);

  // ================= kabin (kab: 0, 1.42, −1.05) =================
  const camlar = new Orgu(), CAM = Y.siyah;
  o.yer([0, 1.42, -1.05], () => {
    const yan = yuvar([[-0.80, 0, 0.04], [0.74, 0, 0.05], [0.82, 0.5, 0.1], [0.74, 1.80, 0.1], [0.60, 1.92, 0.1], [-0.72, 1.92, 0.1], [-0.82, 1.76, 0.08]], 0.06, 4), D1 = yuvar([[-0.70, 0.78], [-0.70, 1.78], [-0.36, 1.78], [-0.36, 0.78]], 0.05, 4), D2 = yuvar([[-0.27, 0.24], [-0.27, 1.78], [0.60, 1.78], [0.70, 0.5], [0.64, 0.24]], 0.07, 4);
    for (const s of [1, -1]) {
      o.profil(Y.koyu, yan, 0.06, [s * 0.72, 0, 0], { pah: 0.016, delik: [D1, D2] }); kapak(o, 0.40, 0.56, [s * 0.748, 0.42, -0.52, 0, s * R2, 0], { mentese: 0, kol: false, etiket: [s > 0 ? 'ezilme' : 'genel', 0.2, 0, 0.1] }); o.kutu(Y.siyah, 0.03, 0.05, 0.16, [s * 0.762, 0.76, -0.16], { pah: 0.01 }); o.kutu(Y.siyah, 0.006, 1.62, 0.012, [s * 0.751, 0.98, -0.315], { pah: 0 }); for (const y of [0.45, 1.45]) o.dikey(Y.koyu, 0.018, 0.1, 8, s * 0.758, y, 0.70, { pah: 0 });
      camlar.profil(CAM, D1, 0.01, [s * 0.72, 1.42, -1.05], { pah: 0 }); camlar.profil(CAM, D2, 0.01, [s * 0.72, 1.42, -1.05], { pah: 0 });
      lambaKoy(o, [s * 0.52, 2.05, 0.70, 0.12, 0, 0], 0.17, 0.11, { ayak: 0.04 }); lambaKoy(o, [s * 0.52, 2.05, -0.80, 0.12, PI, 0], 0.17, 0.11, { ayak: 0.04 }); tutamak(o, [[s * 0.74, 1.72, 0.72], [s * 0.96, 1.78, 0.86], [s * 1.0, 1.78, 0.87]], Y.siyah, 0.013); ayna(o, [s * 1.03, 1.6, 0.88, 0, -s * 0.12, 0], 0.19, 0.34);
    }
    o.kutu(Y.koyu, 1.5, 0.1, 1.56, [0, 0.03, -0.03]); o.kutu(Y.koyu, 1.38, 0.72, 0.05, [0, 0.40, -0.78]); o.kutu(Y.koyu, 1.38, 0.1, 0.05, [0, 1.84, -0.77]); o.kutu(Y.koyu, 1.38, 0.07, 0.05, [0, 1.82, 0.72, 0.06]); o.kutu(Y.koyu, 1.38, 0.09, 0.06, [0, 0.10, 0.75]);
    o.profil(Y.sari, yuvar([[-0.94, 1.90, 0.02], [0.86, 1.90, 0.02], [0.82, 2.01, 0.05], [0.4, 2.06, 0.3], [-0.86, 2.05, 0.08]], 0.03, 4), 1.62, null, { pah: 0.045 }); tepeLambasi(o, 0.5, 2.06, -0.5); o.kutu(Y.koyu, 0.8, 0.12, 0.5, [0, 2.09, -0.4], { pah: 0.04 });
    camlar.yer([0, 1.42, -1.05], () => { camlar.kutu(CAM, 1.38, 1.66, 0.01, [0, 0.98, 0.765, -0.06]); camlar.kutu(CAM, 1.38, 1.0, 0.01, [0, 1.28, -0.77]); }); silecek(o, [0.1, 0.18, 0.835], [0.32, 0.82, 0.80], 0.7);
    koltukKoy(o, 0, 0.42, -0.30, { konsol: false }); o.kutu(Y.paspas, 1.3, 0.014, 0.95, [0, 0.087, 0.24]); o.kutu(Y.ic, 0.24, 0.40, 0.70, [-0.46, 0.30, -0.18], { pah: 0.03 }); o.kutu(Y.icKoyu, 0.22, 0.02, 0.66, [-0.46, 0.505, -0.18], { pah: 0.008 }); kumandaKolu(o, [-0.44, 0.51, 0.04], 1, 0.16); o.etiket(Y.icKoyu, 'dugmeler', 0.16, [-0.46, 0.517, -0.14, -R2, 0, 0]);
    o.profil(Y.ic, yuvar([[0.34, 0.08], [0.60, 0.08], [0.62, 0.56], [0.50, 0.76, 0.08], [0.38, 0.68, 0.05]], 0.04, 4), 0.30, null, { pah: 0.03 }); pano(o, 'panel_makine', 0.32, [0, 0.82, 0.48, 0.62, PI, 0], { cerceve: 0.018 }); o.cubuk(Y.icKoyu, [0, 0.58, 0.44], [0, 0.82, 0.21], 0.034, 0.028, 12); for (const x of [-0.18, 0.18]) pedal(o, x, 0.19, 0.52, 0.09, 0.17, 0);
    o.kutu(Y.icAcik, 1.4, 0.02, 1.4, [0, 1.892, -0.02], { pah: 0.004 }); pano(o, 'radyo', 0.18, [0.3, 1.82, 0.52, -0.5, PI, 0], { cerceve: 0.008 }); yanginTupu(o, [0.56, 0.28, -0.64]);
  });
  o.kemik = SIM; direksiyon(o, [0, 0, 0], 0.185); o.kemik = 0;

  // ================= arka lastikler (kemik 3, 4) =================
  [[3, -1], [4, 1]].forEach(([k, s]) => { o.kemik = k; o.yer([0, 0, 0], () => { lastik(o, -LW / 2, LW / 2, RL + 0.02, 0.42, { tur: 'v', n: 18, d: 0.055, dilim: 38 }); jantBuyuk(o, LW, 0.42, s, { bijon: 12 }); }); });

  const cam = duzAg(camlar, 'cam', makineCam(), false); cam.renderOrder = 2; arka.add(cam);
  const operator = operatorKur({ eller: [[0.18, 0.36, 0.42], [-0.18, 0.36, 0.42]], ayak: 0.66, baret: '#f3f1ea' }); operator.position.set(0, 0.56, -0.28); kab.add(operator);
  const surucu = makineSurucu({ kok: kab, goz: [0, 1.28, -0.26], taban: 0.095, merkez: [0, 0.86, 0.17], egim: 0.80, R: 0.185, operator, simitKemik: simit });
  const govde = govdeAgi(o, grup, kemikler, 'silindir_govde', [0, 1.6, -0.6, 4.6], { almaz: [2, 3, 4, SIM], disi: [SIM] });

  const acilar = { kirma: 0 };
  let tamburAci = 0, lastikAci = 0, titZaman = 0, titGuc = 0;
  function uygula() {
    on.rotation.y = acilar.kirma; tambur.rotation.x = tamburAci; lastikSol.rotation.x = lastikSag.rotation.x = lastikAci;
    tambur.position.y = TY + Math.sin(titZaman * 95) * 0.006 * titGuc; // titreşim: tambur hafifçe sarsılır
  }
  uygula();
  return {
    grup, on, arka, tambur, operator, surucu, acilar, uygula, govde, tepeLamba: new THREE.Object3D(), // tepe lambası gövdenin içinde
    ogeler: { TAMBUR_Z: TZ, TAMBUR_R: RT + AY, TAMBUR_EN: TW, LASTIK_Z: LZ, LASTIK_R: RL, IZ },
    tekerDondur(dOn, dArka = dOn) { tamburAci += dOn; lastikAci += dArka; }, // tambur ve lastik açısı artışı (rad); ileri sürüşte ikisi de +
    titresim(acik, dt) { titZaman += dt; titGuc += ((acik ? 1 : 0) - titGuc) * Math.min(1, dt * 6); }, // her karede çağrılır
    get titresimGuc() { return titGuc; },
    tamburDunya(v) { return v.set(0, 0, 0).applyMatrix4(tambur.matrixWorld); },     // tambur ekseninin ortası (dünya)
    onYon(v) { return v.set(0, 0, 1).transformDirection(on.matrixWorld); },          // ön çatalın ileri yönü (dünya)
    kabinGoz(v) { return v.set(0, 1.32, -0.22).applyMatrix4(kab.matrixWorld); },
    egzozDunya(v) { return v.set(0.34, 2.95, -3.28).applyMatrix4(arka.matrixWorld); },
  };
}

// Tamburun bastığı şerit: (x, z) tambur ortası, (yonX, yonZ) ilerleme yönü, en tambur eni, dt saniye.
// Sıkıştırır (ezik → 1), tümsekleri komşu ortalamasına düzler, gevşek toprağı oturtur, çimi ezer ve iz dokusuna
// dünyaya sabit keçi ayağı deseni basar. Yeni sıkışan alan (m²) döner.
export function silindirSikistir(kazi, x, z, yonX, yonZ, en = 2.13, dt = 1 / 60) {
  if (!kazi?.icinde(x, z, 1)) return 0;
  const L = Math.hypot(yonX, yonZ) || 1, fx = yonX / L, fz = yonZ / L, BOY = 0.55, YAN = en / 2;
  const r = Math.hypot(BOY, YAN) + kazi.adim;
  const i0 = Math.max(1, Math.floor((x - r - kazi.x0) / kazi.adim)), i1 = Math.min(kazi.nx - 2, Math.ceil((x + r - kazi.x0) / kazi.adim));
  const j0 = Math.max(1, Math.floor((z - r - kazi.z0) / kazi.adim)), j1 = Math.min(kazi.nz - 2, Math.ceil((z + r - kazi.z0) / kazi.adim));
  if (i1 < i0 || j1 < j0) return 0;
  const n = kazi.nx, A = kazi.adim * kazi.adim, H = kazi.h;
  const k1 = Math.min(1, dt * 5), sik = Math.min(1, dt * 4);
  // önce hedef yükseklikler (3×3 ortalama, sıralama etkisi olmasın), sonra yaz
  const hedef = [];
  for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
    const wx = kazi.x0 + i * kazi.adim - x, wz = kazi.z0 + j * kazi.adim - z, boy = wx * fx + wz * fz, yan = -wx * fz + wz * fx;
    if (Math.abs(boy) > BOY || Math.abs(yan) > YAN) continue;
    const k = j * n + i;
    if (kazi.sabit[k]) continue;
    let t = 0;
    for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) t += H[k + b * n + a];
    hedef.push(k, t / 9);
  }
  let yeni = 0;
  for (let q = 0; q < hedef.length; q += 2) {
    const k = hedef[q];
    H[k] += (hedef[q + 1] - H[k]) * k1;
    if (kazi.yigin[k] > 0) { const d = Math.min(kazi.yigin[k], dt * 0.06); H[k] -= d; kazi.yigin[k] -= d; } // gevşek toprak oturur
    const once = kazi.ezik[k];
    kazi.ezik[k] = Math.min(1, once + sik);
    yeni += (kazi.ezik[k] - once) * A;
    if (kazi.cim[k] > 0) { kazi.cim[k] *= 1 - Math.min(1, dt * 3); kazi._cimIz = (kazi._cimIz || 0) + 1; }
  }
  if (!hedef.length) return 0;
  if ((kazi._cimIz || 0) > 40) { kazi._cimIz = 0; kazi.cimSurum++; }
  kazi._yaz(i0 - 1, j0 - 1, i1 + 1, j1 + 1);
  // iz dokusu: önceki tekerlek izlerini ezip yerine keçi ayağı çukurları (dünyaya sabit ızgara)
  if (kazi.izVeri) {
    const IP = kazi.izPx, pr = Math.ceil((Math.max(YAN, BOY) + 0.2) / IP), cx = (x - kazi.x0) / IP, cz = (z - kazi.z0) / IP;
    const fr = (v) => v - Math.floor(v);
    for (let py = Math.max(0, Math.floor(cz - pr)); py <= Math.min(kazi.izH - 1, Math.ceil(cz + pr)); py++)
      for (let px = Math.max(0, Math.floor(cx - pr)); px <= Math.min(kazi.izW - 1, Math.ceil(cx + pr)); px++) {
        const wx = (px - cx) * IP, wz = (py - cz) * IP, boy = wx * fx + wz * fz, yan = -wx * fz + wz * fx;
        if (Math.abs(boy) > BOY || Math.abs(yan) > YAN) continue;
        const ub = x * fx + z * fz + boy, uy = -x * fz + z * fx + yan, sira = Math.floor(uy / 0.3);
        const ayak = fr(ub / 0.31 + (sira & 1) * 0.5) < 0.36 && fr(uy / 0.3) < 0.42;
        kazi.izVeri[py * kazi.izW + px] = ayak ? 235 : 40;
      }
    kazi.izKirli = true;
  }
  return yeni;
}
