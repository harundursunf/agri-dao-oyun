// İş makinelerinin ortak parçaları (makine-orgu.js ile örülür): kapak, ızgara, lamba, koltuk, kumanda kolu, gösterge, direksiyon,
// lastik, jant, basamak, tutamak, hortum demeti, cıvata, etiketli levha. Marka ve logo yok. Telefonda (Orgu.sade) küçük parçalar atlanır.
// Yerleşim: parçalar kendi X-Y düzleminde durur, +Z dışarı bakar; t = [x, y, z, rx, ry, rz].
import * as THREE from './lib/three.module.js';
import { AYAR } from './sahne.js';
import { havaOrtamBagla } from './arac-ortam.js';
import { Orgu, TUR, BAG, yuzey, yuvar, serit, egri, ortamAgi, makineBoya } from './makine-orgu.js';
BAG.ayar = AYAR; BAG.ortam = havaOrtamBagla;

const PI = Math.PI;
export const Y = {
  sari: yuzey('#dc9a08', 0.40, 0, 0.34), sariTemiz: yuzey('#dc9a08', 0.38, 0, 0.16), koyu: yuzey('#2b2d31', 0.58, 0.1, 0.34), siyah: yuzey('#141517', 0.62, 0, 0.18, 0, TUR.plastik), gri: yuzey('#54585e', 0.5, 0.2, 0.32), acik: yuzey('#8d9298', 0.5, 0.2, 0.3),
  celik: yuzey('#8b8f94', 0.38, 0.85, 0.26), palet: yuzey('#55514c', 0.60, 0.62, 0.66), asinmis: yuzey('#c6c9cd', 0.24, 0.96, 0.10), krom: yuzey('#eef1f4', 0.10, 1, 0.02), kova: yuzey('#5f6165', 0.48, 0.7, 0.44),
  baklava: yuzey('#4b4e52', 0.5, 0.7, 0.36, 0, TUR.baklava), aluBaklava: yuzey('#9ea2a7', 0.4, 0.8, 0.28, 0, TUR.baklava), petek: yuzey('#141517', 0.6, 0.2, 0.2, 0, TUR.petek),
  lastik: yuzey('#1a1a1b', 0.90, 0, 0.44, 0, TUR.lastik), jant: yuzey('#8b8e90', 0.52, 0, 0.48), turuncu: yuzey('#d2540f', 0.32, 0, 0.24), beyaz: yuzey('#e8e5dc', 0.42, 0, 0.22), kirmizi: yuzey('#b8221a', 0.42, 0, 0.18), mavi: yuzey('#1d4f94', 0.4, 0, 0.1),
  koltuk: yuzey('#26282c', 0.94, 0, 0.03, 0, TUR.kumas), koltukYan: yuzey('#17181a', 0.62, 0, 0.03, 0, TUR.plastik), ic: yuzey('#3f4247', 0.74, 0, 0.03, 0, TUR.plastik), icAcik: yuzey('#8b8d8c', 0.82, 0, 0.02, 0, TUR.plastik), icKoyu: yuzey('#1d1e21', 0.66, 0, 0.03, 0, TUR.plastik), paspas: yuzey('#18191b', 0.92, 0, 0.30, 0, TUR.lastik),
  hortum: yuzey('#131415', 0.55, 0, 0.20, 0, TUR.lastik), kemer: yuzey('#c23a12', 0.8, 0, 0, 0, TUR.kumas),
  lamba: yuzey('#f4f2ea', 0.1, 0, 0.12, 0.10), stop: yuzey('#d0231a', 0.2, 0, 0.12, 0.16), tepe: yuzey('#ff8410', 0.2, 0, 0.06, 0.62), sinyal: yuzey('#ff9420', 0.2, 0, 0.12, 0.14), ekran: yuzey('#ffffff', 0.12, 0, 0, 0.55), gosterge: yuzey('#ffffff', 0.18, 0, 0, 0.22), ayna: yuzey('#c4ccd4', 0.04, 1, 0.03),
};
const ay = () => !Orgu.sade; // ince ayrıntı çizilsin mi

// ---- küçük bağlantı elemanları ----
export function civata(o, x, y, z, r = 0.014, t = null, yuz = Y.celik) { if (ay()) o.yer(t ?? [x, y, z], () => { o.boylama(yuz, r * 1.7, 0.004, 10, 0, 0, 0.002, { pah: 0 }); o.boylama(yuz, r, r * 0.9, 6, 0, 0, r * 0.45 + 0.003, { pah: 0 }); }); }
export function civataSira(o, a, b, n, r = 0.013, don = [0, 0, 0], yuz = Y.celik) { for (let i = 0; i < n; i++) { const k = n > 1 ? i / (n - 1) : 0.5; civata(o, 0, 0, 0, r, [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k, ...don], yuz); } }
export function civataHalka(o, R, n, r, t, yuz = Y.celik) { if (ay()) o.yer(t, () => { for (let i = 0; i < n; i++) { const a = i / n * PI * 2; civata(o, Math.cos(a) * R, Math.sin(a) * R, 0, r, null, yuz); } }); }
// pim ucu: kapak, tespit cıvatası, gresörlük (yan yüzde; t'nin +Z'si dışarı)
export function pimBasi(o, r, t) { o.yer(t, () => { o.boylama(Y.celik, r, 0.03, 18, 0, 0, 0.012); if (ay()) { o.kutu(Y.koyu, r * 0.7, r * 2.1, 0.014, [r * 0.75, 0, 0.03]); civata(o, r * 0.75, r * 0.72, 0.036, 0.011); civata(o, r * 0.75, -r * 0.72, 0.036, 0.011); o.boylama(Y.krom, 0.008, 0.02, 6, -r * 0.2, 0, 0.034, { pah: 0 }); } }); }

// ---- kapak: çevresinde boşluk, menteşe, kilitli kol; isteğe göre panjur ----
export function kapak(o, en, boy, t, { yuz = Y.sari, r = 0.035, kal = 0.014, mentese = -1, kol = true, panjur = null, etiket = null } = {}) {
  o.yer(t, () => {
    const c = (w, h, q) => yuvar([[-w / 2, -h / 2], [w / 2, -h / 2], [w / 2, h / 2], [-w / 2, h / 2]], q, 3);
    o.profilZ(Y.siyah, c(en + 0.018, boy + 0.018, r + 0.008).map(([a, b]) => [-a, b]), 0.004, [0, 0, 0.002], { pah: 0 });
    o.profilZ(yuz, c(en, boy, r).map(([a, b]) => [-a, b]), kal, [0, 0, kal / 2 + 0.003], { pah: 0.005 });
    const z = kal + 0.003;
    if (mentese && ay()) for (const k of [-1, 1]) { o.dikey(yuz, 0.011, 0.075, 8, mentese * (en / 2 + 0.002), k * boy * 0.33, z, { pah: 0 }); o.kutu(yuz, 0.045, 0.06, 0.006, [mentese * (en / 2 - 0.03), k * boy * 0.33, z + 0.002], { pah: 0 }); }
    if (kol) { const x = -(mentese || -1) * (en / 2 - 0.07); o.kutu(Y.siyah, 0.062, 0.1, 0.008, [x, 0, z + 0.003], { pah: 0.002 }); if (ay()) { o.kutu(Y.koyu, 0.03, 0.078, 0.012, [x, 0.004, z + 0.012], { pah: 0.004 }); o.boylama(Y.krom, 0.009, 0.006, 8, x, -0.036, z + 0.009, { pah: 0 }); } }
    if (panjur) { const [px, py, pw, ph, n] = panjur; panjurKoy(o, pw, ph, n, [px, py, z], yuz); }
    if (etiket) o.etiket(yuz, etiket[0], etiket[1], [etiket[2], etiket[3], z + 0.003]);
  });
}
// sacdan preslenmiş hava yarıkları
export function panjurKoy(o, en, boy, n, t, yuz = Y.sari) {
  o.yer(t, () => { const a = boy / n; for (let i = 0; i < n; i++) o.yer([0, -boy / 2 + a * (i + 0.5), 0], () => {
    o.kutu(Y.siyah, en - 0.01, a * 0.34, 0.003, [0, -a * 0.16, 0.001], { pah: 0 });
    o.alti(yuz, [[-en / 2, -a * 0.02, 0], [en / 2, -a * 0.02, 0], [-en / 2, a * 0.36, 0], [en / 2, a * 0.36, 0], [-en / 2 + 0.004, -a * 0.20, 0.019], [en / 2 - 0.004, -a * 0.20, 0.019], [-en / 2 + 0.01, -a * 0.02, 0.019], [en / 2 - 0.01, -a * 0.02, 0.019]], 0);
  }); });
}
// çerçeveli hava ızgarası: arkada petek, önde eğik kanatlar
export function izgara(o, en, boy, adet, t, yuz = Y.siyah, kanat = Y.koyu) {
  o.yer(t, () => {
    o.etiket(Y.petek, 'petek', en - 0.02, [0, 0, 0.002], { boy: boy - 0.02 });
    const k = 0.022; for (const s of [1, -1]) { o.kutu(yuz, en + k, k, 0.036, [0, s * boy / 2, 0.012], { pah: 0.005 }); o.kutu(yuz, k, boy, 0.036, [s * en / 2, 0, 0.012], { pah: 0.005 }); }
    const a = boy / adet; for (let i = 0; i < adet; i++) o.kutu(kanat, en - 0.02, a * 0.5, 0.006, [0, -boy / 2 + a * (i + 0.5), 0.014, 0.62], { pah: 0 });
  });
}
// ---- lambalar ----
export function lambaKoy(o, t, w = 0.17, h = 0.11, { ayak = 0, kafes = false } = {}) { // dikdörtgen çalışma lambası
  o.yer(t, () => {
    o.kutu(Y.siyah, w, h, 0.07, null, { pah: 0.014, bic: (x, y, z) => (z < 0 ? [-x * w * 0.12, -y * h * 0.14, 0] : null) }); o.kutu(Y.siyah, w * 1.05, h * 1.08, 0.016, [0, 0, 0.032], { pah: 0.005 });
    o.etiket(Y.lamba, 'far_dik', w * 0.88, [0, 0, 0.0412], { boy: h * 0.84 });
    if (ay()) for (let i = 0; i < 4; i++) o.kutu(Y.siyah, w * 0.7, 0.006, 0.02, [0, (i - 1.5) * h * 0.2, -0.042], { pah: 0 }); // soğutma dilimleri
    if (ayak) { o.kutu(Y.koyu, w * 0.5, 0.008, 0.05, [0, -h / 2 - 0.006, 0]); o.dikey(Y.koyu, 0.014, ayak, 8, 0, -h / 2 - ayak / 2, 0, { pah: 0 }); }
    if (kafes && ay()) for (let i = 0; i < 4; i++) o.boru(Y.koyu, [[(i - 1.5) * w * 0.3, -h * 0.62, 0.02], [(i - 1.5) * w * 0.3, -h * 0.5, 0.07], [(i - 1.5) * w * 0.3, h * 0.5, 0.07], [(i - 1.5) * w * 0.3, h * 0.62, 0.02]], 0.005, 5, 9, true);
  });
}
// levhadan daire (yuvarlak far camı)
export function disk(o, yuz, ad, r, t, n = 22) {
  o.yer(t, () => { const N = [0, 0, 1], m = Orgu.sade ? 12 : n; for (let i = 0; i < m; i++) { const a = i / m * PI * 2, b = (i + 1) / m * PI * 2; o.etiketUc(yuz, ad, [[0, 0], [Math.cos(a), Math.sin(a)], [Math.cos(b), Math.sin(b)]], r, N); } });
}
export function farYuvarlak(o, r, t) { o.yer(t, () => { o.torna(Y.krom, [[-0.02, r * 1.0], [0.012, r * 1.14], [0.022, r * 1.08], [0.014, r * 0.96]], 24, [0, 0, 0, 0, -PI / 2, 0]); disk(o, Y.lamba, 'far_yuv', r, [0, 0, 0.012]); }); }
export function camLamba(o, ad, w, h, t, yuz = Y.siyah) { o.yer(t, () => { o.kutu(yuz, w + 0.018, h + 0.018, 0.03, null, { pah: 0.006 }); o.etiket({ l_kirmizi: Y.stop, l_turuncu: Y.sinyal, l_sari: Y.sinyal, l_beyaz: Y.lamba }[ad], ad, w, [0, 0, 0.0165], { boy: h }); }); }
export function tepeLambasi(o, x, y, z) {
  o.dikey(Y.siyah, 0.092, 0.03, 18, x, y - 0.012, z); o.dikey(Y.siyah, 0.07, 0.04, 16, x, y + 0.016, z);
  o.torna(Y.tepe, [[0.03, 0.074], [0.13, 0.066], [0.155, 0.05], [0.162, 0]], 18, [x, y, z, 0, 0, PI / 2], { yum: 0.3 }); if (ay()) for (let i = 0; i < 5; i++) o.torna(Y.tepe, [[0.04 + i * 0.019, 0.0765 - i * 0.0016], [0.047 + i * 0.019, 0.079 - i * 0.0016], [0.054 + i * 0.019, 0.0755 - i * 0.0016]], 18, [x, y, z, 0, 0, PI / 2]);
}
export function uyariSeridi(o, en, boy, t, ad = 'kb_serit') { const tam = boy * 14.1, n = Math.max(1, Math.ceil(en / tam)); o.yer(t, () => { for (let i = 0; i < n; i++) { const w = Math.min(tam, en); o.etiket(Y.beyaz, ad, en / n, [-en / 2 + en / n * (i + 0.5), 0, 0.002], { boy, kes: [0, Math.min(1, en / n / tam)] }); } }); }
// ---- çıkış donanımı ----
export function basamak(o, x, y, z, en = 0.34, yon = 0, der = 0.2) { o.yer([x, y, z, 0, yon, 0], () => { o.kutu(Y.koyu, en, 0.035, der, null, { pah: 0.006 }); o.kutu(Y.aluBaklava, en - 0.02, 0.006, der - 0.02, [0, 0.0195, 0], { pah: 0 }); }); }
export function tutamak(o, noktalar, yuz = Y.koyu, r = 0.016) { // yuvarlak köşeli boru, uçlarında pul
  const P = [noktalar[0]]; const L = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k), u = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
  for (let i = 1; i < noktalar.length - 1; i++) { const a = noktalar[i - 1], p = noktalar[i], b = noktalar[i + 1], q = Math.min(0.07, u(a, p) * 0.45, u(b, p) * 0.45); const A = L(p, a, q / u(a, p)), B = L(p, b, q / u(b, p)); if (Orgu.sade) P.push(p); else for (let k = 0; k <= 4; k++) { const t = k / 4; P.push(A.map((v, j) => v * (1 - t) ** 2 + 2 * p[j] * t * (1 - t) + B[j] * t * t)); } }
  P.push(noktalar.at(-1)); o.boru(yuz, P, r, 8, (P.length - 1) * 1, true);
}
export function platform(o, en, boy, t, yuz = Y.baklava) { o.yer(t, () => { o.kutu(yuz, en, 0.012, boy, null, { pah: 0 }); }); }
// ---- hortumlar: yan yana, kelepçeli ----
export function hortumlar(o, noktalar, r, adet, ara, eksen = [1, 0, 0], { parca = null, kelepce = [], yuz = Y.hortum } = {}) {
  for (let i = 0; i < adet; i++) { const k = (i - (adet - 1) / 2) * ara; o.boru(yuz, noktalar.map((p) => p.map((v, j) => v + eksen[j] * k)), r, 7, parca ?? noktalar.length * 5); for (const u of ay() ? [0, noktalar.length - 1] : []) { const a = noktalar[u], b = noktalar[u ? u - 1 : 1], d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l = Math.hypot(...d) || 1, A = a.map((v, j) => v + eksen[j] * k); o.cubuk(Y.celik, A, A.map((v, j) => v + d[j] / l * r * 3.2), r * 1.28, r * 1.28, 8, true); } }
  if (ay()) for (const [t, w] of kelepce) o.yer(t, () => { o.kutu(Y.koyu, w ?? adet * ara + 0.03, r * 2.6, 0.035, null, { pah: 0.006 }); civata(o, 0, 0, 0, 0.009, [0, r * 1.3, 0, -PI / 2, 0, 0]); });
}
// ---- kabin içi ----
// koltuk: körüklü süspansiyon, yan destekli minder ve sırtlık, kemer; konsol: kollu yan konsollar (kollar: [sol, sağ] kumanda kolu)
export function koltukKoy(o, x, y, z, { konsol = true, kolluk = true } = {}) {
  o.yer([x, y, z], () => {
    o.kutu(Y.icKoyu, 0.44, 0.03, 0.46, [0, -0.285, 0]); for (let i = 0; i < (ay() ? 4 : 1); i++) o.kutu(Y.icKoyu, ay() ? 0.36 - (i % 2) * 0.03 : 0.36, ay() ? 0.034 : 0.15, ay() ? 0.38 - (i % 2) * 0.03 : 0.38, [0, ay() ? -0.255 + i * 0.035 : -0.2, 0], { pah: 0.01 }); o.kutu(Y.koltukYan, 0.46, 0.06, 0.48, [0, -0.09, 0], { pah: 0.02 });
    o.profil(Y.koltuk, yuvar([[-0.25, -0.05], [0.26, -0.05], [0.31, 0.0], [0.27, 0.075, 0.07], [0.0, 0.045, 0.2], [-0.25, 0.055]], 0.04, 4), 0.34, [0, 0, 0], { pah: 0.02, yum: 0.4 });
    for (const s of [1, -1]) o.profil(Y.koltukYan, yuvar([[-0.25, -0.05], [0.26, -0.05], [0.30, 0.0], [0.26, 0.085, 0.07], [0.0, 0.075, 0.2], [-0.25, 0.075]], 0.04, 4), 0.095, [s * 0.21, 0, 0], { pah: 0.03, yum: 0.4 });
    o.yer([0, 0.04, -0.23, -0.14, 0, 0], () => {
      o.profil(Y.koltuk, yuvar([[-0.06, 0], [0.05, 0.02], [0.075, 0.16, 0.1], [0.04, 0.42, 0.2], [0.05, 0.62, 0.05], [-0.04, 0.63, 0.04]], 0.04, 4), 0.32, null, { pah: 0.02, yum: 0.4 }); for (const s of [1, -1]) o.profil(Y.koltukYan, yuvar([[-0.06, 0], [0.07, 0.03], [0.115, 0.17, 0.1], [0.085, 0.42, 0.2], [0.06, 0.61, 0.06], [-0.05, 0.62, 0.04]], 0.04, 4), 0.09, [s * 0.2, 0, 0], { pah: 0.03, yum: 0.4 });
      o.kutu(Y.icKoyu, 0.44, 0.56, 0.03, [0, 0.31, -0.07], { pah: 0.012 }); for (const s of [1, -1]) o.dikey(Y.krom, 0.008, 0.1, 6, s * 0.07, 0.67, -0.01, { pah: 0 }); o.kutu(Y.koltuk, 0.27, 0.17, 0.09, [0, 0.78, 0.005], { pah: 0.032 });
    });
    if (ay()) { o.kutu(Y.icKoyu, 0.03, 0.09, 0.03, [-0.27, 0.03, -0.14, -0.3]); o.kutu(Y.kirmizi, 0.026, 0.03, 0.02, [-0.27, 0.08, -0.125, -0.3]); o.boru(Y.kemer, [[0.27, 0.0, -0.18], [0.24, 0.1, -0.1], [0.1, 0.095, 0.06], [-0.1, 0.095, 0.06], [-0.24, 0.1, -0.08], [-0.27, 0.06, -0.13]], 0.012, 4, 14); }
    if (konsol) for (const s of [1, -1]) {
      o.kutu(Y.ic, 0.17, 0.19, 0.5, [s * 0.38, 0.08, 0.1], { pah: 0.025 }); o.kutu(Y.icKoyu, 0.15, 0.02, 0.46, [s * 0.38, 0.182, 0.1], { pah: 0.008 }); if (kolluk) { o.kutu(Y.koltukYan, 0.1, 0.05, 0.27, [s * 0.37, 0.27, -0.1], { pah: 0.02 }); o.kutu(Y.icKoyu, 0.04, 0.09, 0.06, [s * 0.37, 0.215, -0.17]); }
      kumandaKolu(o, [s * 0.38, 0.19, 0.27], s); if (ay()) o.etiket(Y.icKoyu, 'dugmeler', 0.12, [s * 0.38, 0.195, 0.115, -PI / 2, 0, 0]);
    }
  });
}
export function kumandaKolu(o, t, s = 1, boy = 0.2) { // körüklü, düğmeli kol (kavrama yeri t + 0,2 m yukarıda)
  o.yer(t, () => {
    o.torna(Y.siyah, ay() ? [[0, 0.05], [0.012, 0.048], [0.02, 0.041], [0.03, 0.043], [0.038, 0.034], [0.048, 0.036], [0.056, 0.026], [0.066, 0.027], [0.074, 0.016]] : [[0, 0.05], [0.074, 0.016]], 14, [0, 0, 0, 0, 0, PI / 2], { yum: 0.3 }); o.dikey(Y.krom, 0.008, boy * 0.35, 8, 0, 0.09, 0, { pah: 0 });
    o.yer([0, 0.115, 0, 0.12, 0, 0], () => { o.torna(Y.siyah, [[0, 0], [0, 0.017], [0.02, 0.021], [0.06, 0.019], [0.09, 0.023], [0.115, 0.027], [0.128, 0.02], [0.13, 0]], 12, [0, 0, 0, 0, 0, PI / 2], { yum: 0.3 }); if (ay()) { for (const k of [-1, 1]) o.dikey(k > 0 ? Y.kirmizi : Y.sariTemiz, 0.006, 0.008, 8, k * 0.011, 0.131, 0.002, { pah: 0 }); o.kutu(Y.icKoyu, 0.012, 0.03, 0.012, [0, 0.092, 0.026]); } });
  });
}
export function direksiyon(o, t, r = 0.2, { topuz = true } = {}) { // t: simidin merkezi, simit düzlemi X-Y, +Z sürücüye
  o.yer(t, () => {
    o.geo(Y.siyah, new THREE.TorusGeometry(r, 0.0155, Orgu.sade ? 6 : 10, Orgu.sade ? 18 : 40)); for (const a of [0.12, PI - 0.12, -PI / 2]) o.cubuk(Y.icKoyu, [Math.cos(a) * 0.04, Math.sin(a) * 0.04, -0.012], [Math.cos(a) * r, Math.sin(a) * r, 0], 0.014, 0.011, 8);
    o.boylama(Y.icKoyu, 0.058, 0.04, 20, 0, 0, -0.008, { pah: 0.012 }); if (ay()) o.boylama(Y.siyah, 0.036, 0.01, 18, 0, 0, 0.015); if (topuz) { o.boylama(Y.icKoyu, 0.012, 0.04, 8, r * 0.72, r * 0.7, 0.025, { pah: 0 }); o.geo(Y.siyah, new THREE.SphereGeometry(0.024, 10, 8), [r * 0.72, r * 0.7, 0.055]); }
  });
}
export function pedal(o, x, y, z, w = 0.09, h = 0.15, kol = 0.25) { o.yer([x, y, z, -0.75, 0, 0], () => { o.kutu(Y.koyu, w, h, 0.014, null, { pah: 0.004 }); if (ay()) for (let i = 0; i < 5; i++) o.kutu(Y.paspas, w * 0.86, 0.012, 0.008, [0, (i - 2) * h * 0.18, 0.01], { pah: 0 }); }); if (kol) { o.cubuk(Y.koyu, [x, y, z + 0.01], [x, y - 0.02, z + 0.12], 0.011, 0.011, 6); } }
export function pano(o, ad, en, t, { cerceve = 0.02, yuz = Y.icKoyu, isik = Y.gosterge, boy = null } = {}) { // çerçeveli gösterge ya da ekran
  o.yer(t, () => { const b = boy ?? en / ({ ekran: 1.442, panel_makine: 2.75, panel_kamyon: 2.717, radyo: 3.125, dugmeler: 2 }[ad]); o.kutu(yuz, en + cerceve * 2, b + cerceve * 2, 0.03, [0, 0, -0.012], { pah: 0.008 }); o.etiket(isik, ad, en, [0, 0, 0.005], { boy: b }); });
}
export function yanginTupu(o, t) { o.yer(t, () => { o.dikey(Y.kirmizi, 0.055, 0.3, 16, 0, 0, 0, { pah: 0.025 }); o.dikey(Y.siyah, 0.018, 0.05, 8, 0, 0.17, 0); o.kutu(Y.siyah, 0.02, 0.02, 0.1, [0, 0.19, 0.02]); o.kutu(Y.koyu, 0.13, 0.02, 0.05, [0, 0.03, -0.045]); }); }
export function ayna(o, t, w = 0.2, h = 0.32) { o.yer(t, () => { o.kutu(Y.siyah, w, h, 0.055, null, { pah: 0.022, bic: (x, y, z) => (z > 0 ? [-x * w * 0.1, -y * h * 0.07, 0] : null) }); o.kutu(Y.ayna, w * 0.88, h * 0.9, 0.004, [0, 0, -0.0285], { pah: 0 }); }); } // aynası −Z'ye bakar
export function silecek(o, a, b, w = 0.5) { // a: dönme yeri, b: süpürgenin ortası
  o.cubuk(Y.siyah, a, b, 0.009, 0.006, 6); const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l = Math.hypot(...d) || 1; o.cubuk(Y.siyah, b.map((v, i) => v - d[i] / l * w / 2), b.map((v, i) => v + d[i] / l * w / 2), 0.0065, 0.0065, 5); o.geo(Y.siyah, new THREE.SphereGeometry(0.017, 8, 6), a);
}

// ---- lastikler (dönme ekseni X, merkezde) ----
// tur 'v': iş makinesi (derin V tırnak, omuzdan aşar), 'blok': kamyon. x0..x1 genişlik
export function lastik(o, x0, x1, R, ri, { tur = 'blok', n = 24, d = 0.03, yuz = Y.lastik, dilim = 30 } = {}) {
  const w = x1 - x0, xm = (x0 + x1) / 2, q = w / 2, L = [[-1, 0], [-1.0, 0.10], [-1.05, 0.26], [-1.055, 0.45], [-1.0, 0.72], [-0.94, 0.88], [-0.82, 0.975], [-0.55, 1.0], [0, 1.008]], P = [...L, ...L.slice(0, -1).reverse().map(([a, b]) => [-a, b])], RR = R - (tur === 'v' ? d : 0);
  o.torna(yuz, P.map(([a, b]) => [xm + a * q, ri + (RR - ri) * b]), dilim, null, { yum: 0.35 });
  if (ay()) for (const s of [1, -1]) for (const k of [0.30, 0.62]) o.torna(yuz, [[xm + s * q * 1.045, ri + (RR - ri) * (k - 0.02)], [xm + s * (q * 1.055 + 0.006), ri + (RR - ri) * k], [xm + s * q * 1.045, ri + (RR - ri) * (k + 0.02)]], dilim, null, { yum: 0.2 });
  if (tur === 'blok' && Orgu.sade) n = Math.round(n * 0.6);
  if (tur === 'v') for (let i = 0; i < n; i++) for (const s of [1, -1]) { // tırnak: ortadan omuza doğru kıvrılan üç parça
    const a0 = (i + (s > 0 ? 0.5 : 0)) / n * PI * 2, K = [[0.02, R, 0], [0.45, R, 0.085 / R * 1.1], [0.86, R - d * 0.2, 0.17 / R * 1.1], [1.02, R - d * 1.7, 0.19 / R * 1.1]], kal = [0.034, 0.036, 0.046, 0.052].map((v) => v * R / 0.8), nok = (k, e, ic) => { const [x, r, a] = K[k], b = a0 + a + e * kal[k] / R, rr = ic ? r - d * 1.5 : r; return [xm + s * (x * q - (ic && k === 3 ? 0.03 : 0)), Math.cos(b) * rr, Math.sin(b) * rr]; };
    for (let k = 0; k < (Orgu.sade ? 2 : 3); k++) { const k2 = Orgu.sade && k === 1 ? 3 : k + 1, k1 = Orgu.sade && k === 1 ? 1 : k; o.alti(yuz, [nok(k1, -1, 1), nok(k2, -1, 1), nok(k1, -0.82, 0), nok(k2, -0.82, 0), nok(k1, 1, 1), nok(k2, 1, 1), nok(k1, 0.82, 0), nok(k2, 0.82, 0)], 0); }
  } else for (let i = 0; i < n; i++) for (const [a, b, f] of ay() ? [[-0.93, -0.58, 0], [-0.50, -0.05, 0.5], [0.05, 0.50, 0], [0.58, 0.93, 0.5]] : [[-0.9, -0.1, 0], [0.1, 0.9, 0.5]]) { const g = (i + f) / n * PI * 2, om = Math.abs(a + b) > 1.2 ? 0.010 : 0; o.kutu(yuz, (b - a) * q, d, R * PI * 2 / n * 0.70, [xm + (a + b) / 2 * q, Math.cos(g) * (R - d * 0.32 - om), Math.sin(g) * (R - d * 0.32 - om), g], { pah: 0 }); }
}
// iş makinesi jantı: derin tabak, segman halkası, bijonlar, göbek (planet dişli kutusu); s: dış yan (+1 / −1)
export function jantBuyuk(o, w, ri, s, { yuz = Y.sari, bijon = 16, gobek = 0.36 } = {}) {
  const D = (L) => (s > 0 ? L : L.map(([a, b, c]) => [-a, b, c]).reverse()), e = w / 2;
  o.torna(yuz, D([[e * 0.98, ri * 1.02], [e * 1.02, ri * 0.99], [e * 0.98, ri * 0.95], [e * 0.72, ri * 0.93], [e * 0.66, ri * 0.90], [e * 0.36, ri * 0.86], [e * 0.24, ri * 0.74], [e * 0.24, ri * gobek * 1.35]]), 32);
  o.torna(Y.koyu, D([[e * 0.24, ri * gobek * 1.36], [e * 0.50, ri * gobek * 1.24], [e * 0.72, ri * gobek * 1.05], [e * 0.80, ri * gobek * 0.86], [e * 0.80, ri * gobek * 0.4], [e * 0.86, ri * gobek * 0.36], [e * 0.86, 0]]), 24);
  o.torna(Y.koyu, D([[-e * 0.98, 0], [-e * 0.98, ri * 1.0]].reverse()), 20); const don = [0, s * PI / 2, 0];
  civataHalka(o, ri * 0.62, bijon, 0.017, [s * e * 0.245, 0, 0, ...don]); civataHalka(o, ri * gobek * 0.62, 8, 0.011, [s * e * 0.80, 0, 0, ...don]);
}

// ---- toprak ----
// Kovadaki ve bıçak önündeki toprak: pürüzlü yığın + üstünde kesekler (tek ağ)
export function toprakYigini(renk, rx, ry, rz, tohum, { kesek = 90, kama = 0 } = {}) { // kama: öne (+Z) doğru alçalan yığın (bıçak önü)
  const sade = !!AYAR.mobil, o = new Orgu(), T = yuzey(renk, 0.96, 0, 0, 0, TUR.figur), T2 = yuzey('#' + new THREE.Color(renk).multiplyScalar(0.72).getHexString(), 0.96, 0, 0, 0, TUR.figur), T3 = yuzey('#' + new THREE.Color(renk).lerp(new THREE.Color('#b9a78c'), 0.45).getHexString(), 0.9, 0, 0, 0, TUR.figur);
  let t = tohum * 7919 + 13; const rnd = () => { t = (Math.imul(t, 1664525) + 1013904223) >>> 0; return t / 4294967296; };
  const g = new THREE.SphereGeometry(1, sade ? 22 : 44, sade ? 14 : 28), p = g.attributes.position, v = new THREE.Vector3(), N = [[2.1, 0.20], [4.7, 0.10], [10.5, 0.055], [23, 0.028]].map(([f, a]) => [f, a, rnd() * 9, rnd() * 9, rnd() * 9]);
  const k = (x, y, z) => N.reduce((s, [f, a, q, w, e]) => s + a * Math.sin(x * f + q + Math.sin(z * f * 0.7 + w)) * Math.sin(y * f * 1.1 + w) * Math.cos(z * f + e + Math.sin(x * f * 0.6 + q)), 1);
  const yer = (x, y, z, q) => { const f = Math.max(0, 0.5 + 0.5 * z), e = Math.abs(x) ** 2.4; return [x * q * rx, y * q * ry * (kama ? (1 - kama * f ** 0.8) * (1 - 0.35 * e) : 1), z * q * rz]; };
  for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).normalize(); p.setXYZ(i, ...yer(v.x, v.y, v.z, k(v.x, v.y, v.z))); }
  g.computeVertexNormals(); o.geo(T, g);
  const top = new THREE.IcosahedronGeometry(1, 0);
  for (let i = 0; i < (sade ? kesek * 0.35 : kesek); i++) { const a = rnd() * PI * 2, e = Math.asin(rnd() * 0.95), x = Math.cos(e) * Math.cos(a), y = Math.sin(e), z = Math.cos(e) * Math.sin(a), q = k(x, y, z) * 0.99, r = 0.014 + rnd() ** 3 * 0.055; o.geo([T, T2, T3][Math.floor(rnd() * 2.6)], top, [...yer(x, y, z, q), rnd() * 6, rnd() * 6, 0], [r * (0.8 + rnd() * 0.6), r * (0.6 + rnd() * 0.4), r]); }
  const m = new THREE.Mesh(o.geometri(), makineBoya('toprak')); m.name = 'toprak'; m.castShadow = m.receiveShadow = true; return ortamAgi(m);
}
// Dökme yük (kasa, yükleyici kovası): örneklenmiş kesekler
export function kesekGeo() {
  const g = new THREE.IcosahedronGeometry(1, AYAR.mobil ? 0 : 1), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), k = 0.86 + 0.24 * Math.abs(Math.sin(x * 3.1 + 1) * Math.sin(y * 4.3 + 2) + Math.sin(z * 3.7)); p.setXYZ(i, x * k, y * k, z * k); }
  g.computeVertexNormals(); return g;
}
export { yuvar, serit, egri };
