// Kamyonet (tek kabin, ahşap korkuluklu açık kasa) ve panelvan (kapalı kasalı dağıtım aracı): markasız, özgün, gerçekçi gövdeler.
// Gövde kurucusu arac-ticari-govde.js; burada ölçüler, dış ayrıntılar ve iç mekân ayarları var.
// Sözleşme: kamyonetOlustur(sec, bilgi) / panelvanOlustur(sec, bilgi) → aracModeliOlustur arayüzü (araclar-modeller.js).
//   sec: { mobil, renk, plaka, ic (false: trafik/galeri sade sürümü), plakaMalzemesi }
// Kamyonet kasasının iç ölçüsü araclar-modeller.js KAMYONET_KASA ve tasima.js ile aynıdır (taban y 0,88).
import * as THREE from './lib/three.module.js';
import { egri } from './arac-ortak.js';
import { MALZ } from './arac-ic.js';
import { ticariKur, dy } from './arac-ticari-govde.js';
import { aynaUcgeni } from './arac-ic-kur.js';

const sabit = (v) => () => v;
// ayak boşluğuna taşan jant havuzunun tabanla kesiştiği z ve iç yanı (arac-kokpit.js cfg.havuz)
export const havuzYeri = (km, R, yT) => ({ z: km.zw - Math.sqrt((km.r + 0.018) ** 2 - (yT + 0.014 - R) ** 2), x: km.xi - 0.010 });
// Kapının arkasındaki iç yan kaplama (B direğinden arka duvara): sat = [[y, içe], ...] yukarıdan aşağı
export function yanKaplama(g, { z0, z1, yanlar = [1, -1], n = 6, sat, renk, malz }) {
  const { ic, duvarX } = g; for (const s of yanlar) for (let q = 0; q < n; q++) { const za = z0 + (z1 - z0) * q / n, zb = z0 + (z1 - z0) * (q + 1) / n; for (let r = 0; r < sat.length - 1; r++) { const nk = (z, [y, i]) => { const yy = Math.min(y, g.PR.yb(z) - 0.004); return [s * (duvarX(z, yy) - i), yy, z]; }; ic.ayar(renk(r), malz(r)); const a = nk(za, sat[r]), b = nk(zb, sat[r]), c = nk(zb, sat[r + 1]), d = nk(za, sat[r + 1]); dy(ic, a, b, c, d, [-s, Math.abs(a[1] - d[1]) < 0.012 ? 0.6 : 0, 0]); } }
}
// kaput: yan ve ön birleşim çizgileri
export function kaputCizgisi(g, { ic: iceri, z0, z1, yOn, xOn }) { const { ayr, M, L, ustYuzey, kesit, onYuz, yuzSerit, hat } = g; if (!L) return; ayr.ayar('#08090a', M.SIYAH); for (const s of [1, -1]) { const P = [], N = [], n = L === 2 ? 18 : 6; for (let q = 0; q <= n; q++) { const z = z0 + (z1 - z0) * q / n, r = ustYuzey(z, s * (kesit(z).xb - iceri)); P.push(r.p); N.push(r.n); } ayr.serit(P, N, 0.0045, 0.0012); } if (yOn) yuzSerit(ayr, onYuz, hat(-xOn, yOn, xOn, yOn), 0.0045, 0.0015); }
export function cerceve(g, yuz, x0, x1, y0, y1, gen, of, kal) { const { hat } = g, n = g.L === 2 ? 14 : 4; return [...hat(x0, y1, x1, y1, n), ...hat(x1, y1, x1, y0, 5), ...hat(x1, y0, x0, y0, n), ...hat(x0, y0, x0, y1, 5)].length && g.yuzSerit(g.ayr, yuz, [...hat(x0, y1, x1, y1, n), ...hat(x1, y1, x1, y0, 5), ...hat(x1, y0, x0, y0, n), ...hat(x0, y0, x0, y1, 5)], gen, of, kal); }
// jant kemeri kaplaması
export function kemerKapla(g, km, gen = 0.055, kal = 0.010) { const { ayr, M, L, az, R, PR, yolYan } = g, yol = [], n = [6, 12, 30][L]; for (let q = 0; q <= n; q++) { const a = -1.66 + 3.32 * q / n, rr = km.r + gen * 0.42, z = km.zw + Math.sin(a) * rr, y = R + Math.cos(a) * rr; if (y > PR.ybot(z) + 0.02) yol.push([z, y]); } ayr.ayar('#17181a', M.DOKULU); yolYan(ayr, yol, gen, 0.0035, az ? 0 : kal, [1, -1], 0.6); }

// Ahşap çıtalı sandık (taban ortası x, y, z) ve dolu çuval (merkez, yarı ölçüler a, b, c)
const AHSAP = ['#8a6540', '#7d5a38', '#94704a', '#836040'];
export function sandikCiz(g, cx, y0, cz, w, h, d) {
  const { ayr, M } = g, ah = (i) => ayr.ayar(AHSAP[((i * 7) % 4 + 4) % 4], [0.78, 0]), tahta = (x, y, z, a, b, c) => ayr.kutu(x - a / 2, x + a / 2, y - b / 2, y + b / 2, z - c / 2, z + c / 2);
  for (let q = 0; q < 4; q++) { const y = y0 + h * (0.125 + q * 0.25); for (const s of [1, -1]) { ah(q + (s > 0 ? 3 : 5)); tahta(cx, y, cz + s * d / 2, w, h * 0.21, 0.014); ah(q + 2 * s + 9); tahta(cx + s * w / 2, y, cz, 0.014, h * 0.21, d); } }
  for (let q = 0; q < 5; q++) { ah(q); tahta(cx - w / 2 + w / 5 * (q + 0.5), y0 + h + 0.014, cz, w / 5 - 0.008, 0.016, d + 0.02); } for (const a of [1, -1]) for (const b of [1, -1]) { ah(4); tahta(cx + a * (w / 2 - 0.022), y0 + h / 2, cz + b * (d / 2 - 0.022), 0.036, h, 0.036); }
  ayr.ayar('#0d0c0a', M.SIYAH); ayr.kutu(cx - w / 2 + 0.03, cx + w / 2 - 0.03, y0 + 0.02, y0 + h - 0.04, cz - d / 2 + 0.03, cz + d / 2 - 0.03);
}
export function cuvalCiz(g, x, y, z, a, b, c, don, rk) {
  const { ayr, az } = g, n = az ? 8 : 22, m = az ? 5 : 13, mt = new THREE.Matrix4().makeRotationY(don).setPosition(x, y, z), pw = (q, e) => Math.sign(q) * Math.pow(Math.abs(q), e); ayr.ayar(rk, [0.96, 0]);
  g.yuzeyOr(ayr, m, n, (r, i) => { const t = -1 + 2 * r / (m - 1), f = i / n * Math.PI * 2, s = Math.pow(Math.max(0, 1 - Math.pow(Math.abs(t), 3.2)), 1 / 2.4), k = 1 + 0.035 * Math.sin(f * 3 + t * 5) + 0.02 * Math.sin(f * 7 - t * 9); return [a * t * (1 + 0.02 * Math.sin(f * 2)), b * s * pw(Math.sin(f), 0.8) * k * (Math.sin(f) < 0 ? 0.92 : 1), c * (0.35 + 0.65 * s) * pw(Math.cos(f), 0.75) * k]; }, { kapali: true, uc: true, mat: mt });
}

// ================================================================================================
// KAMYONET
// ================================================================================================
const K_KEMER = { zw: 1.54, r: 0.452, xi: 0.60 };
const KAMYONET = {
  ad: 'kamyonet', goz: [0.40, 1.54, 0.64], yTaban: 0.58, onAks: 1.54, arkaAks: -1.46, r: 0.39, izOn: 0.80, izArka: 0.80,
  kemer: [K_KEMER], burun: { z: 2.36, rc: 0.12, m: 3.4, ym: 0.76, egim: [0.16, 0.88, 0.22, 0.52] }, arka: { z: 0.24, rc: 0.045, ym: 1.10, delik: [{ x0: -0.58, x1: 0.58, y0: 1.29, y1: 1.67, cam: 'cam_yan' }] },
  camOn: 1.48, camUst: 1.12, tac: 0.028, rt: (z) => (z > 1.12 ? 0.05 : 0.05 + Math.min(1, (1.12 - z) / 0.25) * 0.035), pencereUst: 1.715, isaret: [0.40, 0.32, 1.30], icSon: -9,
  yanTur: (z) => (z > 1.30 ? 'koyu' : z > 0.40 ? 'cam_yan' : 'boya'),
  PR: {
    w: egri([[0.20, 0.892], [0.60, 0.908], [1.10, 0.914], [1.54, 0.918], [1.95, 0.908], [2.20, 0.888], [2.36, 0.862]]),
    yc: egri([[0.20, 0.82], [1.50, 0.82], [2.00, 0.80], [2.36, 0.76]]), ybot: egri([[0.20, 0.47], [1.20, 0.47], [2.00, 0.47], [2.36, 0.52]]),
    ins: egri([[0.20, 0.040], [1.10, 0.044], [1.54, 0.062], [2.00, 0.080], [2.36, 0.095]]), yb: egri([[0.20, 1.165], [1.20, 1.165], [1.60, 1.150], [2.00, 1.105], [2.25, 1.055], [2.36, 1.020]]),
    al: egri([[0.20, 0.10], [1.25, 0.12], [1.50, 0.34], [1.90, 0.52], [2.36, 0.62]]), yt: egri([[0.20, 1.20], [1.48, 1.215], [1.85, 1.180], [2.15, 1.130], [2.36, 1.075]]), nl: sabit(5.5), lu: sabit(0.07), yk: sabit(0.30),
    ycl: egri([[0.18, 1.822], [0.40, 1.846], [0.70, 1.858], [0.95, 1.846], [1.12, 1.795], [1.21, 1.650], [1.30, 1.505], [1.39, 1.358], [1.48, 1.218]]), ag: egri([[0.20, 0.135], [1.10, 0.140], [1.48, 0.16]]),
  },
  teker: { en: 0.235, RJ: 0.205, delik: 9, bijon: 6, renk: '#b4b8bd', dis: true },

  dis(g) {
    const { L, az, ayr, boya, M, K, onYuz, yuzIzgara, yuzSerit, hat, kusak, yolYan, PR } = g;
    // ızgara: siyah yuva, kalın yatay çıtalar, ince çerçeve
    const gx = 0.525, ga = 0.785, gb = 0.975; ayr.ayar('#08090a', M.DOKULU); yuzIzgara(ayr, onYuz, () => [-gx, gx], ga, gb, [8, 10, 22][L], [2, 2, 5][L], g.az ? 0.012 : 0.003);
    for (const y of [0.822, 0.862, 0.902, 0.942]) { ayr.ayar('#2b2d31', M.PLASTIK); yuzSerit(ayr, onYuz, hat(-gx + 0.02, y, gx - 0.02, y), 0.016, 0.004, az ? 0 : 0.012); }
    if (L === 2) for (let q = -9; q <= 9; q++) { ayr.ayar('#1a1b1e', M.PLASTIK); yuzSerit(ayr, onYuz, hat(q * 0.052, ga + 0.01, q * 0.052, gb - 0.01, 3), 0.005, 0.0038, 0.006); }
    ayr.ayar('#c3c7cc', M.SATEN); cerceve(g, onYuz, -gx, gx, ga, gb, 0.014, 0.005, az ? 0 : 0.008);
    g.far({ x0: 0.555, zYan: 2.10, y0: 0.785, y1: 0.975, sinyal: 0.66, canak: [0.17, 0.43], rC: 0.060 });
    kaputCizgisi(g, { ic: 0.035, z0: 1.54, z1: 2.38, yOn: 1.003, xOn: 0.78 });
    // tampon: koyu plastik, içe basık hava ağzı, sis farları
    ayr.ayar('#24262a', M.PLASTIK); kusak(ayr, true, { cz: 1.98, F: 1.46, y0: 0.70, profil: [[0.742, 0.002], [0.738, 0.040], [0.722, 0.058], [0.640, 0.066], [0.560, 0.066], [0.470, 0.058], [0.440, 0.036], [0.432, -0.02]] });
    { const z = onYuz.z(0, 0.70) + 0.067; ayr.ayar('#070809', M.DOKULU); ayr.yKutu(0, 0.530, z - 0.012, 0.74, 0.085, 0.030, 0.012, az ? 1 : 2); for (const y of L === 2 ? [0.508, 0.530, 0.552] : []) { ayr.ayar('#1c1e21', M.PLASTIK); ayr.yKutu(0, y, z + 0.002, 0.72, 0.006, 0.008, 0.002, 1); }
      for (const s of [1, -1]) { const x = s * 0.535, zz = onYuz.z(0.535, 0.70) + 0.060; ayr.ayar('#0a0b0c', M.SIYAH); ayr.yKutu(x, 0.535, zz - 0.010, 0.120, 0.090, 0.030, 0.010, az ? 1 : 2); if (L) { ayr.ayar('#d9dde2', M.REFLEKTOR); ayr.geo(new THREE.CircleGeometry(0.034, az ? 10 : 26).translate(x, 0.535, zz + 0.0062)); ayr.ayar('#8a9097', M.KROM); ayr.geo(new THREE.TorusGeometry(0.035, 0.004, 5, az ? 10 : 26).translate(x, 0.535, zz + 0.0062)); } }
      g.plaka(0, 0.645, z + 0.014, false); }
    kemerKapla(g, K_KEMER, 0.070, 0.022);
    // kapı ve gövde çizgileri
    if (L) { ayr.ayar('#07080a', M.SIYAH); yolYan(ayr, [[1.36, PR.yb(1.36) - 0.004], [1.35, 0.98]], 0.0045, 0.0012); yolYan(ayr, [[0.335, PR.yb(0.335) - 0.004], [0.335, 0.52], [1.03, 0.52]], 0.0045, 0.0012); yolYan(ayr, [[0.335, PR.yb(0.335) + 0.01], [0.335, 1.735]], 0.0045, 0.0014); }
    ayr.ayar('#1b1c1f', M.DOKULU); yolYan(ayr, [[1.00, 0.70], [0.27, 0.70]], 0.060, 0.003, az ? 0 : 0.012); // kapı koruma çıtası
    g.kol(0.46, 1.075);
    for (const s of [1, -1]) { // yan basamak, çamurluk sinyali, paçalık
      ayr.ayar('#1d1f22', M.DOKULU); ayr.yKutu(s * 0.875, 0.455, 0.64, 0.14, 0.045, 0.80, 0.014, az ? 1 : 3); if (L === 2) { ayr.ayar('#2c2e32', M.LASTIK); for (let q = 0; q < 7; q++) ayr.yKutu(s * 0.905, 0.479, 0.36 + q * 0.093, 0.055, 0.006, 0.055, 0.002, 1); }
      const r = g.yanYuzey(2.05, 0.93, s); ayr.ayar('#f49a1e', M.LENS, s > 0 ? K.SOL : K.SAG); ayr.yKutu(r.p[0] + s * 0.002, 0.93, 2.05, 0.012, 0.026, 0.058, 0.004, 1);
      ayr.ayar('#101112', M.LASTIK); ayr.yKutu(s * 0.80, 0.36, 1.045, 0.24, 0.26, 0.010, 0.003, 1);
    }
    if (L) { const r = g.yanYuzey(1.62, 1.12, -1); ayr.ayar('#0f1011', M.SIYAH); ayr.boru([r.p[0] + 0.02, 1.13, 1.62], [r.p[0] + 0.05, 1.98, 1.36], 0.0035, 5, 0.0018); ayr.geo(new THREE.CylinderGeometry(0.012, 0.018, 0.03, 10).translate(r.p[0] + 0.02, 1.145, 1.615)); }
    g.ayna({ x: 1.075, y: 1.375, z: 1.215, w: 0.160, h: 0.215, kok: [0.872, 1.225, 1.330] });
    kasaCiz(g);
  },

  icCfg: () => ({
    zKapiArka: 0.36, havuz: havuzYeri(K_KEMER, 0.39, 0.58), zZeminArka: 0.205, direksiyonR: 0.195, direksiyonIleri: 0.50, direksiyonAsagi: 0.335, kolonEgim: 0.44, torpidoAsagi: 0.265, torpidoDerin: 0.17, maxKmh: 160, maxRpm: 6000, tekSira: true, tutamakYok: false,
    koltukGeri: 0.045, koltukEgim: -0.10, sirtBoy: 0.56, koltukYuksek: 0.10, kolcakYok: true, konsolYuk: 0.22, vitesZ: 0.36, icAyna: {},
    tema: { stil: 'ticari', gosterge: 'analog', orta: 'tablet', kadran: 'klasik', vites: 'manuel', elFreni: 'kol', duzTaban: false, kulakcik: false, vurgu: '#d0d3d6', ortam: null, dikis: '#6c665b', koltukYan: '#2f3033', koltukOrta: '#57544d', koltukOrtaMalz: [[0.9, 0], MALZ.KUMAS], desen: null, tavan: '#b3afa6', torpido: '#2a2b2d', torpidoOrta: '#33353a', torpidoAlt: '#3a3a3b', sert: '#26272a', hali: '#1a1b1c', kumas: '#4a4844', sus: ['#3d4046', [0.5, 0], MALZ.PLASTIK], konsolUst: ['#1b1c1e', [0.72, 0], MALZ.PLASTIK], kolcak: '#26272a' },
  }),
  icRenk: { tavan: '#b3afa6', direk: '#8f8c84' },
  icArka(g) {
    const { ic, M } = g; aynaUcgeni(ic, { camX: g.camX, yb: g.PR.yb, zA0: 1.40, zA1: 1.26, yuk: 0.11, az: g.az });
    yanKaplama(g, { z0: 0.385, z1: g.Zduvar + 0.012, sat: [[1.17, -0.012], [1.13, 0.020], [0.66, 0.024], [0.585, 0.004]], renk: (r) => (r === 1 ? '#3a3a3b' : '#26272a'), malz: () => M.PLASTIK });
    g.havuz(K_KEMER, { zB: 1.52 }); g.icDuvar(g.Zduvar + 0.013, (y) => (y > 1.24 ? ['#8f8c84', M.KUMAS] : ['#2b2c2f', M.HALI]), 0.575);
    if (!g.az) { ic.ayar('#1b1c1e', M.PLASTIK); ic.yKutu(0, 0.70, 0.262, 1.30, 0.22, 0.045, 0.012, 2); } // arka gözün kapağı
  },
};

// Açık kasa: yanları devrilir çelik kapaklar, ahşap taban ve korkuluk, ön siper, sandık ve çuvallar; şasi, dingil, makaslar, stoplar
function kasaCiz(g) {
  const { L, az, ayr, boya, M, K, stopNoktalari } = g, X = 0.94, Y0 = 0.82, Y1 = 1.32, Z0 = -2.42, Z1 = 0.135, sg = az ? 1 : 2, DEMIR = '#2b2e33', ah = (i) => ayr.ayar(AHSAP[(i * 7) % 4], [0.78, 0]), tahta = (x, y, z, w, h, d) => ayr.kutu(x - w / 2, x + w / 2, y - h / 2, y + h / 2, z - d / 2, z + d / 2);
  const nk = az ? 4 : 8, W = 2 * (X - 0.05); for (let i = 0; i < nk; i++) { ah(i); const w = W / nk; tahta(-X + 0.05 + w * (i + 0.5), 0.865, (Z0 + Z1) / 2, w - 0.006, 0.030, Z1 - Z0 - 0.09); } // taban tahtaları (üst yüz y 0,88)
  ayr.ayar('#1d1f22', M.DOKULU); ayr.kutu(-X + 0.05, X - 0.05, 0.835, 0.850, Z0 + 0.04, Z1 - 0.04);
  if (L === 2) for (const z of [-1.9, -1.1, -0.3]) for (let i = 0; i < nk; i++) for (const d of [-0.05, 0.05]) { ayr.ayar('#6b6e72', M.ALU_MAT); ayr.geo(new THREE.CylinderGeometry(0.008, 0.008, 0.003, 8).translate(-X + 0.05 + W / nk * (i + 0.5) + d, 0.881, z)); }
  for (const s of [1, -1]) {
    const x = s * (X - 0.022); boya.yKutu(x, (Y0 + Y1) / 2 + 0.01, (Z0 + Z1) / 2, 0.036, Y1 - Y0 - 0.04, Z1 - Z0 - 0.10, 0.008, sg);
    if (L) for (const y of [0.93, 1.07, 1.21]) boya.yKutu(x + s * 0.016, y, (Z0 + Z1) / 2, 0.024, 0.062, Z1 - Z0 - 0.20, 0.011, sg); // boydan preslenmiş kabartmalar
    boya.yKutu(x, Y1, (Z0 + Z1) / 2, 0.050, 0.036, Z1 - Z0 - 0.08, 0.010, sg);
    ayr.ayar(DEMIR, M.ALU_MAT); ayr.yKutu(s * (X - 0.03), Y0 - 0.005, (Z0 + Z1) / 2, 0.070, 0.070, Z1 - Z0, 0.008, sg); // alt kuşak
    for (const z of [Z0 + 0.02, (Z0 + Z1) / 2, Z1 - 0.02]) { ayr.ayar(DEMIR, M.ALU_MAT); ayr.yKutu(x, 1.20, z, 0.060, 0.78, 0.045, 0.006, sg); } // dikmeler korkuluğu da taşır
    for (const y of [1.42, 1.545]) { ah(Math.round(y * 100) + (s > 0 ? 1 : 2)); tahta(x - s * 0.006, y, (Z0 + Z1) / 2, 0.024, 0.092, Z1 - Z0 - 0.02); }
    if (L) for (const z of [-2.25, -1.32, -0.98, -0.06]) { ayr.ayar('#7d8187', M.ALU_MAT); ayr.yKutu(x + s * 0.030, 1.285, z, 0.012, 0.085, 0.030, 0.003, 1); ayr.yKutu(x + s * 0.036, 1.262, z + 0.018, 0.014, 0.016, 0.072, 0.004, 1); ayr.ayar('#1c1d20', M.SIYAH); ayr.yKutu(x + s * 0.020, 0.852, z, 0.030, 0.045, 0.10, 0.008, 1); }
    // arka çamurluklar (tekerin önünde ve arkasında yay) ve paçalık
    ayr.ayar('#17181a', M.DOKULU); { const n = az ? 4 : 9; for (const [a0, a1] of [[0.62, 1.62], [-1.62, -0.62]]) for (let q = 0; q < n; q++) { const f = (u) => { const a = a0 + (a1 - a0) * u / n; return [-1.46 + Math.sin(a) * 0.455, 0.39 + Math.cos(a) * 0.455]; }, [za, ya] = f(q), [zb, yb] = f(q + 1), xa = s * 0.67, xb = s * 0.945; for (const w of [1, -1]) dy(ayr, [xa, ya, za], [xb, ya, za], [xb, yb, zb], [xa, yb, zb], [0, w * ((ya + yb) / 2 - 0.39), w * ((za + zb) / 2 + 1.46)]); } }
    ayr.ayar('#101112', M.LASTIK); ayr.yKutu(s * 0.805, 0.34, -1.925, 0.25, 0.27, 0.010, 0.003, 1);
    // şasi kirişi, makas
    ayr.ayar('#1a1b1e', M.DOKULU); ayr.yKutu(s * 0.42, 0.68, -0.90, 0.070, 0.150, 2.96, 0.008, 1); for (const z of [-2.1, -1.0, -0.1]) ayr.yKutu(s * 0.42, 0.785, z, 0.060, 0.06, 0.12, 0.006, 1);
    if (L) for (let q = 0; q < 4; q++) { const b = 0.62 - q * 0.13, n = 6; ayr.ayar('#26282b', M.ALU_MAT); for (let u = 0; u < n; u++) { const f = (t) => { const v = -1 + 2 * t / n; return [s * 0.56, 0.43 - q * 0.012 + 0.085 * v * v * (b / 0.62) ** 2, -1.46 + v * b]; }, a = f(u), c = f(u + 1); dy(ayr, [a[0] - 0.03, a[1], a[2]], [a[0] + 0.03, a[1], a[2]], [c[0] + 0.03, c[1], c[2]], [c[0] - 0.03, c[1], c[2]], [0, -1, 0]); dy(ayr, [a[0] + s * 0.03, a[1], a[2]], [c[0] + s * 0.03, c[1], c[2]], [c[0] + s * 0.03, c[1] + 0.011, c[2]], [a[0] + s * 0.03, a[1] + 0.011, a[2]], [s, 0, 0]); } }
    // stoplar: şasi ucundaki kutuda; stop, sinyal, geri vites
    const zS = -2.445; ayr.ayar('#141518', M.PLASTIK); ayr.yKutu(s * 0.755, 0.688, zS + 0.030, 0.330, 0.135, 0.060, 0.010, sg);
    for (const [xa, w, rk, k] of [[0.660, 0.090, '#efeee8', K.GERI], [0.755, 0.094, '#c50d12', K.STOP], [0.852, 0.092, '#ef8a1a', s > 0 ? K.SOL : K.SAG]]) { ayr.ayar(rk, M.LENS, k); ayr.yKutu(s * xa, 0.688, zS - 0.002, w, 0.105, 0.018, 0.007, sg); if (L === 2) for (let q = -2; q <= 2; q++) { ayr.ayar(k === K.STOP ? '#8d0a0e' : k === K.GERI ? '#c9c8c2' : '#b86512', M.LENS, k); ayr.kutu(s * xa - w * 0.44, s * xa + w * 0.44, 0.688 + q * 0.018 - 0.0012, 0.688 + q * 0.018 + 0.0012, zS - 0.0128, zS - 0.0108); } }
    stopNoktalari.push({ x: s * 0.755, y: 0.688, z: zS - 0.03 });
  }
  // arka kapak ve ön duvar
  boya.yKutu(0, (Y0 + Y1) / 2 + 0.01, Z0 + 0.018, 2 * X - 0.12, Y1 - Y0 - 0.04, 0.034, 0.008, sg); boya.yKutu(0, Y1, Z0 + 0.018, 2 * X - 0.12, 0.034, 0.048, 0.010, sg); if (L) for (const y of [0.93, 1.07, 1.21]) boya.yKutu(0, y, Z0 + 0.002, 2 * X - 0.24, 0.062, 0.022, 0.010, sg);
  boya.yKutu(0, (Y0 + Y1) / 2 + 0.01, Z1 - 0.018, 2 * X - 0.12, Y1 - Y0 - 0.04, 0.034, 0.008, sg);
  if (L) for (const s of [1, -1]) { ayr.ayar('#7d8187', M.ALU_MAT); ayr.yKutu(s * 0.86, 1.265, Z0 - 0.010, 0.080, 0.030, 0.014, 0.004, 1); }
  // ön siper: boru çerçeve ve tel (kabin arka camını korur)
  const zs = Z1 - 0.02; ayr.ayar(DEMIR, M.ALU_MAT); for (const s of [1, -1]) ayr.boru([s * 0.86, Y1, zs], [s * 0.80, 1.905, zs], 0.022, az ? 6 : 12); ayr.boru([-0.80, 1.905, zs], [0.80, 1.905, zs], 0.022, az ? 6 : 12); ayr.boru([-0.84, 1.60, zs], [0.84, 1.60, zs], 0.013, az ? 5 : 8);
  if (L) for (let q = -6; q <= 6; q++) ayr.boru([q * 0.125, Y1, zs], [q * 0.121, 1.90, zs], 0.0065, az ? 4 : 6);
  // yük: çıtalı sandık ve iki çuval (ön tarafta sabit; taşınan ürün arkaya dizilir)
  if (L === 0) { ah(1); ayr.kutu(-0.76, -0.08, 0.88, 1.28, -0.56, 0.02); ayr.ayar('#c2ad80', [0.95, 0]); ayr.kutu(0.08, 0.76, 0.88, 1.16, -0.52, -0.02); }
  else {
    sandikCiz(g, -0.42, 0.88, -0.27, 0.66, 0.40, 0.56);
    cuvalCiz(g, 0.42, 1.005, -0.26, 0.335, 0.130, 0.225, 0.04, '#bfab7e'); cuvalCiz(g, 0.40, 1.235, -0.25, 0.310, 0.120, 0.205, -0.10, '#cbb88c');
  }
  // şasi: çapraz kirişler, dingil, diferansiyel, kardan, yakıt deposu, egzoz, stepne, arka tampon
  ayr.ayar('#1a1b1e', M.DOKULU); for (const z of [-2.30, -0.85, 0.05]) ayr.kutu(-0.42, 0.42, 0.64, 0.72, z - 0.03, z + 0.03);
  ayr.ayar('#202226', M.ALU_MAT); ayr.boru([-0.72, 0.39, -1.46], [0.72, 0.39, -1.46], 0.045, az ? 6 : 14); if (L) { ayr.geo(new THREE.SphereGeometry(0.135, az ? 8 : 18, az ? 6 : 12).scale(0.8, 1, 1).translate(0.05, 0.39, -1.46)); ayr.boru([0.05, 0.40, -1.35], [0.02, 0.52, 0.30], 0.032, az ? 5 : 10); }
  ayr.ayar('#2c2f33', M.ALU_MAT); ayr.yKutu(0.66, 0.585, -0.36, 0.34, 0.26, 0.62, 0.05, az ? 1 : 3); if (L) { ayr.ayar('#101113', M.SIYAH); ayr.geo(new THREE.CylinderGeometry(0.035, 0.035, 0.03, 14).rotateZ(Math.PI / 2).translate(0.842, 0.64, -0.20)); ayr.ayar('#3d4046', M.ALU_MAT); for (const z of [-0.52, -0.20]) ayr.yKutu(0.66, 0.585, z, 0.352, 0.272, 0.030, 0.05, 2); }
  ayr.ayar('#3a3532', M.ALU_MAT); ayr.geo(new THREE.CylinderGeometry(0.075, 0.075, 0.46, az ? 8 : 18).rotateX(Math.PI / 2).translate(-0.62, 0.55, -0.35)); if (L) { ayr.boru([-0.62, 0.55, -0.55], [-0.62, 0.53, -0.95], 0.024, 8); ayr.boru([-0.62, 0.53, -0.95], [-0.70, 0.47, -1.02], 0.024, 8); }
  if (L) { ayr.ayar('#111214', M.LASTIK); ayr.geo(new THREE.TorusGeometry(0.265, 0.095, az ? 6 : 12, az ? 14 : 36).rotateX(Math.PI / 2).translate(0, 0.565, -2.02)); ayr.ayar('#6f7378', M.ALU_MAT); ayr.geo(new THREE.CylinderGeometry(0.19, 0.19, 0.04, 24).translate(0, 0.53, -2.02)); }
  ayr.ayar('#1c1e21', M.ALU_MAT); ayr.yKutu(0, 0.505, -2.415, 1.74, 0.095, 0.050, 0.010, sg); for (const s of [1, -1]) ayr.yKutu(s * 0.42, 0.56, -2.38, 0.05, 0.16, 0.05, 0.006, 1);
  g.plaka(0, 0.690, -2.452, true); ayr.ayar('#1a1b1e', M.DOKULU); ayr.kutu(-0.05, 0.05, 0.70, 0.82, -2.44, -2.41);
}

export function kamyonetOlustur(sec = {}, bilgi = {}) { return ticariKur(KAMYONET, sec, bilgi); }

// ================================================================================================
// PANELVAN
// ================================================================================================
const P_KEMER = [{ zw: 1.77, r: 0.425, xi: 0.60 }, { zw: -1.38, r: 0.425, xi: 0.64 }], P_ARKA = -2.46, P_BOLME = 0.44;
const PANELVAN = {
  ad: 'panelvan', goz: [0.44, 1.76, 1.02], yTaban: 0.58, onAks: 1.77, arkaAks: -1.38, r: 0.35, izOn: 0.845, izArka: 0.85,
  kemer: P_KEMER, burun: { z: 2.40, rc: 0.13, m: 3.0, ym: 0.80, egim: [0.30, 0.86, 0.20, 0.48] }, arka: { z: P_ARKA, rc: 0.075, ym: 1.25 },
  camOn: 1.90, camUst: 1.40, tac: 0.035, rt: (z) => (z > 1.40 ? 0.06 : 0.06 + Math.min(1, (1.40 - z) / 0.35) * 0.06), pencereUst: 2.02, isaret: [0.58, 0.66, 1.66, P_BOLME, -0.60], icSon: P_BOLME,
  yanTur: (z) => (z > 1.66 ? 'koyu' : z > 0.66 ? 'cam_yan' : 'boya'),
  PR: {
    w: egri([[-2.46, 0.962], [-2.20, 0.978], [-1.40, 0.985], [0.0, 0.985], [1.30, 0.982], [1.77, 0.975], [2.10, 0.952], [2.28, 0.918], [2.40, 0.880]]),
    yc: egri([[-2.46, 0.88], [1.60, 0.88], [2.10, 0.84], [2.40, 0.78]]), ybot: egri([[-2.46, 0.42], [-1.90, 0.385], [1.90, 0.385], [2.40, 0.44]]),
    ins: egri([[-2.46, 0.020], [1.00, 0.022], [1.50, 0.036], [1.90, 0.070], [2.40, 0.115]]), yb: egri([[-2.46, 1.29], [1.20, 1.29], [1.60, 1.272], [1.90, 1.235], [2.15, 1.165], [2.30, 1.095], [2.40, 1.035]]),
    al: egri([[-2.46, 0.045], [1.20, 0.05], [1.60, 0.16], [1.90, 0.40], [2.15, 0.60], [2.40, 0.72]]), yt: egri([[-2.46, 1.32], [1.90, 1.315], [2.10, 1.262], [2.28, 1.180], [2.40, 1.105]]), nl: sabit(6), lu: sabit(0.07), yk: sabit(0.30),
    ycl: egri([[-2.50, 2.268], [-2.20, 2.300], [-0.60, 2.318], [0.90, 2.305], [1.20, 2.272], [1.40, 2.170], [1.52, 1.985], [1.65, 1.770], [1.78, 1.545], [1.90, 1.318]]), ag: egri([[-2.46, 0.040], [1.00, 0.046], [1.45, 0.075], [1.90, 0.11]]),
  },
  teker: { en: 0.215, RJ: 0.206, delik: 12, bijon: 5, renk: '#a4a9af', kapak: '#1b1c1f' },

  dis(g) {
    const { L, az, ayr, boya, M, K, onYuz, arkaYuz, yuzIzgara, yuzSerit, hat, kusak, yolYan, PR } = g;
    // ızgara: iki kat; üstte ince krom çıta
    const gx = 0.50, ga = 0.800, gb = 0.985, dar = (y) => { const h = gx - (gb - y) * 0.30; return [-h, h]; };
    ayr.ayar('#08090a', M.DOKULU); yuzIzgara(ayr, onYuz, dar, ga, gb, [8, 10, 22][L], [2, 2, 5][L], g.az ? 0.012 : 0.003);
    for (const y of [0.832, 0.878, 0.924]) { const h = dar(y)[1] - 0.02; ayr.ayar('#1f2125', M.PARLAK_SIYAH); yuzSerit(ayr, onYuz, hat(-h, y, h, y), 0.022, 0.004, az ? 0 : 0.013); }
    ayr.ayar('#cfd3d8', M.KROM); yuzSerit(ayr, onYuz, hat(-gx + 0.02, 0.966, gx - 0.02, 0.966), 0.012, 0.005, az ? 0 : 0.010);
    g.far({ x0: 0.545, zYan: 2.02, y0: 0.800, y1: 1.015, sinyal: 0.74, canak: [0.18, 0.46], rC: 0.064, eg: 0.12 });
    kaputCizgisi(g, { ic: 0.045, z0: 1.97, z1: 2.42, yOn: 1.030, xOn: 0.74 });
    ayr.ayar('#26282c', M.PLASTIK); kusak(ayr, true, { cz: 2.08, F: 1.46, y0: 0.70, profil: [[0.752, 0.002], [0.748, 0.034], [0.730, 0.050], [0.640, 0.060], [0.500, 0.058], [0.395, 0.046], [0.350, 0.022], [0.345, -0.03]] });
    { const z = onYuz.z(0, 0.70) + 0.060; ayr.ayar('#070809', M.DOKULU); ayr.yKutu(0, 0.455, z - 0.014, 0.96, 0.100, 0.030, 0.014, az ? 1 : 2); if (L === 2) for (const y of [0.425, 0.455, 0.485]) { ayr.ayar('#1c1e21', M.PLASTIK); ayr.yKutu(0, y, z, 0.94, 0.006, 0.010, 0.002, 1); }
      for (const s of [1, -1]) { const zz = onYuz.z(0.62, 0.70) + 0.072; ayr.ayar('#0a0b0c', M.SIYAH); ayr.yKutu(s * 0.62, 0.575, zz - 0.012, 0.130, 0.070, 0.030, 0.012, az ? 1 : 2); if (L) { ayr.ayar('#d9dde2', M.REFLEKTOR); ayr.geo(new THREE.CircleGeometry(0.028, az ? 10 : 24).translate(s * 0.62, 0.575, zz + 0.0042)); } }
      g.plaka(0, 0.605, z + 0.012, false); }
    for (const km of P_KEMER) kemerKapla(g, km, 0.045, 0.012);
    // yan: alt koruma bandı, kapılar, sürgü rayı, gövde presleri
    ayr.ayar('#232529', M.DOKULU); for (const [a, b] of [[1.30, -0.91], [-1.85, -2.42]]) yolYan(ayr, [[a, 0.640], [b, 0.640]], 0.112, 0.003, az ? 0 : 0.018);
    if (L) {
      ayr.ayar('#07080a', M.SIYAH);
      yolYan(ayr, [[1.80, PR.yb(1.80) - 0.004], [1.77, 0.86]], 0.0045, 0.0012); yolYan(ayr, [[0.605, 2.05], [0.605, 0.44], [1.30, 0.44]], 0.0045, 0.0014); // ön kapı
      yolYan(ayr, [[0.505, 0.44], [0.505, 2.10], [-0.66, 2.10], [-0.66, 0.44], [0.505, 0.44]], 0.0048, 0.0014, 0, [-1]); // sağ sürgülü kapı
      ayr.ayar('#1a1c1f', M.PLASTIK); yolYan(ayr, [[-0.66, 1.315], [-2.10, 1.315]], 0.034, 0.002, az ? 0 : 0.008, [-1]);
      // sac presleri: kasa yanında çerçeve gibi kabartma
      for (const [s, a, b] of [[1, 0.44, -0.62], [1, -0.74, -2.28], [-1, 0.40, -0.56], [-1, -0.78, -2.28]]) { const y0 = s < 0 && a < 0 ? 1.42 : 1.36, y1 = 1.98; for (const y of [y0, y1]) yolYan(boya, [[a, y], [b, y]], 0.028, 0.001, az ? 0 : 0.007, [s]); for (const z of [a, b]) yolYan(boya, [[z, y0], [z, y1]], 0.028, 0.001, az ? 0 : 0.007, [s]); if (L === 2) for (const u of [0.33, 0.67]) yolYan(boya, [[a + (b - a) * u, y0 + 0.05], [a + (b - a) * u, y1 - 0.05]], 0.022, 0.001, 0.005, [s]); }
      yolYan(boya, [[1.32, 1.045], [-0.88, 1.045]], 0.020, 0.0005, az ? 0 : 0.006); yolYan(boya, [[-1.88, 1.045], [-2.40, 1.045]], 0.020, 0.0005, az ? 0 : 0.006);
      const c = []; for (let q = 0; q <= 16; q++) { const a = q / 16 * Math.PI * 2, e = (v) => Math.sign(v) * Math.pow(Math.abs(v), 0.5); c.push([0.44 + e(Math.cos(a)) * 0.062, 0.93 + e(Math.sin(a)) * 0.062]); } ayr.ayar('#07080a', M.SIYAH); yolYan(ayr, c, 0.004, 0.0012, 0, [1], 0.3); // yakıt kapağı
    }
    g.kol(0.78, 1.175); g.kol(0.33, 1.175, [-1]);
    // tavan presleri
    if (L) for (const x of [-0.60, -0.36, -0.12, 0.12, 0.36, 0.60]) { const P = [], N = [], n = L === 2 ? 14 : 5; for (let q = 0; q <= n; q++) { const z = 0.70 - 2.95 * q / n, k = g.kabinKes(z), y = k.ycl - Math.min(0.035, 1) * (x / k.x2) ** 2; P.push([x, y, z]); N.push([0, 1, 0]); } boya.serit(P, N, 0.055, 0.0005, az ? 0 : 0.010); }
    // arka: çift kapı, menteşeler, kol, basamaklı tampon, üst stop
    const zD = g.Zduvar; ayr.ayar('#07080a', M.SIYAH); ayr.kutu(-0.004, 0.004, 0.56, 2.17, zD - 0.002, zD + 0.001); for (const s of [1, -1]) ayr.kutu(s * 0.80 - 0.0025, s * 0.80 + 0.0025, 0.56, 2.17, zD - 0.0015, zD + 0.001); ayr.kutu(-0.80, 0.80, 2.167, 2.172, zD - 0.0015, zD + 0.001); ayr.kutu(-0.80, 0.80, 0.557, 0.562, zD - 0.0015, zD + 0.001);
    for (const s of [1, -1]) {
      if (L) for (const y of [0.78, 1.36, 1.96]) { boya.yKutu(s * 0.80, y, zD - 0.012, 0.120, 0.052, 0.026, 0.010, az ? 1 : 2); ayr.ayar('#55595f', M.ALU_MAT); ayr.geo(new THREE.CylinderGeometry(0.011, 0.011, 0.062, 10).translate(s * 0.858, y, zD - 0.024)); }
      if (L) for (const [y0, y1] of [[1.36, 1.98], [0.66, 1.18]]) { const a = s * 0.09, b = s * 0.70, yol = [[a, y0], [a, y1], [b, y1], [b, y0], [a, y0]].map(([x, y]) => [x, y, zD]); for (let q = 0; q < 4; q++) boya.serit([yol[q], yol[q + 1]], [[0, 0, -1], [0, 0, -1]], 0.024, 0.0005, az ? 0 : 0.006); }
    }
    ayr.ayar('#17181b', M.PLASTIK); ayr.yKutu(0.115, 1.235, zD - 0.012, 0.150, 0.062, 0.024, 0.010, az ? 1 : 2); ayr.ayar('#33363b', M.PLASTIK); ayr.yKutu(0.115, 1.245, zD - 0.026, 0.120, 0.024, 0.014, 0.006, az ? 1 : 2);
    g.stop({ x0: 0.845, zYan: -2.33, y0: 0.90, y1: 1.42, cx: 0.60, cz: -2.20 });
    ayr.ayar('#cc1015', M.LENS, K.STOP); ayr.yKutu(0, 2.205, zD + 0.006, 0.30, 0.026, 0.030, 0.008, az ? 1 : 2);
    ayr.ayar('#26282c', M.PLASTIK); kusak(ayr, false, { cz: -2.00, F: 1.40, y0: 0.62, profil: [[0.560, -0.02], [0.555, 0.070], [0.535, 0.085], [0.430, 0.085], [0.375, 0.055], [0.370, -0.02]] });
    if (L) { ayr.ayar('#34373c', M.LASTIK); for (let q = -8; q <= 8; q++) ayr.yKutu(q * 0.075, 0.561, zD - 0.050, 0.050, 0.005, 0.060, 0.002, 1); for (const s of [1, -1]) { ayr.ayar('#a50e12', M.LENS); ayr.yKutu(s * 0.72, 0.475, zD - 0.086, 0.13, 0.030, 0.010, 0.004, 1); } }
    if (L === 2) { ayr.ayar('#3a3532', M.ALU_MAT); ayr.boru([-0.55, 0.36, -2.05], [-0.55, 0.35, -2.50], 0.026, 12); }
    g.plaka(-0.36, 1.045, zD - 0.020, true);
    if (L) { ayr.ayar('#0f1011', M.SIYAH); ayr.geo(new THREE.CylinderGeometry(0.016, 0.022, 0.03, 12).translate(0, g.kabinKes(1.02).ycl + 0.012, 1.02)); ayr.boru([0, g.kabinKes(1.02).ycl + 0.02, 1.02], [0, g.kabinKes(1.02).ycl + 0.30, 0.78], 0.004, 5, 0.002); }
    for (const s of [1, -1]) { ayr.ayar('#101112', M.LASTIK); ayr.yKutu(s * 0.86, 0.30, -1.835, 0.22, 0.24, 0.010, 0.003, 1); const r = g.yanYuzey(2.06, 0.985, s); void r; }
    g.ayna({ x: 1.150, y: 1.560, z: 1.560, w: 0.170, h: 0.250, kok: [0.945, 1.360, 1.690] });
  },

  icCfg: () => ({
    zKapiArka: 0.62, havuz: havuzYeri(P_KEMER[0], 0.35, 0.58), zZeminArka: P_BOLME, direksiyonR: 0.200, direksiyonIleri: 0.52, direksiyonAsagi: 0.365, kolonEgim: 0.52, torpidoAsagi: 0.415, torpidoDerin: 0.20, maxKmh: 180, maxRpm: 5500, tekSira: true, aynaYok: true,
    koltukEgim: -0.13, koltukYuksek: 0.20, sirtBoy: 0.60, kolcakYok: true, konsolYuk: 0.30, vitesZ: 0.40,
    tema: { stil: 'ticari', gosterge: 'analog', orta: 'tablet', kadran: 'klasik', vites: 'manuel', elFreni: 'kol', duzTaban: false, kulakcik: false, vurgu: '#c9ced3', ortam: null, dikis: '#5b6470', koltukYan: '#26282c', koltukOrta: '#3f4753', koltukOrtaMalz: [[0.9, 0], MALZ.KUMAS], desen: null, tavan: '#aeb0ae', torpido: '#26282b', torpidoOrta: '#303338', torpidoAlt: '#35383d', sert: '#222428', hali: '#191a1c', kumas: '#3c4048', sus: ['#4a4f57', [0.45, 0.1], MALZ.PLASTIK], konsolUst: ['#1a1b1e', [0.72, 0], MALZ.PLASTIK], kolcak: '#222428' },
  }),
  icRenk: { tavan: '#aeb0ae', direk: '#85888a' },
  icArka(g) {
    const { ic, M, duvarX, PR, az } = g; aynaUcgeni(ic, { camX: g.camX, yb: PR.yb, zA0: 1.80, zA1: 1.62, yuk: 0.17, az });
    yanKaplama(g, { z0: 0.645, z1: P_BOLME - 0.004, sat: [[1.29, -0.012], [1.25, 0.020], [0.70, 0.024], [0.585, 0.004]], renk: (r) => (r === 1 ? '#35383d' : '#222428'), malz: () => M.PLASTIK });
    g.havuz(P_KEMER[0], { zB: 1.94 });
    // yük bölmesi duvarı: sac, yatay presli; tavana kadar
    const n = az ? 22 : 34, y0 = 0.578, y1 = PR.ycl(P_BOLME) - 0.012, X = (y) => { const k = g.kabinKes(P_BOLME); return y <= PR.yb(P_BOLME) ? duvarX(P_BOLME, y) + 0.030 : y > k.y1 ? Math.max(0.05, k.f(0.5 + 0.18 * Math.min(1, (y - k.y1) / Math.max(1e-3, k.ycl - 0.035 - k.y1)))[0] - (az ? -0.010 : 0.004)) : g.camX(P_BOLME, y) - 0.004; };
    const yu = 2.27; for (let q = 0; q < n; q++) { const a = y0 + (yu - y0) * q / n, b = y0 + (yu - y0) * (q + 1) / n, d = (y) => P_BOLME + 0.004 + 0.010 * (0.5 - 0.5 * Math.cos((y - y0) * 26)); ic.ayar(a < 1.18 ? '#2c2f33' : '#7f8386', a < 1.18 ? M.HALI : M.PLASTIK); dy(ic, [-X(a), a, d(a)], [X(a), a, d(a)], [X(b), b, d(b)], [-X(b), b, d(b)], [0, 0, 1]); }
    { const k = g.kabinKes(P_BOLME); dy(ic, [-X(yu), yu, P_BOLME + 0.004], [X(yu), yu, P_BOLME + 0.004], [k.x2 * 0.8, k.ycl - 0.004, P_BOLME + 0.004], [-k.x2 * 0.8, k.ycl - 0.004, P_BOLME + 0.004], [0, 0, 1]); } void y1;
  },
};
export function panelvanOlustur(sec = {}, bilgi = {}) { return ticariKur(PANELVAN, sec, bilgi); }
