// Köy minibüsü (15 yolcu, sağda sürgülü kapı, tavan bagajı): markasız, özgün, gerçekçi gövde (arac-ticari-govde.js).
// Sözleşme: koyMinibusuOlustur(sec, bilgi) → aracModeliOlustur arayüzü; ayrıca (sofor.js, garaj.js kullanır):
//   koltuklar [{ x, y, z }], kapi { x, z } (yolcunun yürüdüğü nokta), kapiAc(0…1), yolcuAyarla(n), R (teker yarıçapı).
// Sürgülü kapı gövde, cam ve iç döşemeyle aynı çizimlerdedir (işaretli köşeler gölgelendiricide kayar); yolcular tek örnekli çizim.
import * as THREE from './lib/three.module.js';
import { egri, Yigin } from './arac-ortak.js';
import { C, MALZ } from './arac-ic.js';
import { ticariKur } from './arac-ticari-govde.js';
import { yanKaplama, kaputCizgisi, kemerKapla, havuzYeri, sandikCiz, cuvalCiz } from './arac-ticari.js';
import { aynaUcgeni } from './arac-ic-kur.js';

const sabit = (v) => () => v, SERIT = '#b8322a';
const KEMER = [{ zw: 1.95, r: 0.432, xi: 0.62 }, { zw: -1.45, r: 0.432, xi: 0.665 }], ARKA = -2.90, KAPI = { z0: 1.22, z1: 0.10, y0: 0.47 };
const SIRALAR = [[0.70, [0.67, 0.24]], [-0.10, [0.67, 0.24, -0.66]], [-0.90, [0.67, 0.24, -0.66]], [-1.70, [0.67, 0.24, -0.66]], [-2.47, [0.69, 0.23, -0.23, -0.69]]], KOLTUK_Y = 1.07;
const KOLTUKLAR = SIRALAR.flatMap(([z, xs]) => xs.map((x) => ({ x, y: KOLTUK_Y, z })));

// tek kişilik otobüs koltuğu: kumaş orta, deri kenar, tutamak, boru ayak
function otoKoltuk(g, x, z, i) {
  const { ic, M, az, yuzeyOr } = g, y0 = KOLTUK_Y, kum = ['#3d5378', '#465f88'][i & 1], ken = '#23272f', nb = az ? 8 : 14, W = 0.205;
  const halka = (t) => { const f = t * Math.PI * 2, p = (q) => Math.sign(q) * Math.pow(Math.abs(q), 0.45); return [p(Math.cos(f)), p(Math.sin(f))]; }, boya = (r, c) => { const f = (c + 0.5) / nb * Math.PI * 2; ic.ayar(Math.sin(f) > 0.25 && Math.abs(Math.cos(f)) < 0.86 ? kum : ken, Math.sin(f) > 0.25 && Math.abs(Math.cos(f)) < 0.86 ? M.KUMAS : M.DERI, -1, Math.sin(f) > 0.25 && Math.abs(Math.cos(f)) < 0.86 ? MALZ.KUMAS : null); };
  const nz = az ? 4 : 7; yuzeyOr(ic, nz, nb, (r, c) => { const t = r / (nz - 1), [a, b] = halka(c / nb), u = 1 - 0.10 * Math.pow(Math.abs(2 * t - 1), 6); return [x + a * W * u, y0 - 0.055 + b * 0.055 * u + (b > 0 ? 0.012 * Math.abs(a) ** 3 - 0.030 * Math.pow(t, 6) : 0), z - 0.17 + 0.43 * t]; }, { kapali: true, uc: true, boya });
  const ny = az ? 4 : 9, m = new THREE.Matrix4().makeTranslation(x, y0 - 0.01, z - 0.155).multiply(new THREE.Matrix4().makeRotationX(-0.16));
  yuzeyOr(ic, ny, nb, (r, c) => { const t = r / (ny - 1), [a, b] = halka(c / nb), bas = Math.max(0, (t - 0.74) / 0.26), u = (1 - 0.30 * Math.min(1, bas * 1.6) ** 2) * (1 - 0.12 * Math.pow(t, 12)); return [a * W * u, 0.70 * t, b * (0.052 - 0.012 * t) + (b > 0 ? 0.014 * Math.abs(a) ** 3 + 0.012 * Math.exp(-((t - 0.3) ** 2) / 0.03) : 0)]; }, { kapali: true, uc: true, mat: m, boya });
  ic.ayar('#8d9298', M.SATEN); for (const s of [1, -1]) { ic.boru([x + s * 0.15, 0.645, z - 0.10], [x + s * 0.15, y0 - 0.10, z - 0.06], 0.013, az ? 5 : 8); if (!az) ic.boru([x + s * 0.15, 0.655, z - 0.14], [x + s * 0.15, 0.655, z + 0.14], 0.011, 6); } ic.boru([x - 0.15, y0 - 0.115, z + 0.02], [x + 0.15, y0 - 0.115, z + 0.02], 0.012, az ? 5 : 8);
  if (!az) { ic.ayar('#1a1c20', M.PLASTIK); const e = (a, b) => new THREE.Vector3(a, b, -0.062).applyMatrix4(m).toArray(); ic.boru(e(-0.11, 0.655), e(0.11, 0.655), 0.010, 8); for (const s of [1, -1]) ic.boru(e(s * 0.11, 0.655), new THREE.Vector3(s * 0.11, 0.625, -0.035).applyMatrix4(m).toArray(), 0.010, 6); }
}
// camın yanında toplanmış perde
function perde(g, z, s, y0, y1) { const { ic, camX, M, yuzeyOr } = g, n = 14, r0 = 0.030; ic.ayar('#7a2c2c', M.KUMAS, -1, MALZ.KUMAS); yuzeyOr(ic, 5, n, (r, i) => { const t = r / 4, y = y0 + (y1 - y0) * t, f = i / n * Math.PI * 2, k = r0 * (1 + 0.28 * Math.sin(f * 5)) * (0.72 + 0.5 * Math.abs(t - 0.42)); return [s * (camX(z, y) - 0.052) + Math.cos(f) * k * 0.7, y, z + Math.sin(f) * k * 1.7]; }, { kapali: true, uc: true }); }

const MINIBUS = {
  ad: 'minibus', goz: [0.50, 1.88, 1.62], yTaban: 0.64, onAks: 1.95, arkaAks: -1.45, r: 0.36, izOn: 0.855, izArka: 0.860,
  kemer: KEMER, burun: { z: 2.85, rc: 0.12, m: 3.2, ym: 0.84, egim: [0.26, 0.92, 0.20, 0.48] },
  arka: { z: ARKA, rc: 0.075, ym: 1.30, delik: [{ x0: 0.075, x1: 0.760, y0: 1.415, y1: 2.035 }, { x0: -0.760, x1: -0.075, y0: 1.415, y1: 2.035 }] },
  camOn: 2.44, camUst: 1.90, tac: 0.035, rt: (z) => (z > 1.90 ? 0.06 : 0.06 + Math.min(1, (1.90 - z) / 0.35) * 0.055), pencereUst: 2.105, kapi: KAPI,
  isaret: [2.18, 1.30, KAPI.z0, 1.14, 0.18, KAPI.z1, 0.04, -0.98, -1.04, -2.02, -2.08, -2.72],
  yanTur(z) { return z > 2.18 ? 'koyu' : z > 1.30 ? 'cam_yan' : z > 1.14 ? 'koyu' : z > 0.18 ? 'cam_koyu' : z > 0.04 ? 'koyu' : z > -0.98 ? 'cam_koyu' : z > -1.04 ? 'koyu' : z > -2.02 ? 'cam_koyu' : z > -2.08 ? 'koyu' : z > -2.72 ? 'cam_koyu' : 'boya'; },
  PR: {
    w: egri([[-2.90, 0.965], [-2.60, 0.982], [-1.45, 0.990], [0.5, 0.990], [1.60, 0.988], [1.95, 0.982], [2.40, 0.960], [2.68, 0.922], [2.85, 0.878]]),
    yc: egri([[-2.90, 0.90], [1.90, 0.90], [2.50, 0.87], [2.85, 0.81]]), ybot: egri([[-2.90, 0.42], [-2.10, 0.385], [2.10, 0.385], [2.85, 0.44]]),
    ins: egri([[-2.90, 0.020], [1.30, 0.022], [1.90, 0.036], [2.44, 0.070], [2.85, 0.112]]), yb: egri([[-2.90, 1.345], [1.60, 1.345], [2.05, 1.330], [2.44, 1.290], [2.68, 1.205], [2.85, 1.110]]),
    al: egri([[-2.90, 0.045], [1.60, 0.05], [2.05, 0.16], [2.44, 0.42], [2.68, 0.62], [2.85, 0.74]]), yt: egri([[-2.90, 1.38], [2.44, 1.372], [2.62, 1.312], [2.76, 1.235], [2.85, 1.175]]), nl: sabit(6), lu: sabit(0.07), yk: sabit(0.30),
    ycl: egri([[-2.95, 2.352], [-2.60, 2.388], [-0.60, 2.406], [1.40, 2.394], [1.70, 2.362], [1.90, 2.262], [2.03, 2.062], [2.17, 1.830], [2.31, 1.598], [2.44, 1.375]]), ag: egri([[-2.90, 0.040], [1.50, 0.046], [1.95, 0.075], [2.44, 0.11]]),
  },
  teker: { en: 0.225, RJ: 0.206, delik: 10, bijon: 6, renk: '#b0b4b9', kapak: '#2b2e33', dis: true },

  dis(g) {
    const { L, az, ayr, boya, M, K, onYuz, yuzIzgara, yuzSerit, hat, kusak, yolYan, PR } = g, zD = g.Zduvar, kapida = (fn) => { ayr.s = boya.s = 1; fn(); ayr.s = boya.s = 0; };
    // yan şerit: kalın kırmızı bant ve ince çizgi (kapıdaki parçası kapıyla kayar)
    const bant = (a, b, yan) => { ayr.ayar(SERIT, [0.42, 0]); yolYan(ayr, [[a, 1.085], [b, 1.085]], 0.115, 0.0022, 0, yan); yolYan(ayr, [[a, 1.185], [b, 1.185]], 0.026, 0.0022, 0, yan); };
    bant(2.44, -2.86, [1]); bant(2.44, KAPI.z0 + 0.004, [-1]); bant(KAPI.z1 - 0.004, -2.86, [-1]); kapida(() => bant(KAPI.z0 - 0.004, KAPI.z1 + 0.004, [-1]));
    const gx = 0.50, ga = 0.845, gb = 1.035; ayr.ayar('#08090a', M.DOKULU); yuzIzgara(ayr, onYuz, () => [-gx, gx], ga, gb, [8, 10, 22][L], [2, 2, 5][L], g.az ? 0.012 : 0.003);
    for (const y of [0.876, 0.915, 0.954, 0.993]) { ayr.ayar('#3a3d42', M.PLASTIK); yuzSerit(ayr, onYuz, hat(-gx + 0.015, y, gx - 0.015, y), 0.014, 0.004, az ? 0 : 0.012); }
    ayr.ayar('#c9cdd2', M.SATEN); yuzSerit(ayr, onYuz, hat(-gx, gb, gx, gb), 0.012, 0.005, az ? 0 : 0.008); yuzSerit(ayr, onYuz, hat(-gx, ga, gx, ga), 0.012, 0.005, az ? 0 : 0.008);
    g.far({ x0: 0.540, zYan: 2.56, y0: 0.845, y1: 1.040, sinyal: 0.70, canak: [0.18, 0.45], rC: 0.066 });
    kaputCizgisi(g, { ic: 0.045, z0: 2.51, z1: 2.87, yOn: 1.085, xOn: 0.72 });
    ayr.ayar('#2a2c30', M.PLASTIK); kusak(ayr, true, { cz: 2.52, F: 1.45, y0: 0.74, profil: [[0.782, 0.002], [0.778, 0.040], [0.760, 0.060], [0.660, 0.070], [0.500, 0.068], [0.400, 0.052], [0.352, 0.024], [0.346, -0.03]] });
    { const z = onYuz.z(0, 0.74) + 0.070; ayr.ayar('#070809', M.DOKULU); ayr.yKutu(0, 0.465, z - 0.014, 0.98, 0.100, 0.030, 0.014, az ? 1 : 2); for (const s of [1, -1]) { const zz = onYuz.z(0.64, 0.74) + 0.082; ayr.ayar('#0a0b0c', M.SIYAH); ayr.yKutu(s * 0.64, 0.590, zz - 0.012, 0.130, 0.080, 0.030, 0.012, az ? 1 : 2); if (L) { ayr.ayar('#d9dde2', M.REFLEKTOR); ayr.geo(new THREE.CircleGeometry(0.031, az ? 10 : 24).translate(s * 0.64, 0.590, zz + 0.0042)); } } g.plaka(0, 0.620, z + 0.012, false); }
    for (const km of KEMER) kemerKapla(g, km, 0.045, 0.012);
    ayr.ayar('#232529', M.DOKULU); yolYan(ayr, [[1.47, 0.645], [-0.97, 0.645]], 0.090, 0.003, az ? 0 : 0.016, [1]); yolYan(ayr, [[1.47, 0.645], [KAPI.z0 + 0.004, 0.645]], 0.090, 0.003, az ? 0 : 0.016, [-1]); yolYan(ayr, [[KAPI.z1 - 0.004, 0.645], [-0.97, 0.645]], 0.090, 0.003, az ? 0 : 0.016, [-1]); yolYan(ayr, [[-1.93, 0.645], [-2.86, 0.645]], 0.090, 0.003, az ? 0 : 0.016);
    kapida(() => { ayr.ayar('#232529', M.DOKULU); yolYan(ayr, [[KAPI.z0 - 0.004, 0.645], [KAPI.z1 + 0.004, 0.645]], 0.090, 0.003, az ? 0 : 0.016, [-1]); });
    if (L) {
      ayr.ayar('#07080a', M.SIYAH); yolYan(ayr, [[2.28, PR.yb(2.28) - 0.004], [2.24, 0.90]], 0.0045, 0.0026); yolYan(ayr, [[1.265, PR.yb(1.26) - 0.004], [1.265, 0.45], [1.47, 0.45]], 0.0045, 0.0026);
      ayr.ayar('#07080a', M.SIYAH); const y1 = g.kapiUst + 0.004; yolYan(ayr, [[KAPI.z0, g.kapiY], [KAPI.z0, y1], [KAPI.z1, y1], [KAPI.z1, g.kapiY], [KAPI.z0, g.kapiY]], 0.006, 0.0016, 0, [-1]);
      ayr.ayar('#1a1c1f', M.PLASTIK); yolYan(ayr, [[KAPI.z1 - 0.01, 1.300], [-1.12, 1.300]], 0.034, 0.003, az ? 0 : 0.008, [-1]);
      const c = []; for (let q = 0; q <= 16; q++) { const a = q / 16 * Math.PI * 2, e = (v) => Math.sign(v) * Math.pow(Math.abs(v), 0.5); c.push([-0.70 + e(Math.cos(a)) * 0.062, 0.86 + e(Math.sin(a)) * 0.062]); } ayr.ayar('#07080a', M.SIYAH); yolYan(ayr, c, 0.004, 0.0012, 0, [1], 0.3);
    }
    g.kol(1.42, 1.265); kapida(() => g.kol(1.05, 1.265, [-1]));
    // basamak: kapı eşiğinde kauçuk kaplı
    if (g.kapiY) { ayr.ayar('#2a2c30', M.LASTIK); ayr.kutu(-0.955, -0.700, g.kapiY - 0.02, g.kapiY + 0.004, KAPI.z1 + 0.01, KAPI.z0 - 0.01); ayr.ayar('#33363b', M.PLASTIK); ayr.kutu(-0.712, -0.700, g.kapiY, 0.640, KAPI.z1 + 0.01, KAPI.z0 - 0.01); if (L === 2) { ayr.ayar('#c9a227', M.PLASTIK); ayr.kutu(-0.957, -0.930, g.kapiY + 0.004, g.kapiY + 0.007, KAPI.z1 + 0.02, KAPI.z0 - 0.02); } }
    // arka: çift kapı, menteşe, kol, merdiven
    ayr.ayar('#07080a', M.SIYAH); ayr.kutu(-0.004, 0.004, 0.58, 2.22, zD - 0.002, zD + 0.001); for (const s of [1, -1]) ayr.kutu(s * 0.815 - 0.0025, s * 0.815 + 0.0025, 0.58, 2.22, zD - 0.0015, zD + 0.001); ayr.kutu(-0.815, 0.815, 2.217, 2.222, zD - 0.0015, zD + 0.001); ayr.kutu(-0.815, 0.815, 0.577, 0.582, zD - 0.0015, zD + 0.001);
    if (L) for (const s of [1, -1]) for (const y of [0.80, 1.36, 2.08]) { boya.yKutu(s * 0.815, y, zD - 0.012, 0.110, 0.050, 0.026, 0.010, az ? 1 : 2); ayr.ayar('#55595f', M.ALU_MAT); ayr.geo(new THREE.CylinderGeometry(0.011, 0.011, 0.060, 10).translate(s * 0.868, y, zD - 0.024)); }
    ayr.ayar(SERIT, [0.42, 0]); ayr.kutu(-0.80, 0.80, 1.0275, 1.1425, zD - 0.0028, zD + 0.001); ayr.kutu(-0.80, 0.80, 1.172, 1.198, zD - 0.0028, zD + 0.001);
    ayr.ayar('#17181b', M.PLASTIK); ayr.yKutu(0.115, 1.270, zD - 0.012, 0.150, 0.060, 0.024, 0.010, az ? 1 : 2);
    g.stop({ x0: 0.860, zYan: -2.78, y0: 0.905, y1: 1.330, cx: 0.60, cz: -2.62 }); ayr.ayar('#cc1015', M.LENS, K.STOP); ayr.yKutu(0, 2.275, zD + 0.006, 0.30, 0.026, 0.030, 0.008, az ? 1 : 2);
    if (L) { ayr.ayar('#9ba0a6', M.SATEN); const nb = az ? 5 : 9; for (const x of [0.40, 0.72]) { ayr.boru([x, 0.66, zD - 0.075], [x, 2.40, zD - 0.075], 0.014, nb); ayr.boru([x, 2.40, zD - 0.075], [x, 2.555, zD + 0.12], 0.014, nb); for (const y of [0.72, 2.20]) ayr.boru([x, y, zD - 0.075], [x, y, zD + 0.01], 0.011, nb); } for (let q = 0; q < 6; q++) ayr.boru([0.40, 0.84 + q * 0.27, zD - 0.075], [0.72, 0.84 + q * 0.27, zD - 0.075], 0.011, nb); }
    ayr.ayar('#2a2c30', M.PLASTIK); kusak(ayr, false, { cz: -2.44, F: 1.40, y0: 0.62, profil: [[0.560, -0.02], [0.555, 0.080], [0.535, 0.095], [0.430, 0.095], [0.375, 0.060], [0.370, -0.02]] });
    g.plaka(-0.36, 0.905, zD - 0.020, true);
    // tavan bagajı: boru çerçeve, tahta ızgara, kayışlı yük
    const nb = az ? 5 : 10, RY = 2.575, D = '#3a3e44'; ayr.ayar(D, M.ALU_MAT); for (const s of [1, -1]) { ayr.boru([s * 0.78, RY + 0.10, -2.60], [s * 0.78, RY + 0.10, 1.10], 0.016, nb); ayr.boru([s * 0.78, RY, -2.60], [s * 0.78, RY, 1.10], 0.016, nb); for (const z of [-2.60, -1.68, -0.75, 0.18, 1.10]) ayr.boru([s * 0.74, g.kabinKes(z).ycl - 0.045, z], [s * 0.78, RY + 0.10, z], 0.013, nb); } for (const z of [-2.60, 1.10]) for (const y of [RY, RY + 0.10]) ayr.boru([-0.78, y, z], [0.78, y, z], 0.016, nb); for (let q = 0; q < 9; q++) ayr.boru([-0.78, RY - 0.004, -2.14 + q * 0.36], [0.78, RY - 0.004, -2.14 + q * 0.36], 0.010, az ? 4 : 7);
    sandikCiz(g, -0.22, RY + 0.012, -0.22, 0.66, 0.34, 0.54); cuvalCiz(g, 0.40, RY + 0.130, -1.80, 0.320, 0.130, 0.225, 0.10, '#cdbb8e'); cuvalCiz(g, -0.32, RY + 0.125, -1.66, 0.330, 0.125, 0.220, -0.12, '#c2b080'); if (L) cuvalCiz(g, 0.05, RY + 0.345, -1.74, 0.310, 0.115, 0.210, 0.35, '#d8cfb4');
    ayr.ayar('#8e2d28', [0.95, 0]); ayr.geo(new THREE.CylinderGeometry(0.115, 0.115, 1.36, az ? 8 : 22).rotateZ(Math.PI / 2).translate(0, RY + 0.125, 0.68)); if (L) { ayr.ayar('#d9b95a', [0.9, 0]); for (const x of [-0.45, 0.45]) ayr.geo(new THREE.TorusGeometry(0.117, 0.007, 5, 22).rotateY(Math.PI / 2).translate(x, RY + 0.125, 0.68)); }
    for (const s of [1, -1]) { ayr.ayar('#101112', M.LASTIK); ayr.yKutu(s * 0.865, 0.30, -1.915, 0.22, 0.24, 0.010, 0.003, 1); }
    g.ayna({ x: 1.165, y: 1.660, z: 2.120, w: 0.170, h: 0.260, kok: [0.945, 1.430, 2.220] });
  },

  icCfg: (g) => ({
    zKapiArka: 1.27, zZeminArka: g.Zduvar + 0.014, havuz: havuzYeri(KEMER[0], 0.36, 0.64), direksiyonR: 0.215, direksiyonIleri: 0.48, direksiyonAsagi: 0.400, kolonEgim: 0.58, torpidoAsagi: 0.455, torpidoDerin: 0.20, maxKmh: 160, maxRpm: 5000, tekSira: true, tutamakYok: true,
    koltukEgim: -0.12, koltukYuksek: 0.26, sirtBoy: 0.62, koltukX: [0.50, -0.50], kolcakYok: true, konsolYuk: 0.30, vitesZ: 0.38,
    tema: { stil: 'ticari', gosterge: 'analog', orta: 'tablet', kadran: 'klasik', vites: 'manuel', elFreni: 'kol', duzTaban: false, kulakcik: false, vurgu: '#c9ced3', ortam: null, dikis: '#5b6470', koltukYan: '#23272f', koltukOrta: '#3d5378', koltukOrtaMalz: [[0.9, 0], MALZ.KUMAS], desen: null, tavan: '#c3c0b6', torpido: '#2b2c2f', torpidoOrta: '#36383c', torpidoAlt: '#3e4044', sert: '#26282b', hali: '#25272a', kumas: '#4a5160', sus: ['#5a4030', [0.4, 0], MALZ.AHSAP], konsolUst: ['#1c1d20', [0.72, 0], MALZ.PLASTIK], kolcak: '#26282b', paspas: '#111213' },
  }),
  icRenk: { tavan: '#c3c0b6', direk: '#a3a19a' },
  icArka(g) {
    const { ic, M, az } = g, z1 = g.Zduvar + 0.012; aynaUcgeni(ic, { camX: g.camX, yb: g.PR.yb, zA0: 2.33, zA1: 2.14, yuk: 0.17, az });
    g.havuz(KEMER[0], { zB: 2.48 }); g.havuz(KEMER[1], { renk: '#33363a', malz: M.PLASTIK });
    const sat = [[1.345, -0.012], [1.305, 0.018], [1.02, 0.020], [1.010, 0.010], [0.86, 0.010], [0.85, 0.020], [0.655, 0.020], [0.635, -0.02]], renk = (r) => (r === 1 ? '#8f9195' : r === 3 ? '#5a4030' : r >= 5 ? '#33363a' : '#7b7e82'), malz = () => M.PLASTIK, KP = (o) => yanKaplama(g, { sat, renk, malz, ...o });
    KP({ z0: 1.285, z1, yanlar: [1], n: az ? 8 : 20 }); KP({ z0: 1.285, z1: KAPI.z0 + 0.001, yanlar: [-1], n: 1 }); KP({ z0: KAPI.z1 - 0.001, z1, yanlar: [-1], n: az ? 6 : 14 });
    ic.s = 1; KP({ z0: KAPI.z0 - 0.003, z1: KAPI.z1 + 0.003, yanlar: [-1], n: az ? 3 : 6, sat: [...sat.slice(0, 7), [0.56, 0.02], [0.485, 0.0]] }); ic.ayar('#17181a', M.PLASTIK); ic.yKutu(-0.895, 1.20, 1.06, 0.050, 0.030, 0.140, 0.010, az ? 1 : 2); ic.ayar('#c9ced3', M.SATEN); ic.yKutu(-0.868, 1.20, 1.06, 0.012, 0.020, 0.100, 0.005, 1); ic.s = 0;
    g.icDuvar(z1 + 0.001, (y) => (y > 1.36 ? ['#a3a19a', M.KUMAS] : ['#7b7e82', M.PLASTIK]), 0.635);
    KOLTUKLAR.forEach((k, i) => otoKoltuk(g, k.x, k.z, i));
    // tavan: tutunma boruları, okuma lambaları, sürücü arkası korkuluk, zemin çıtaları
    ic.ayar('#c9a63a', M.SATEN); for (const s of [1, -1]) { ic.boru([s * 0.40, 2.215, 0.95], [s * 0.40, 2.215, -2.45], 0.014, az ? 5 : 10); for (const z of [0.90, -0.20, -1.30, -2.40]) ic.boru([s * 0.40, 2.215, z], [s * 0.40, 2.37, z], 0.010, az ? 4 : 7); }
    ic.boru([0.18, 0.65, 1.13], [0.18, 1.62, 1.13], 0.014, az ? 5 : 10); ic.boru([0.18, 1.62, 1.13], [0.86, 1.62, 1.13], 0.014, az ? 5 : 10); ic.boru([-0.30, 0.65, 1.20], [-0.30, 2.36, 1.20], 0.015, az ? 5 : 10);
    if (!az) { ic.ayar('#f4efe0', M.LED, 6); for (const z of [0.6, -0.7, -2.0]) ic.yKutu(0, 2.362, z, 0.30, 0.020, 0.075, 0.008, 2); ic.ayar('#3a3d42', M.LASTIK); for (let q = -3; q <= 3; q++) ic.kutu(q * 0.045 - 0.012, q * 0.045 + 0.012, 0.652, 0.656, -2.3, 1.10); for (const s of [1, -1]) for (const z of s > 0 ? [1.20, 0.07, -1.01, -2.05, -2.76] : [0.03, -1.01, -2.05, -2.76]) perde(g, z, s, 1.36, 2.12); }
  },
  ek(g) {
    const { sade, uKapi, grup } = g; let im = null;
    if (!sade) { im = yolcuKur(g); grup.add(im); }
    return {
      koltuklar: KOLTUKLAR.map((k) => ({ ...k })), kapi: { x: -1.55, z: 0.80 },
      kapiAc(t) { const u = Math.max(0, Math.min(1, t)); uKapi.value.set(-0.085 * Math.min(1, u * 4), 0, -1.15 * u); },
      yolcuAyarla(n) { if (!im) return; im.count = Math.max(0, Math.min(KOLTUKLAR.length, Math.floor(n || 0))); im.visible = im.count > 0; },
    };
  },
};

// Oturan yolcular (tek örnekli çizim): gövde, kollar, bacaklar, baş, saç; giysi rengi örnek başına
function yolcuKur({ az, M, mobil }) {
  const Y = new Yigin(), n = az ? 8 : 14, halka = (Yk, ny, fn) => { for (let r = 0; r < ny - 1; r++) for (let c = 0; c < n; c++) { const p = (a, b) => { const f = b / n * Math.PI * 2, [cx, y, cz, w, d] = fn(a / (ny - 1)); return [[cx + Math.cos(f) * w, y, cz + Math.sin(f) * d], [Math.cos(f), 0.15, Math.sin(f)]]; }, A = p(r, c), B = p(r, c + 1), D = p(r + 1, c), E = p(r + 1, c + 1); Yk.ucgen(A[0], D[0], E[0], A[1], D[1], E[1]); Yk.ucgen(A[0], E[0], B[0], A[1], E[1], B[1]); } };
  Y.s = 1; Y.ayar('#ffffff', M.KUMAS); const G = [[0, 0.165, 0.115], [0.25, 0.160, 0.112], [0.6, 0.185, 0.118], [0.82, 0.195, 0.105], [0.93, 0.135, 0.080], [1, 0.055, 0.052]]; halka(Y, az ? 6 : 11, (t) => { let q = 0; while (q < G.length - 2 && t > G[q + 1][0]) q++; const u = (t - G[q][0]) / (G[q + 1][0] - G[q][0]); return [0, 0.52 * t, -0.06 - 0.05 * t, G[q][1] + (G[q + 1][1] - G[q][1]) * u, G[q][2] + (G[q + 1][2] - G[q][2]) * u]; });
  for (const s of [1, -1]) { Y.boru([s * 0.195, 0.43, -0.10], [s * 0.225, 0.20, -0.02], 0.052, n, 0.044); Y.boru([s * 0.225, 0.20, -0.02], [s * 0.10, 0.13, 0.20], 0.042, n, 0.034); }
  Y.s = 0; Y.ayar('#2b2f38', M.KUMAS); for (const s of [1, -1]) { Y.boru([s * 0.085, 0.055, -0.06], [s * 0.095, 0.075, 0.30], 0.078, n, 0.060); Y.boru([s * 0.095, 0.075, 0.30], [s * 0.095, -0.33, 0.26], 0.056, n, 0.044); } Y.ayar('#17181a', M.LASTIK); for (const s of [1, -1]) Y.yKutu(s * 0.095, -0.375, 0.31, 0.085, 0.075, 0.23, 0.025, az ? 1 : 2);
  Y.ayar('#c49878', [0.7, 0]); Y.boru([0, 0.49, -0.11], [0, 0.60, -0.10], 0.046, n); Y.geo(new THREE.SphereGeometry(0.098, az ? 8 : 16, az ? 6 : 12).scale(0.86, 1.18, 1).translate(0, 0.68, -0.085)); for (const s of [1, -1]) Y.geo(new THREE.SphereGeometry(0.036, 8, 6).translate(s * 0.095, 0.13, 0.215)); if (!az) Y.geo(new THREE.ConeGeometry(0.014, 0.034, 6).rotateX(Math.PI / 2 - 0.3).translate(0, 0.675, 0.018));
  Y.ayar('#241d18', [0.9, 0]); Y.geo(new THREE.SphereGeometry(0.106, az ? 8 : 16, az ? 5 : 9, 0, Math.PI * 2, 0, Math.PI * 0.52).scale(0.90, 1.16, 1.02).rotateX(-0.35).translate(0, 0.690, -0.094));
  const geo = Y.geometri({ sabit: true }), mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85 }), RENK = ['#4a5b78', '#6b4a38', '#3b4a3a', '#7d7568', '#8a3a34', '#343842', '#5c6d86', '#9a8a68', '#5a3f52'];
  geo.setAttribute('giysi', new THREE.InstancedBufferAttribute(new Float32Array(KOLTUKLAR.flatMap((_, i) => { const c = C(RENK[(i * 5) % RENK.length]); return [c.r, c.g, c.b]; })), 3));
  mat.onBeforeCompile = (sh) => { sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute float sabit;\nattribute vec3 giysi;').replace('#include <color_vertex>', '#include <color_vertex>\nvColor.rgb *= mix( vec3( 1.0 ), giysi, sabit );'); }; mat.customProgramCacheKey = () => 'agrida-minibus-yolcu-v1';
  const im = new THREE.InstancedMesh(geo, mat, KOLTUKLAR.length), o = new THREE.Object3D(); im.name = 'minibus_yolcu';
  KOLTUKLAR.forEach((k, i) => { o.position.set(k.x, k.y, k.z); o.rotation.y = ((i * 37) % 11 - 5) * 0.035; o.scale.setScalar(0.94 + ((i * 53) % 9) * 0.013); o.updateMatrix(); im.setMatrixAt(i, o.matrix); });
  im.count = 0; im.visible = false; im.frustumCulled = false; im.castShadow = !mobil; return im;
}

export function koyMinibusuOlustur(sec = {}, bilgi = {}) { return ticariKur(MINIBUS, sec, bilgi); }
