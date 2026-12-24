// Aile vanı (2010'ların küçük, yüksek tavanlı, sağı solu sürgü kapılı aile aracı). Marka, model adı ve gerçek amblem yok; öndeki,
// arkadaki ve göbekteki çift doruk işareti bu oyun için çizildi.
// Yüzey ve ölçüler arac-ailevan-yuzey.js'te (fotoğraflardan hesaplandı); camlar, farlar, ızgara, stoplar arac-yuzey.js ile gövdeden
// kesilir: her parça gerçek yerinde, derinliği ve kenar duvarı var.
// Çizim: boya, ayrıntı, cam, tekerlek (4 örnek), plaka + (iç mekân gelince) iç, direksiyon, sürücü.
// Sade (sec.ic === false: trafik, park): boya + ayrıntı = 2 çizim, camlar opak koyu.
// sec.dis: yalnız dış gövde (iç mekân yapılana kadar stüdyo görüntüsü için), tam ayrıntı, camlar opak koyu.
// Yerel eksenler: +Z ileri, +X sol (sürücü), +Y yukarı; lastiklerin altı tam y = 0.
import * as THREE from './lib/three.module.js';
import { C, lambaMalzemesiKur } from './arac-ic.js';
import { M, K, Yigin, yerYansimasi, ayrintiMalzemesi, tekerMalzemesi, ortamBagla, plakaYedekMalzeme, yumusak } from './arac-ortak.js';
import { Sac, bolge, yaz, camYaz, YAN, YUZ } from './arac-yuzey.js';
import { ON_AKS, ARKA_AKS, R_TEKER, KEMER, normal, kabukX, kabukZ, ustY, camEz, govdeKur } from './arac-ailevan-yuzey.js';

// 1.280 kg, küçük dizel (95 beygir): 0-100 14 sn, 170 km/sa; önden çekiş, yüksek ve yumuşak
export const AILEVAN_SURUS = { maxHiz: 47, ivme: 8.2, fren: 16.5, donus: 0.95, agirlik: 1280, yerdenYukseklik: 0.17, tekerYaricap: R_TEKER, aks: ON_AKS - ARKA_AKS };

const IZ_ON = 0.772, IZ_ARKA = 0.772;
const SIYAH_CAM = [0.05, 0.05], KROM_R = '#dfe2e6', PLASTIK_R = '#17181a';

// ---------------------------------------------------------------------------------------------
// Tekerlek (merkez orijinde, eksen X, jant yüzü +X): 195/55 R16, yedi çift paralel kollu gümüş alaşım jant, dört bijon
// ---------------------------------------------------------------------------------------------
function tekerYigini(L, sade) {
  const y = new Yigin(), seg = L === 2 ? 48 : sade ? [10, 16][L] : 24;
  const torna = (prof, renk, m, s = seg) => { y.ayar(renk, m); y.geo(new THREE.LatheGeometry(prof.map(([r, x]) => new THREE.Vector2(r, -x)), s).rotateZ(Math.PI / 2)); };
  const W = 0.0975, RJ = 0.206, RD = R_TEKER;
  torna(L === 2
    ? [[RJ - 0.002, W * 0.88], [0.214, W * 0.97], [0.228, W * 1.03], [0.250, W * 1.07], [0.274, W * 1.04], [0.292, W * 0.94], [0.301, W * 0.80], [RD - 0.0012, W * 0.62], [RD, W * 0.30], [RD, -W * 0.30], [RD - 0.0012, -W * 0.62], [0.301, -W * 0.80], [0.292, -W * 0.94], [0.250, -W * 1.07], [0.214, -W * 0.97], [RJ - 0.002, -W * 0.88]]
    : [[RJ - 0.002, W * 0.9], [0.250, W * 1.06], [RD, W * 0.62], [RD, -W * 0.62], [0.250, -W * 1.06], [RJ - 0.002, -W * 0.9]], '#101113', M.LASTIK);
  if (L === 2) {
    for (const [r0, k] of [[0.222, 1.022], [0.268, 1.062], [0.284, 1.012]]) torna([[r0 - 0.002, W * k - 0.0012], [r0, W * k + 0.0012], [r0 + 0.002, W * k - 0.0012]], '#191a1d', M.LASTIK); // yanak halkaları
    y.ayar('#060708', M.LASTIK);
    for (const x of [-0.040, -0.0135, 0.0135, 0.040]) y.geo(new THREE.CylinderGeometry(RD + 0.0006, RD + 0.0006, 0.0065, 48, 1, true).rotateZ(Math.PI / 2).translate(x, 0, 0)); // sırt kanalları
    for (let i = 0; i < 60; i++) { const m = new THREE.Matrix4().makeRotationX(i / 60 * Math.PI * 2); for (const s of [-1, 1]) y.geo(new THREE.PlaneGeometry(0.030, 0.0045).rotateX(-Math.PI / 2).rotateY(s * 0.45).translate(s * 0.062, RD - 0.0002, 0), m); }
  }
  // jant dudağı, iç boru, arka kapak
  const JANT = '#c9ccd0', JM = [0.27, 0.82];
  torna(L === 2 ? [[RJ - 0.013, 0.069], [RJ - 0.010, 0.0790], [RJ - 0.004, 0.0845], [RJ + 0.004, 0.0862], [RJ + 0.008, 0.0835], [RJ + 0.006, 0.076]] : [[RJ - 0.013, 0.069], [RJ, 0.086], [RJ + 0.007, 0.080]], JANT, JM);
  torna([[RJ - 0.012, 0.074], [RJ - 0.016, 0.03], [RJ - 0.020, -W * 0.9]], '#6e7277', M.JANT_KOYU, [8, 14, 32][L]);
  y.ayar('#121315', M.JANT_KOYU); y.geo(new THREE.CircleGeometry(RJ - 0.012, [8, 14, 32][L]).rotateY(Math.PI / 2).translate(-0.045, 0, 0));
  // fren diski ve kaliper
  y.ayar('#80848a', M.DISK);
  if (L < 2) y.geo(new THREE.CircleGeometry(0.130, L ? 14 : 8).rotateY(Math.PI / 2).translate(-0.004, 0, 0));
  else {
    y.geo(new THREE.CylinderGeometry(0.130, 0.130, 0.022, 36).rotateZ(Math.PI / 2).translate(-0.014, 0, 0));
    y.ayar('#3a3c40', M.DISK); y.geo(new THREE.CylinderGeometry(0.072, 0.076, 0.034, 24).rotateZ(Math.PI / 2).translate(0.004, 0, 0));
    y.s = 1; y.ayar('#6c7076', M.KALIPER); y.yKutu(-0.008, 0.045, -0.112, 0.050, 0.118, 0.058, 0.014, 2); y.s = 0;
  }
  // yedi çift kol: iki paralel kol, komşu çiftlerin kolları göbekte kavisle birleşir
  const kol = (a, o, ry) => { // a: çiftin açısı, o: ±yarı aralık, ry: kesit bölme
    const ca = Math.cos(a), sa = Math.sin(a), n = L === 2 ? 7 : L === 1 ? 2 : 1, KES = L === 2 ? [[-1, -0.024], [-0.92, -0.004], [-0.55, 0], [0.55, 0], [0.92, -0.004], [1, -0.024]] : [[-1, -0.020], [-0.7, 0], [0.7, 0], [1, -0.020]];
    const nokta = (i, [u, dx]) => {
      const t = i / n, r = 0.050 + (RJ - 0.010 - 0.050) * t, w = 0.0112 + 0.0040 * Math.pow(1 - t, 3) + 0.0010 * t, of = o * (1 + 0.10 * t) + Math.sign(o) * 0.007 * Math.pow(1 - t, 4);
      const x = 0.052 + 0.026 * Math.pow(t, 1.6) - 0.010 * Math.exp(-(((t - 0.12) / 0.16) ** 2)) * 0.6 + dx, yy = of + u * w; return [x, ca * r - sa * yy, sa * r + ca * yy];
    };
    for (let i = 0; i < n; i++) for (let k = 0; k < KES.length - 1; k++) { if (L === 0 && k !== 1) continue; y.ayar(JANT, JM); y.dortgen(nokta(i, KES[k]), nokta(i + 1, KES[k]), nokta(i + 1, KES[k + 1]), nokta(i, KES[k + 1])); }
  };
  for (let i = 0; i < 7; i++) for (const s of [-1, 1]) kol(i / 7 * Math.PI * 2 + 0.10, s * 0.0210);
  // göbek tablası, dört bijon yuvası, orta kapak
  torna(L === 2 ? [[0.0, 0.0560], [0.036, 0.0565], [0.052, 0.0545], [0.066, 0.0500], [0.072, 0.0420], [0.074, 0.020]] : [[0, 0.056], [0.062, 0.052], [0.072, 0.03]], JANT, JM, [7, 10, 28][L]);
  for (let i = 0; i < 4 && L > 0; i++) {
    const a = i / 4 * Math.PI * 2 + 0.55, cy = Math.cos(a) * 0.047, cz = Math.sin(a) * 0.047;
    y.ayar('#1a1b1e', M.JANT_KOYU); y.geo(new THREE.CircleGeometry(0.0118, L === 2 ? 16 : 6).rotateY(Math.PI / 2).translate(0.0566, cy, cz));
    if (L === 2) { y.ayar('#c3c6ca', M.KROM); y.geo(new THREE.CylinderGeometry(0.0070, 0.0082, 0.010, 6).rotateZ(-Math.PI / 2).translate(0.0600, cy, cz)); }
  }
  y.ayar('#17181b', M.PARLAK_SIYAH); y.geo(new THREE.CylinderGeometry(0.0255, 0.0275, 0.008, [6, 10, 28][L]).rotateZ(-Math.PI / 2).translate(0.060, 0, 0));
  if (L === 2) { y.ayar(KROM_R, M.KROM); isaret(y, new THREE.Matrix4().makeRotationY(Math.PI / 2).setPosition(0.0642, 0, 0), 0.0185, 0.0012); }
  return y;
}

// Çift doruk işareti (oyunun uydurma amblemi): büyük ve küçük doruk, altlarından geçen yol. w: yarı en
function isaret(y, mat, w, kal) {
  const doruk = new THREE.Shape([[-1, -0.50], [-0.38, 0.60], [0.0, -0.02], [0.30, 0.34], [1, -0.50], [0.66, -0.50], [0.29, -0.04], [0.03, -0.36], [-0.38, 0.16], [-0.70, -0.50]].map(([a, b]) => new THREE.Vector2(a * w, b * w)));
  y.geo(new THREE.ExtrudeGeometry(doruk, { depth: kal, bevelEnabled: false }), mat);
  const yol = new THREE.Shape([[-0.46, -0.50], [-0.30, -0.50], [0.02, -0.52], [0.36, -0.50], [0.46, -0.50], [0.02, -0.62]].map(([a, b]) => new THREE.Vector2(a * w, b * w)));
  y.geo(new THREE.ExtrudeGeometry(yol, { depth: kal, bevelEnabled: false }), mat.clone());
}

// ---------------------------------------------------------------------------------------------
// Bölgeler (metre). Yan: (z, y); ön/arka yüz: (|x|, y); far ve sis: (z − x, y); stop: (−z − x, y); ön cam: (|x|, z*)
// ---------------------------------------------------------------------------------------------
const ONK = (p) => [p[2] - p[0], p[1]], ARK = (p) => [-p[2] - p[0], p[1]], yanMi = (p) => p[0] > 0.5, onMu = (p) => p[2] > 1.25, arkaMi = (p) => p[2] < -1.4;
const B = {
  camSiyah: () => bolge([[1.122, 0.934, 0.008], [0.850, 0.950, 1], [0.600, 0.985, 1], [-0.020, 1.038, 1], [-0.2715, 1.062], [-0.696, 1.098], [-1.155, 1.139, 0.3], [-1.530, 1.240, 0.10], [-1.618, 1.300, 0.10], [-1.590, 1.538, 0.05], [-1.128, 1.565, 1], [-0.696, 1.577, 1], [-0.290, 1.570, 1], [0.0, 1.543, 1], [0.250, 1.488, 1], [0.520, 1.364, 1], [0.682, 1.265, 1], [0.850, 1.153, 1]], YAN, { kosul: yanMi }),
  camOn: () => bolge([[-0.176, 1.476, 0.02], [0.0, 1.467, 1], [0.142, 1.450, 1], [0.250, 1.418, 1], [0.385, 1.351, 1], [0.492, 1.284, 0.012], [0.536, 0.999, 0.012], [0.331, 1.004], [0.142, 1.031], [-0.040, 1.088, 0.1], [-0.148, 1.150, 0.04]], YAN, { kosul: yanMi }),
  kelebek: () => bolge([[0.520, 1.262, 0.010], [0.700, 1.140, 0.02], [0.742, 1.000, 0.02], [0.562, 0.999, 0.010]], YAN, { kosul: yanMi }),
  camSurgu: () => bolge([[-0.930, 1.488, 0.045], [-0.432, 1.498, 0.045], [-0.424, 1.140, 0.045], [-0.600, 1.148], [-0.918, 1.176, 0.055]], YAN, { kosul: yanMi }),
  camArkaYan: () => bolge([[-1.424, 1.468, 0.05], [-1.246, 1.476, 0.018], [-1.254, 1.224, 0.018], [-1.420, 1.282, 0.05]], YAN, { kosul: yanMi }),
  onCam: () => bolge([[-0.5, 1.262], [0, 1.262], [0.330, 1.250], [0.600, 1.224], [0.694, 1.180, 0.035], [0.650, 0.512, 0.045], [0.450, 0.504], [0, 0.500], [-0.5, 0.500]], (p) => [p[0], camEz(p[0], p[2])], { kosul: (p) => p[1] > 1.0 && p[2] > 0.3 }),
  far: () => bolge([[0.700, 0.889, 0.006], [0.748, 0.911, 0.012], [0.921, 0.896], [1.178, 0.861], [1.430, 0.828, 0.05], [1.490, 0.800, 0.025], [1.420, 0.732, 0.02], [1.387, 0.721, 0.02], [1.228, 0.730], [1.024, 0.748], [0.835, 0.766, 0.01]], ONK, { kosul: (p) => onMu(p) && p[0] > 0.3 }),
  farIc: () => bolge([[0.832, 0.868, 0.018], [1.070, 0.843, 1], [1.250, 0.806, 1], [1.352, 0.768, 0.02], [1.330, 0.7395, 0.02], [1.200, 0.7415, 1], [1.020, 0.758, 1], [0.866, 0.779, 0.02]], ONK, { kosul: (p) => onMu(p) && p[0] > 0.3 }),
  farKas: () => bolge([[0.80, 0.99], [0.905, 0.891], [1.10, 0.858, 1], [1.280, 0.819, 1], [1.385, 0.778, 1], [1.402, 0.745, 1], [1.385, 0.700], [1.60, 0.70], [1.60, 0.99]], ONK),
  izgara: () => bolge([[-0.3, 0.791], [0, 0.791], [0.160, 0.790, 1], [0.285, 0.786, 1], [0.385, 0.757, 1], [0.440, 0.698, 1], [0.470, 0.652, 1], [0.436, 0.612, 1], [0.380, 0.594, 1], [0.240, 0.593, 1], [0, 0.593], [-0.3, 0.593]], YUZ, { kosul: onMu }),
  altIzgara: () => bolge([[-0.3, 0.425], [0.250, 0.424], [0.424, 0.417, 0.008], [0.402, 0.352, 1], [0.356, 0.302, 1], [0.250, 0.299, 1], [-0.3, 0.299]], YUZ, { kosul: onMu }),
  sis: () => bolge([[0.940, 0.413, 0.008], [1.185, 0.419, 1], [1.340, 0.412, 1], [1.460, 0.386, 1], [1.525, 0.342, 1], [1.566, 0.297, 0.012], [1.411, 0.290], [1.205, 0.291, 1], [1.085, 0.306, 1], [1.005, 0.352, 1]], ONK, { kosul: onMu }),
  stop: () => bolge([[0.976, 1.180, 0.006], [1.125, 1.180, 0.012], [1.246, 1.060, 0.016], [1.262, 0.908, 0.016], [1.184, 0.826, 0.012], [0.988, 0.822, 0.008]], ARK, { kosul: arkaMi }),
  stopOrta: () => bolge([[1.40, 1.040], [1.012, 1.042, 0.006], [1.016, 0.950, 0.006], [1.042, 0.924, 0.006], [1.40, 0.917]], ARK, { kosul: arkaMi }),
  arkaCam: () => bolge([[-0.3, 1.632], [0, 1.632], [0.350, 1.629], [0.602, 1.618, 0.02], [0.673, 1.312, 0.012], [0.532, 1.150, 0.05], [0.260, 1.142], [0, 1.139], [-0.3, 1.139]], YUZ, { kosul: arkaMi }),
  tutamak: () => bolge([[-0.3, 0.848], [0.284, 0.846, 0.012], [0.338, 0.838, 0.012], [0.398, 0.764, 0.004], [0, 0.762], [-0.3, 0.762]], YUZ, { kosul: arkaMi }),
  yuva: () => bolge([[-0.3, 0.7595], [0.3965, 0.7595, 0.004], [0.345, 0.622, 0.05], [0.292, 0.578, 0.03], [0, 0.576], [-0.3, 0.576]], YUZ, { kosul: arkaMi }),
  reflektor: () => bolge([[0.462, 0.403, 0.006], [0.580, 0.403, 0.006], [0.580, 0.361, 0.006], [0.462, 0.361, 0.006]], YUZ, { kosul: arkaMi }),
  cita: () => bolge([[-0.775, 0.573, 0.008], [0.655, 0.4795], [0.742, 0.4735, 0.030], [0.735, 0.4165, 0.026], [-0.2715, 0.456], [-0.600, 0.496], [-0.750, 0.524, 0.02]], YAN, { kosul: yanMi }),
};

// ---------------------------------------------------------------------------------------------
export function ailevanOlustur(sec = {}, bilgi = null) {
  const mobil = !!sec.mobil, sade = sec.ic === false, dis = !!sec.dis, opak = sade || dis;
  const L = sade ? (mobil ? 0 : 1) : (mobil ? 1 : 2), az = L < 2, ince = [0.05, 0.026, 0.011][L];
  const renk = sec.renk ?? bilgi?.varsayilanRenk ?? '#eef0f1', plakaYazi = sec.plaka ?? bilgi?.varsayilanPlaka ?? '04 AV 014';
  const plakaMalz = typeof sec.plakaMalzemesi === 'function' ? sec.plakaMalzemesi : plakaYedekMalzeme;
  const grup = new THREE.Group(); grup.rotation.order = 'YXZ'; grup.name = 'ailevan';

  const lamba = lambaMalzemesiKur(), uSabit = { value: new THREE.Vector2(1.5, 1.0) };
  const boyaM = sade && mobil ? new THREE.MeshStandardMaterial({ color: C(renk), metalness: 0.05, roughness: 0.36 })
    : new THREE.MeshPhysicalMaterial({ color: C(renk), metalness: 0.06, roughness: 0.34, clearcoat: 0.9, clearcoatRoughness: 0.05 });
  boyaM.onBeforeCompile = yerYansimasi; boyaM.customProgramCacheKey = () => 'agrida-hatch-boya-v1';
  const ayrM = ayrintiMalzemesi(lamba.uL, uSabit);
  const camM = opak && az ? null : new THREE.MeshPhysicalMaterial({ vertexColors: true, transparent: true, roughness: 0.02, metalness: 0.0, depthWrite: false, side: THREE.DoubleSide });
  if (camM) { camM.userData.outlineParameters = { visible: false }; camM.onBeforeCompile = yerYansimasi; camM.customProgramCacheKey = () => 'agrida-hatch-cam-v1'; }

  const boya = new Yigin(), ayr = new Yigin(), cam = []; ayr.ince = !az; boya.ayar('#ffffff', [0, 0]);
  const camEkle = (p, n, rgba) => cam.push({ p, n, c: rgba });
  // Pencere camı: iç mekân yokken opak koyu cam; ofset: camın sacdan içerideliği
  const pencere = (parca, rgba, ofset = 0) => { if (opak) { ayr.ayar('#12171b', M.LENS); yaz(ayr, parca, { ofset }); } else camYaz(camEkle, parca, rgba, { ofset }); };

  // ============================ 1) YÜZEY VE KIRIKLAR ============================
  const DUZ = sade ? (mobil ? [0.005, 22] : [0.005, 16]) : mobil ? [0.0012, 4] : [0.0006, 2.5], g = new Sac(normal, { tol: DUZ[0], aci: DUZ[1] });
  govdeKur(g, [[9, 14, 8], [16, 26, 14], [34, 72, 30]][L], [10, 32, 54][L], [4, 7, 16][L]);
  const yanOtur = (p, t) => (t === 0 && Math.abs(p[2]) < 1.98 && p[1] < 1.2 ? [kabukX(p[2], p[1]), p[1], p[2]] : null);
  if (L > 0) for (const km of KEMER) for (const d of L === 2 ? [0.150, 0.127, 0.103, 0.080] : [0.150, 0.090]) g.kirik((p) => (p[0] < 0.5 ? 1 : Math.hypot(p[2] - km.zw, Math.max(0, p[1] - km.yc)) - km.r - d), yanOtur, L === 2 ? 0.032 : 0.06);
  if (L === 2) g.kirik((p) => (p[2] < 1.6 ? 1 : p[2] - 1.901 + 0.29 * p[0] * p[0]), (p, t) => (t === 1 ? [p[0], ustY(p[0], p[2]), p[2]] : null), 0.03); // kaputun ön çizgisi

  g.sadele(); // kesimlerden önce bir kez: sonraki adımlar az üçgenle hızlı koşar

  // ============================ 2) KEMERLER VE ALT ============================
  for (const km of KEMER) {
    const k = g.kes((p) => (p[0] < 0.45 ? 1 : p[1] > km.yc ? Math.hypot(p[2] - km.zw, p[1] - km.yc) - km.r : Math.abs(p[2] - km.zw) - km.r), az ? 0.05 : 0.016);
    boya.ayar('#ffffff', [0, 0]); yaz(boya, k.duvar(0, -0.012, { yon: [1, 0, 0] }));
    ayr.ayar('#0e0f10', M.DOKULU); yaz(ayr, k.duvar(-0.012, -0.05, { yon: [1, 0, 0] }));
    const n = [8, 12, 28][L], P = [], ic = [];
    for (let i = 0; i <= n; i++) { const a = -1.80 + i / n * 3.6, z = km.zw + Math.sin(a) * (km.r + 0.004), y = Math.max(0.17, km.yc + Math.cos(a) * (km.r + 0.004)); P.push([z, y, -Math.sin(a), -Math.cos(a)]); }
    const uc = [];
    for (let i = 0; i < n; i++) { const [z0, y0, a0, b0] = P[i], [z1, y1, a1, b1] = P[i + 1], x0 = km.xi, x1 = Math.max(x0 + 0.05, kabukX(Math.max(-1.62, Math.min(1.60, (z0 + z1) / 2)), Math.max(0.29, (y0 + y1) / 2)) - 0.040); uc.push({ p: [[x0, y0, z0], [x1, y0, z0], [x1, y1, z1]], n: [[0, b0, a0], [0, b0, a0], [0, b1, a1]] }, { p: [[x0, y0, z0], [x1, y1, z1], [x0, y1, z1]], n: [[0, b0, a0], [0, b1, a1], [0, b1, a1]] }); ic.push({ p: [[x0, 0.25, km.zw], [x0, y0, z0], [x0, y1, z1]], n: [[1, 0, 0], [1, 0, 0], [1, 0, 0]] }); }
    ayr.ayar('#0b0c0d', M.DOKULU); yaz(ayr, uc); yaz(ayr, ic);
  }
  { // taban, tampon altları, eşik
    ayr.ayar('#0c0d0e', M.DOKULU);
    const alt = (z0, z1, x0, x1, y0, y1) => { ayr.dortgen([-x0, y0, z0], [-x1, y1, z1], [x1, y1, z1], [x0, y0, z0]); ayr.dortgen([x0, y0 + 0.004, z0], [x1, y1 + 0.004, z1], [-x1, y1 + 0.004, z1], [-x0, y0 + 0.004, z0]); }; // iki yüz: kemer aralığından bakınca zemin görünmesin
    alt(1.98, 1.56, 0.36, 0.80, 0.212, 0.200); alt(1.56, 0.93, 0.56, 0.56, 0.200, 0.200); alt(0.93, -0.90, 0.80, 0.80, 0.200, 0.200); alt(-0.90, -1.59, 0.56, 0.56, 0.200, 0.240); alt(-1.59, -2.05, 0.82, 0.52, 0.285, 0.285);
    ayr.dortgen([-0.7, 0.2, 1.05], [0.7, 0.2, 1.05], [0.7, 0.9, 1.05], [-0.7, 0.9, 1.05], [0, 0, 1]); // motor bölmesi
    const n = [2, 4, 16][L], KES = [[0.002, 0.283], [0.004, 0.272], [-0.004, 0.236], [-0.030, 0.222], [-0.12, 0.205]], P = (i, [d, y]) => { const z = 0.935 - 1.80 * i / n; return [kabukX(z, 0.285) + d, y, z]; }, uc = [];
    for (let i = 0; i < n; i++) for (let k = 0; k < KES.length - 1; k++) { const a = P(i, KES[k]), b = P(i + 1, KES[k]), c = P(i + 1, KES[k + 1]), d = P(i, KES[k + 1]), nn = [0.93, [0.1, -0.25, -0.5, -0.95][k], 0].map((q, _, h) => q / Math.hypot(h[0], h[1])); uc.push({ p: [a, d, c], n: [nn, nn, nn] }, { p: [a, c, b], n: [nn, nn, nn] }); }
    ayr.ayar('#141518', M.PLASTIK); yaz(ayr, uc);
  }

  // ============================ 3) CAMLAR ============================
  const onF = B.onCam(), onCam = g.kes(onF, ince);
  { // ön cam: altta siyah plastik ızgara (cowl), kenarda seramik bant, ortada cam
    const cowl = onCam.kes((p) => 1.196 - camEz(p[0], p[2]), ince); ayr.ayar('#101113', M.DOKULU); yaz(ayr, cowl);
    const orta = onCam.kes((p) => onF(p) + 0.026, ince); ayr.ayar('#07080a', SIYAH_CAM); yaz(ayr, onCam); pencere(orta, [0.06, 0.075, 0.08, 0.26]);
  }
  const siyahF = B.camSiyah(), siyah = g.kes(siyahF, ince), KOYU = [0.035, 0.042, 0.046, 0.55];
  {
    const c1 = siyah.kes(B.camOn(), ince), c2 = siyah.kes(B.kelebek(), ince), c3 = siyah.kes(B.camSurgu(), ince), c4 = siyah.kes(B.camArkaYan(), ince);
    ayr.ayar('#0a0b0d', SIYAH_CAM); yaz(ayr, siyah);
    ayr.ayar('#0b0c0d', M.DOKULU); if (!az) for (const c of [c1, c2]) yaz(ayr, c.duvar(0, -0.007));
    pencere(c1, [0.05, 0.062, 0.066, 0.30], az ? 0 : -0.007); pencere(c2, [0.05, 0.062, 0.066, 0.30], az ? 0 : -0.007); pencere(c3, KOYU); pencere(c4, KOYU);
  }
  const arkaF = B.arkaCam(), arkaC = g.kes(arkaF, ince);
  {
    const orta = arkaC.kes((p) => arkaF(p) + (p[1] > 1.45 ? 0.030 : 0.036), ince); ayr.ayar('#07080a', SIYAH_CAM); yaz(ayr, arkaC); pencere(orta, KOYU);
  }

  // ============================ 4) FARLAR ============================
  const farNoktalari = [], stopNoktalari = [];
  {
    const f = B.far(), bos = g.kes(f, ince); ayr.ayar('#060708', M.SIYAH);
    const far = bos.kes((p) => f(p) + (az ? 0.004 : 0.0045), ince); yaz(ayr, bos, { ofset: -0.002 }); // gövdeyle far arası koyu aralık
    const kas = far.kes(B.farKas(), ince); ayr.ayar('#08090b', SIYAH_CAM); yaz(ayr, kas); // üstteki siyah kaş
    // Yansıtıcı: çerçeve (krom levha) ve içinde tek geniş, fasetli çanak
    const yuz = (q, y, d) => { let x = 0.6; for (let i = 0; i < 24; i++) { const z = q + x, xx = kabukX(z, y); x += (xx - x) * 0.4; } const p = [x, y, q + x], n = normal(p, 0); return p.map((v, i) => v + n[i] * d); };
    const ds = az ? 0.004 : 0.010, icF = B.farIc(), icB = far.kes(icF, ince, { delme: true });
    { const k = new Sac(normal, g); k.uc = far.uc; k.kes(icF, ince); ayr.ayar('#c9ced4', [0.17, 0.94]); yaz(ayr, k.kaydir(-ds)); }
    if (az) { ayr.ayar('#b4bbc3', M.REFLEKTOR, K.FAR); yaz(ayr, icB.kaydir(-ds - 0.014)); } // telefonda çanağın arkası boş görünmesin
    ayr.ayar('#7d848c', [0.24, 0.9]); yaz(ayr, far.duvar(0, -ds)); if (!az) { ayr.ayar('#9aa1a9', [0.2, 0.92]); yaz(ayr, icB.duvar(-ds, -ds - 0.012)); }
    {
      const nq = [4, 7, 17][L], ny = [1, 2, 5][L], q0 = 0.836, q1 = 1.352, sin = (q, yon) => { let a = 0.803 - 0.13 * (q - 1.05), b = a + yon * 0.09; if (icF.uv(q, a) > 0) return a; for (let i = 0; i < 18; i++) { const m = (a + b) / 2; if (icF.uv(q, m) < 0) a = m; else b = m; } return a; };
      const P = (i, j) => { const u = i / nq, v = j / ny, q = q0 + (q1 - q0) * u, a = sin(q, -1), b = sin(q, 1), y = a + (b - a) * v, c = (1 - Math.pow(Math.abs(2 * u - 1), 2.4)) * (1 - 0.92 * Math.pow(Math.abs(2 * v - 1), 2.0)); return yuz(q, y, -ds - 0.002 - (az ? 0.012 : 0.046) * c); };
      ayr.ayar('#e6ebf0', M.REFLEKTOR, K.FAR); const uc = [];
      for (let i = 0; i < nq; i++) for (let j = 0; j < ny; j++) {
        const a = P(i, j), b = P(i + 1, j), c = P(i + 1, j + 1), e = P(i, j + 1), u = c.map((q, k) => q - a[k]), v = e.map((q, k) => q - b[k]); let n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]; const l = Math.hypot(...n) || 1, yon = n[2] < 0 ? -1 : 1; n = n.map((q) => q / l * yon);
        const eg = az ? 0 : 0.20, tx = ((i * 7 + j * 3) % 5 - 2) / 2 * eg, ty = ((i * 3 + j * 5) % 4 - 1.5) / 1.5 * eg; n = [n[0] + tx, n[1] + ty, n[2]]; const l2 = Math.hypot(...n); n = n.map((q) => q / l2); // her faset başka yöne bakar
        uc.push(...(yon > 0 ? [{ p: [a, b, c], n: [n, n, n] }, { p: [a, c, e], n: [n, n, n] }] : [{ p: [a, c, b], n: [n, n, n] }, { p: [a, e, c], n: [n, n, n] }]));
      }
      yaz(ayr, uc);
    }
    for (const [q, y, r] of [[1.030, 0.808, 0.0135], [1.235, 0.776, 0.0095]]) { // ampuller: siyah tepe, cam gövde
      const a = yuz(q, y, -ds - (az ? 0.012 : 0.040)), b = [a[0] + 0.012, a[1], a[2] + (az ? 0.008 : 0.034)];
      for (const s of [1, -1]) { const A = [s * a[0], a[1], a[2]], Bb = [s * b[0], b[1], b[2]]; ayr.ayar('#eef3f8', M.LENS, K.FAR); ayr.boru(A, Bb, r, az ? 5 : 16, r * 0.86); if (!az) { ayr.ayar('#b9bfc6', M.KROM); ayr.geo(new THREE.SphereGeometry(r * 0.9, 14, 8).translate(...Bb)); ayr.ayar('#8b9199', M.KROM); ayr.geo(new THREE.TorusGeometry(r * 1.7, r * 0.22, 6, 24), yonMat(A, [s * 0.33, 0, 0.94])); } if (r > 0.01) farNoktalari.push({ x: s * a[0], y: a[1], z: a[2] + 0.06 }); }
    }
    { // sinyal ampulü (dış üst köşe) ve iç uçtaki krom yivler
      const p = yuz(0.792, 0.858, -ds); for (const s of [1, -1]) { ayr.ayar('#c97a35', M.LENS, s > 0 ? K.SOL : K.SAG); ayr.geo(new THREE.SphereGeometry(0.0105, az ? 6 : 14, az ? 4 : 10).scale(0.8, 1, 1.1).translate(s * p[0], p[1], p[2])); }
      if (L === 2) for (const q of [1.362, 1.374, 1.386]) { const k = (q - 1.362) * 0.4, a = yuz(q - 0.016, 0.7365, -0.006), b = yuz(q, 0.752, -0.006), c = yuz(q - 0.004, 0.768 - k, -0.006), e = yuz(q - 0.030, 0.784 - k, -0.006); for (const s of [1, -1]) { ayr.ayar('#d7dce1', M.KROM); const m = (p) => [s * p[0], p[1], p[2]]; for (const [x, y] of [[a, b], [b, c], [c, e]]) ayr.boru(m(x), m(y), 0.0019, 6); } }
    }
    if (camM) camYaz(camEkle, far, [0.86, 0.90, 0.95, 0.13]);
  }

  // ============================ 5) IZGARA, ALT IZGARA, SİS ============================
  const enBoy = (F, y) => { let lo = 0, hi = 0.6; for (let i = 0; i < 22; i++) { const m = (lo + hi) / 2; if (F.uv(m, y) < 0) lo = m; else hi = m; } return lo; };
  const kanat = (F, y0, kes, renkK, m) => { // ızgara kanadı: kesit [dz, dy] burnun kavsini izler
    const n = [2, 6, 22][L], uc = [], X = kes.map(([, dy]) => enBoy(F, y0 + dy) + 0.004), P = (i, k) => { const x = X[k] * i / n; return [x, y0 + kes[k][1], kabukZ(true, x, y0) + kes[k][0]]; };
    for (let i = 0; i < n; i++) for (let k = 0; k < kes.length - 1; k++) { const a = P(i, k), b = P(i + 1, k), c = P(i + 1, k + 1), d = P(i, k + 1), dy = kes[k + 1][1] - kes[k][1], dz = kes[k + 1][0] - kes[k][0], l = Math.hypot(dy, dz), nn = [0, -dz / l, dy / l]; uc.push({ p: [a, b, c], n: [nn, nn, nn] }, { p: [a, c, d], n: [nn, nn, nn] }); }
    ayr.ayar(renkK, m); yaz(ayr, uc);
  };
  {
    const F = B.izgara(), cer = g.kes((p) => F(p) - 0.0075, ince), p = cer.kes(F, ince), D = az ? 0.02 : 0.055; ayr.ayar('#0c0d0f', M.PARLAK_SIYAH); yaz(ayr, cer); ayr.ayar('#0b0c0e', M.PARLAK_SIYAH); yaz(ayr, p.duvar(0, -D, { yon: [0, 0, 1] })); ayr.ayar('#060708', M.DOKULU); yaz(ayr, p.kaydir(-D, [0, 0, 1]));
    for (const y of [0.745, 0.7075, 0.6705, 0.6335]) {
      if (L > 0) { kanat(F, y, [[-0.040, -0.006], [-0.010, -0.0045]], '#0e0f11', M.PLASTIK); kanat(F, y, [[-0.0085, 0.0035], [-0.022, 0.018], [-0.050, 0.030]], '#2b2d31', [0.30, 0.35]); }
      kanat(F, y, [[-0.010, -0.0045], [-0.0065, -0.0020], [-0.0065, 0.0015], [-0.0085, 0.0035]], '#6f747b', M.SATEN);
    }
    const F2 = B.altIzgara(), cer2 = g.kes((p) => F2(p) - 0.004, ince), p2 = cer2.kes(F2, ince); ayr.ayar('#101113', M.PLASTIK); yaz(ayr, cer2); ayr.ayar('#0b0c0e', M.PLASTIK); yaz(ayr, p2.duvar(0, -D, { yon: [0, 0, 1] })); ayr.ayar('#060708', M.DOKULU); yaz(ayr, p2.kaydir(-D, [0, 0, 1]));
    for (const y of [0.3830, 0.3440]) { if (L > 0) { kanat(F2, y, [[-0.040, -0.006], [-0.010, -0.0045]], '#0e0f11', M.PLASTIK); kanat(F2, y, [[-0.0085, 0.0035], [-0.022, 0.018], [-0.050, 0.030]], '#232528', [0.36, 0.25]); } kanat(F2, y, [[-0.010, -0.0045], [-0.0065, -0.0020], [-0.0065, 0.0015], [-0.0085, 0.0035]], '#6f747b', M.SATEN); }
    // sis farı yuvası: koyu plastik, yatay oluklar, yuvarlak lamba
    const F3 = B.sis(), p3 = g.kes(F3, ince), d3 = az ? 0.014 : 0.030, taban = p3.kaydir(-d3); ayr.ayar('#1b1c1f', M.PLASTIK); yaz(ayr, p3.duvar(0, -d3)); ayr.ayar('#202226', M.PLASTIK); yaz(ayr, taban);
    const cx = 0.672, cy = 0.354, cz = kabukZ(true, cx, cy) - 0.027, e = new THREE.Vector3(0.40, 0, 0.92).normalize();
    for (const s of [1, -1]) {
      const m = new THREE.Matrix4().compose(new THREE.Vector3(s * cx, cy, cz), new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), new THREE.Vector3(s * e.x, 0, e.z)), new THREE.Vector3(1, 1, 1));
      const don = (prof, renkC, mm, kn = K.YOK) => { ayr.ayar(renkC, mm, kn); ayr.geo(new THREE.LatheGeometry(prof.map(([a, b]) => new THREE.Vector2(a, b)), [6, 10, 32][L]).rotateX(Math.PI / 2), m.clone()); };
      don([[0.046, -0.03], [0.045, 0.004], [0.041, 0.015], [0.036, 0.016], [0.030, 0.006]], '#c5c9ce', M.KROM); don([[0.030, 0.004], [0.022, 0.0095], [0.010, 0.0125], [0, 0.0130]], '#aeb8c1', [0.08, 0.75], K.FAR); if (L === 2) don([[0.022, 0.0105], [0.020, 0.0118], [0.018, 0.0112]], '#5a626b', M.LENS);
    }
    if (L === 2) { ayr.ayar('#2b2d31', M.PLASTIK); for (const y of [0.322, 0.354, 0.386]) { const P = [], N = []; for (let i = 0; i <= 14; i++) { const x = 0.52 + (0.735 - 0.52) * i / 14, p = [x, y, kabukZ(true, x, y)]; if (F3(p) > -0.012 || Math.abs(x - cx) < 0.050) { if (P.length > 1) serit2(ayr, P, N, 0.006, -d3 + 0.0005, 0.004); P.length = N.length = 0; continue; } const n = normal(p, 0); P.push(p); N.push(n); } if (P.length > 1) serit2(ayr, P, N, 0.006, -d3 + 0.0005, 0.004); } }
  }

  // ============================ 6) ARKA: stoplar, plaka yuvası, reflektör ============================
  {
    const f = B.stop(), bos = g.kes(f, ince), S = bos.kes((p) => f(p) + 0.0085, ince); ayr.ayar('#070809', SIYAH_CAM); yaz(ayr, bos); if (!az) { ayr.ayar('#3b0508', M.LENS); yaz(ayr, S.duvar(0, 0.006, { disa: true })); }
    const ofset = az ? 0.002 : 0.006, orta = S.kes(B.stopOrta(), ince), ust = S.kes((p) => 0.985 - p[1], ince), ustB = orta.kes((p) => 0.982 - p[1], ince); // S: alt kırmızı, ust: üst kırmızı ve dış şerit, ustB: sinyal, orta: geri vites
    const KIR = '#a80f1a', KIR2 = '#c81a26'; ayr.ayar(KIR, [0.07, 0.10], K.STOP);
    for (const [par, y0, y1] of [[ust, 1.064, 1.156], [S, 0.842, 0.905]]) { if (!az) { const orta2 = par.kes((p) => Math.max(f(p) + 0.026, y0 - p[1], p[1] - y1), ince); ayr.ayar(KIR2, [0.07, 0.12], K.STOP); yaz(ayr, orta2, { ofset }); ayr.ayar(KIR, [0.07, 0.10], K.STOP); } yaz(ayr, par, { ofset }); } // ortası ampulün önünde daha açık
    for (const s of [1, -1]) { ayr.ayar('#dedbd6', [0.08, 0.40], s > 0 ? K.SOL : K.SAG); yaz(ayr, ustB, { ofset, yan: s }); ayr.ayar('#e8e6e2', [0.08, 0.40], K.GERI); yaz(ayr, orta, { ofset, yan: s }); }
    if (L === 2) { // merceğin içindeki prizma yivleri: ince, zemine yakın renkte
      const nok = (q, y) => { let x = 0.7; for (let i = 0; i < 24; i++) x += (kabukX(-q - x, y) - x) * 0.4; return [x, y, -q - x]; }, oF = B.stopOrta(), yiv = (L_, kos, renkY) => { ayr.ayar(renkY, M.LENS); const P = [], N = []; for (const [q, y] of L_) { const p = nok(q, y); if (!kos(p)) continue; P.push(p); N.push(normal(p, 0)); } if (P.length > 1) serit2(ayr, P, N, 0.0013, ofset + 0.0004); };
      for (let i = 0; i < 26; i++) { const y = 0.838 + i * 0.0130, h = Array.from({ length: 13 }, (_, k) => [0.985 + 0.27 * k / 12, y]); yiv(h, (p) => oF(p) < -0.004 && f(p) < -0.010, '#bdb9b3'); yiv(h, (p) => oF(p) > 0.004 && f(p) < -0.012, '#8f0c15'); }
      for (let i = 0; i < 16; i++) yiv([0.930, 0.968, 1.005, 1.036].map((y) => [1.026 + i * 0.0145, y]), (p) => oF(p) < -0.004 && f(p) < -0.010, '#c2beb8');
    }
    for (const s of [1, -1]) stopNoktalari.push({ x: s * 0.70, y: 1.0, z: -1.86 });
    // tutamak çıkıntısı ve plaka yuvası (boyalı)
    const t = g.kes(B.tutamak(), ince), dt = az ? 0.006 : 0.014; boya.ayar('#ffffff', [0, 0]); yaz(boya, t.kaydir(dt, [0, 0, -1])); yaz(boya, t.duvar(0, dt, { yon: [0, 0, -1], disa: true }));
    const yv = g.kes(B.yuva(), ince), dy = az ? 0.022 : 0.026; yaz(boya, yv.kaydir(-dy, [0, 0, -1])); yaz(boya, yv.duvar(dt * 0, -dy, { yon: [0, 0, -1] }));
    ayr.ayar('#0b0c0d', M.SIYAH); ayr.kutu(-0.36, 0.36, 0.7595, 0.7625, kabukZ(false, 0, 0.76) - dt + 0.001, kabukZ(false, 0.3, 0.76) + 0.03); // tutamağın altı
    const rf = g.kes(B.reflektor(), ince); ayr.ayar('#9d0f17', M.LENS); yaz(ayr, rf, { ofset: 0.0015 }); ayr.ayar('#0a0a0b', M.SIYAH); if (!az) yaz(ayr, rf.duvar(0, 0.0015, { disa: true }));
    if (L === 2) for (const x of [0.20, 0.635]) { const h = [x, 0.386, kabukZ(false, x, 0.386)], n = normal(h, 0); for (const s of [1, -1]) { boya.ayar('#ffffff', [0, 0]); halka(ayr, [s * h[0], h[1], h[2]], [s * n[0], n[1], n[2]], 0.0115, 0.0016); } } // park algılayıcı
  }
  // yan koruma çıtası: sacdan 7 mm kabartma, gövde renginde
  if (L > 0) { const c = g.kes(B.cita(), ince), h = az ? 0.005 : 0.0075; boya.ayar('#ffffff', [0, 0]); yaz(boya, c.kaydir(h)); yaz(boya, c.duvar(0, h, { disa: true })); }

  // kalan sac: boya
  boya.ayar('#ffffff', [0, 0]); yaz(boya, g);

  // ============================ 7) ÇİZGİLER, KOLLAR, KAPAK ============================
  const YN = (z, y) => [kabukX(z, y), y, z], YZ = (on) => (x, y) => [x, y, kabukZ(on, x, y)], US = (x, z) => [x, ustY(x, z), z];
  const ara = (nok, fn, tur = 0, gen = 0.0044, yan = 0) => { ayr.ayar('#08090a', M.SIYAH); cizgi(ayr, camHat(yumusakHat(nok, L === 2 ? 5 : 2), fn, tur, L, 0.03), gen, az ? 0.0030 : 0.0014, false, 0, yan); };
  if (L > 0) {
    ara([[-0.290, 1.600], [-0.2895, 1.569], [-0.2715, 1.062], [-0.2715, 0.284]], YN);                                                  // ön / sürgü kapı arası
    ara([[-0.290, 1.600], [0.0, 1.598], [0.12, 1.576], [0.250, 1.541], [0.40, 1.478], [0.520, 1.414], [0.71, 1.294], [0.838, 1.196], [0.852, 1.160]], YN); // ön kapı üstü
    ara([[0.856, 0.946], [0.859, 0.80], [0.846, 0.60], [0.822, 0.42], [0.800, 0.284]], YN);                                             // ön kapı önü
    const yk = KEMER[1], arc = []; for (let q = 0; q <= 9; q++) { const a = 0.36 + (1.50 - 0.36) * q / 9; arc.push([yk.zw + Math.sin(a) * (yk.r + 0.055), yk.yc + Math.cos(a) * (yk.r + 0.055)]); }
    ara([[-0.292, 1.612], [-0.305, 1.640], [-0.335, 1.650], [-0.70, 1.661], [-1.075, 1.664], [-1.112, 1.652], [-1.124, 1.612], [-1.128, 1.565], [-1.140, 1.140], [-1.150, 0.960], [-1.150, 0.800], [-1.140, 0.755], ...arc, [-0.835, 0.284]], YN); // sürgü kapı
    // sürgü rayı: arka çamurlukta siyah oluk
    ayr.ayar('#08090a', M.PLASTIK); cizgi(ayr, camHat([[-1.153, 1.010], [-1.450, 1.021], [-1.715, 1.0315]], YN, 0, L, 0.05), 0.021, az ? 0.0050 : 0.0010);
    if (L === 2) { ayr.ayar('#2a2c30', M.PLASTIK); cizgi(ayr, camHat([[-1.155, 1.0045], [-1.450, 1.0155], [-1.713, 1.026]], YN, 0, L, 0.05), 0.0035, 0.0018); }
    // kaput: ön çizgi ve yan çizgi
    ara([[0, 1.901], [0.12, 1.899], [0.26, 1.884], [0.391, 1.857], [0.47, 1.837], [0.515, 1.822]], US, 1);
    ara([[1.470, 0.893], [1.416, 0.903], [1.375, 0.917], [1.338, 0.937], [1.285, 0.968], [1.238, 0.996], [1.185, 1.034]], YN);
    // ön tampon: far dibinden kemere ve plaka üstünden yana
    ara([[1.628, 0.762], [1.583, 0.717], [1.518, 0.681], [1.462, 0.645], [1.424, 0.604]], YN);
    ayr.ayar('#050607', M.SIYAH); { const P = [], N = []; const n = L === 2 ? 40 : 12; for (let i = 0; i <= n; i++) { const t = i / n, q = 2.055 - t * 1.37; let x = 0.5; const y = 0.5365 - 0.0025 * t - 0.062 * yumusak(0.72, 1.0, t) * yumusak(0.72, 1.0, t); if (t < 0.45) { x = 0.72 * t / 0.45 * 0.92; const p = [x, y, kabukZ(true, x, y)]; P.push(p); N.push(normal(p, 0)); continue; } const z = kabukZ(true, 0.6624, 0.535) - (kabukZ(true, 0.6624, 0.535) - 1.545) * (t - 0.45) / 0.55, p = YN(z, y); P.push(p); N.push(normal(p, 0)); } serit2(ayr, P, N, 0.0045, az ? 0.0030 : 0.0012); }
    // bagaj kapağı: camın köşesinden stopun içinden tampona
    ara([[0.612, 1.622], [0.652, 1.450], [0.6805, 1.312], [0.683, 1.215]], YZ(false)); { const k = az ? 0.016 : 0; ara([[0.690, 0.812], [0.708, 0.680], [0.712, 0.600], [0.694, 0.563 + k], [0.640, 0.551 + k], [0.30, 0.548 + k], [0, 0.548 + k]], YZ(false), 0, 0.0075); }
    ara([[-1.918, 0.533], [-1.850, 0.522], [-1.761, 0.490], [-1.690, 0.445], [-1.625, 0.400]], YN); // arka tampon yan çizgisi
    ara([[0, 1.6385], [0.35, 1.6355], [0.606, 1.6250]], YZ(false), 0, 0.004);
  }
  if (L > 0) { // yakıt kapağı (sol) ve yan sinyaller
    const P = [], N = [], n = L === 2 ? 36 : 12; for (let i = 0; i <= n; i++) { const a = i / n * Math.PI * 2, p = YN(-1.431 + Math.cos(a) * 0.074, 0.897 + Math.sin(a) * 0.074); P.push(p); N.push(normal(p, 0)); } ayr.ayar('#050607', M.SIYAH); ayr.serit(P, N, 0.0042, 0.0009);
    const p = YN(0.931, 0.764), nn = normal(p, 0); for (const s of [1, -1]) { ayr.ayar('#e8b27a', M.LENS, s > 0 ? K.SOL : K.SAG); disk(ayr, [s * p[0], p[1], p[2]], [s * nn[0], nn[1], nn[2]], 0.0125, 0.004, L); ayr.ayar('#1a1b1d', M.PLASTIK); halka(ayr, [s * p[0], p[1], p[2]], [s * nn[0], nn[1], nn[2]], 0.0135, 0.002); }
  }
  { // kapı kolları: sacda oval çukur, önünde gövde renginde kol
    for (const [zc, yc] of [[-0.083, 0.944], [-0.472, 0.978]]) {
      const n = L === 2 ? 20 : 6, m = L === 2 ? 8 : 2, uc = [];
      const P = (i, k) => { const u = -Math.cos(Math.PI * i / n), f = k / m * Math.PI, h = 0.0145 * Math.pow(Math.max(0, 1 - Math.pow(Math.abs(u), 7)), 0.5) + 0.0004, z = zc + u * 0.108, y = yc - 0.004 * u + Math.cos(f) * h; const x = kabukX(z, y), c = 0.010 + 0.022 * Math.pow(Math.max(0, 1 - u * u), 0.35); return [x + Math.sin(f) * c - 0.001, y, z]; };
      const nor = (i, k) => { const a = P(Math.max(0, i - 1), k), b = P(Math.min(n, i + 1), k), c = P(i, Math.max(0, k - 1)), d = P(i, Math.min(m, k + 1)), u = b.map((q, r) => q - a[r]), v = d.map((q, r) => q - c[r]), w = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], l = Math.hypot(...w) || 1, s = w[0] < 0 ? -1 : 1; return w.map((q) => q / l * s); };
      for (let i = 0; i < n; i++) for (let k = 0; k < m; k++) { const a = P(i, k), b = P(i + 1, k), c = P(i + 1, k + 1), d = P(i, k + 1), A = nor(i, k), Bb = nor(i + 1, k), Cc = nor(i + 1, k + 1), D = nor(i, k + 1); uc.push({ p: [a, b, c], n: [A, Bb, Cc] }, { p: [a, c, d], n: [A, Cc, D] }); }
      boya.ayar('#ffffff', [0, 0]); yaz(boya, uc.map((T) => { const [a, b, c] = T.p, x = (b[1] - a[1]) * (c[2] - a[2]) - (b[2] - a[2]) * (c[1] - a[1]); return x >= 0 ? T : { p: [a, c, b], n: [T.n[0], T.n[2], T.n[1]] }; }));
      if (L > 0) { cukur(boya, ayr, YN, zc, yc + 0.004, 0.074, 0.042, L); }
      if (L === 2 && zc > -0.2) { const p = P(3, m / 2); for (const s of [1, -1]) { ayr.ayar('#b9bdc2', M.KROM); ayr.geo(new THREE.CylinderGeometry(0.0075, 0.0075, 0.004, 14).rotateZ(Math.PI / 2).translate(s * (p[0] + 0.001), p[1], p[2])); } }
    }
  }

  // ============================ 8) AYNALAR, TAVAN RAYLARI, ANTEN, SİLECEKLER, AMBLEM ============================
  for (const s of [1, -1]) aynaKabugu(boya, ayr, s, L);
  if (!(sade && mobil)) for (const s of [1, -1]) { // gümüş boy ray, uçları siyah plastik
    const yol = [[-1.640, 1.700], [-1.600, 1.738], [-1.500, 1.752], [-1.405, 1.757], [-1.20, 1.764], [-0.90, 1.768], [-0.60, 1.765], [-0.35, 1.755], [-0.10, 1.728], [0.06, 1.692], [0.20, 1.652], [0.31, 1.612], [0.405, 1.566]];
    const xz = (z) => 0.600 + 0.020 * yumusak(0.0, 0.45, z), kes = (z) => (z > -0.26 ? 0.020 : z < -1.40 ? 0.024 : 0.0135);
    const n = az ? 2 : 7, Y = []; for (let i = 0; i < yol.length - 1; i++) for (let k = 0; k < n; k++) { const t = k / n, a = yol[Math.max(0, i - 1)], b = yol[i], c = yol[i + 1], d = yol[Math.min(yol.length - 1, i + 2)], kt = (q) => 0.5 * (2 * b[q] + (c[q] - a[q]) * t + (2 * a[q] - 5 * b[q] + 4 * c[q] - d[q]) * t * t + (3 * b[q] - a[q] - 3 * c[q] + d[q]) * t * t * t); Y.push([kt(0), kt(1)]); } Y.push(yol[yol.length - 1]);
    const nk = az ? 4 : 10, uc = [], kat = [];
    const H = (i) => { const [z, y] = Y[i], x = xz(z), b = ustY(x, z) - 0.004, ayak = z > -0.22 || z < -1.42, h = Math.max(0.006, ayak ? Math.min(y - b, 0.075) : 0.026), w = kes(z) * (0.55 + 0.45 * yumusak(0, 0.03, y - b)); return { z, x, ust: y, alt: ayak ? Math.max(b, y - h) : y - h, w }; };
    for (let i = 0; i < Y.length; i++) { const h = H(i), o = (h.ust + h.alt) / 2, yy = (h.ust - h.alt) / 2, R = []; for (let k = 0; k < nk; k++) { const a = (k + 0.5) / nk * Math.PI * 2, c = Math.cos(a), si = Math.sin(a), p = 0.5; R.push([s * (h.x + Math.sign(c) * Math.pow(Math.abs(c), p) * h.w * (si > 0 ? 0.86 : 1)), o + Math.sign(si) * Math.pow(Math.abs(si), p) * yy, h.z]); } kat.push(R); }
    for (let i = 0; i < kat.length - 1; i++) { const zo = (Y[i][0] + Y[i + 1][0]) / 2, gumus = zo > -1.405 && zo < -0.24; if (gumus) ayr.ayar('#c3c7cb', [0.26, 0.85]); else ayr.ayar('#1c1d20', [0.45, 0.05]);
      for (let k = 0; k < nk; k++) { const j = (k + 1) % nk, a = kat[i][k], b = kat[i][j], c = kat[i + 1][j], d = kat[i + 1][k], m = [s * xz(zo), (Y[i][1] + Y[i + 1][1]) / 2 - 0.02, zo], ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = d[0] - a[0], vy = d[1] - a[1], vz = d[2] - a[2]; let nn = [uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx]; const l = Math.hypot(...nn); if (l < 1e-10) continue; nn = nn.map((q) => q / l); const yon = nn[0] * (a[0] - m[0]) + nn[1] * (a[1] - m[1]) > 0; if (yon) ayr.dortgen(a, b, c, d, nn); else ayr.dortgen(a, d, c, b, nn.map((q) => -q)); } }
  }
  if (L > 0) { // anten (tavan önü, ortada), üst stop
    const y = ustY(0, 0.30); ayr.ayar('#131416', M.PLASTIK); ayr.geo(new THREE.SphereGeometry(0.020, az ? 6 : 16, az ? 4 : 10).scale(0.8, 0.75, 1.3).translate(0, y + 0.002, 0.305)); ayr.ayar('#0d0e10', M.SIYAH); ayr.boru([0, y + 0.008, 0.300], [0, y + 0.195, 0.115], 0.0032, 6, 0.0014);
    const zs = -1.772, ys = ustY(0, zs); ayr.ayar('#1a0c0d', M.PLASTIK); ayr.yKutu(0, ys + 0.004, zs, 0.150, 0.026, 0.052, 0.010, az ? 1 : 3); ayr.ayar('#a30f17', M.LENS, K.STOP); ayr.yKutu(0, ys + 0.006, zs - 0.006, 0.122, 0.017, 0.052, 0.006, az ? 1 : 3);
  }
  if (L > 0) { // silecekler: ikisi ön camın dibinde yatık, biri arkada
    const on = (x, ze, h) => { let z = ze; for (let i = 0; i < 8; i++) z = ze - (camEz(x, z) - z); const p = [x, ustY(x, z), z], n = normal([Math.abs(x), p[1], z], 1); if (x < 0) n[0] = -n[0]; return p.map((q, i) => q + n[i] * h); };
    ayr.ayar('#101113', M.SIYAH);
    for (const [xa, xb] of [[0.60, 0.02], [-0.06, -0.62]]) { const n = L === 2 ? 8 : 3; for (let i = 0; i < n; i++) { const t0 = i / n, t1 = (i + 1) / n; ayr.boru(on(xa + (xb - xa) * t0, 1.206 - 0.020 * t0, 0.011), on(xa + (xb - xa) * t1, 1.206 - 0.020 * t1, 0.011), 0.0055, az ? 4 : 7); } const k = on(xa, 1.226, 0.010); ayr.geo(new THREE.CylinderGeometry(0.013, 0.015, 0.020, az ? 6 : 14).translate(k[0], k[1], k[2])); }
    const ar = (x, y, d) => { const p = [Math.abs(x), y, kabukZ(false, x, y)], n = normal(p, 0); return [x + Math.sign(x || 1) * n[0] * d, y + n[1] * d, p[2] + n[2] * d]; }, k = ar(0.060, 1.196, 0.018);
    ayr.geo(new THREE.CylinderGeometry(0.018, 0.021, 0.034, az ? 8 : 18).rotateX(-Math.PI / 2).translate(k[0], k[1], k[2] + 0.004)); const n = az ? 2 : 7; for (let i = 0; i < n; i++) { const X = (t) => 0.060 - 0.52 * t, Yy = (t) => 1.198 - 0.018 * t; ayr.boru(ar(X(i / n), Yy(i / n), 0.024 - 0.010 * i / n), ar(X((i + 1) / n), Yy((i + 1) / n), 0.024 - 0.010 * (i + 1) / n), 0.0085 - 0.003 * i / n, az ? 4 : 8); }
  }
  { // çift doruk işareti: kaputun önünde ve arka camın altında
    const koy = (x, y, on, w) => { const p = [0, y, kabukZ(on, 0, y)], n = new THREE.Vector3(...normal([1e-5, y, p[2]], 0)); n.x = 0; n.normalize(); const u = new THREE.Vector3(on ? 1 : -1, 0, 0), v = new THREE.Vector3().crossVectors(n, u); ayr.ayar(KROM_R, M.KROM); isaret(ayr, new THREE.Matrix4().makeBasis(u, v, n).setPosition(0, p[1], p[2]), w, az ? 0.003 : 0.005); };
    if (L > 0) { koy(0, 0.834, true, 0.056); koy(0, 1.082, false, 0.056); }
  }
  if (L > 0) { ayr.ayar('#6d6a66', M.ALU_MAT); ayr.boru([0.46, 0.258, -1.70], [0.46, 0.240, -1.985], 0.020, az ? 6 : 16); ayr.ayar('#050505', M.SIYAH); ayr.geo(new THREE.CircleGeometry(0.0165, az ? 6 : 16).rotateY(Math.PI).translate(0.46, 0.240, -1.9858)); }

  // ============================ 9) PLAKALAR ============================
  const plakaYerleri = [{ x: 0, y: 0.4905, z: kabukZ(true, 0, 0.49) + 0.009, arka: false }, { x: 0, y: 0.676, z: kabukZ(false, 0, 0.676) + 0.014, arka: true }];
  ayr.ayar('#0b0c0d', M.SIYAH);
  for (const pl of plakaYerleri) { const d = pl.arka ? -1 : 1; for (const [w, h, a, b] of [[0.2635, 0.0585, 0.010, 0.0015], [0.17, 0.045, 0.030, 0.009]]) ayr.kutu(-w, w, pl.y - h, pl.y + h, Math.min(pl.z - d * a, pl.z - d * b), Math.max(pl.z - d * a, pl.z - d * b)); }
  if (L > 0) { ayr.ayar('#fff6e0', M.LED, K.PLAKA); for (const x of [-0.12, 0.12]) ayr.kutu(x - 0.022, x + 0.022, 0.752, 0.7585, -2.012, -1.998); }
  if (sade) { ayr.ayar('#eeece4', M.PLASTIK); for (const pl of plakaYerleri) { const d = pl.arka ? -1 : 1; ayr.kutu(-0.26, 0.26, pl.y - 0.055, pl.y + 0.055, Math.min(pl.z, pl.z + d * 0.003), Math.max(pl.z, pl.z + d * 0.003)); } }
  const plakaGeo = sade ? null : (() => {
    const P = [], N = [], U = [];
    for (const { x, y, z, arka } of plakaYerleri) { const w = arka ? -0.26 : 0.26, h = 0.055, a = [x - w, y - h, z], b = [x + w, y - h, z], c = [x + w, y + h, z], d = [x - w, y + h, z]; P.push(...a, ...b, ...c, ...a, ...c, ...d); for (let i = 0; i < 6; i++) N.push(0, 0, arka ? -1 : 1); U.push(0, 0, 1, 0, 1, 1, 0, 0, 1, 1, 0, 1); }
    const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); q.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); q.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); q.computeBoundingSphere(); return q;
  })();

  // ============================ 10) TEKERLEKLER ============================
  const yerler = [[IZ_ON, ON_AKS], [-IZ_ON, ON_AKS], [IZ_ARKA, ARKA_AKS], [-IZ_ARKA, ARKA_AKS]], onlar = [], tekerler = [];
  let tekerOfsetAyarla = () => {}, tekerM = null;
  if (sade) { const ty = tekerYigini(L, true); yerler.forEach(([x, z], i) => { const m = new THREE.Matrix4().makeTranslation(x, R_TEKER, z); if (i % 2) m.multiply(new THREE.Matrix4().makeRotationY(Math.PI)); ayr.ekle(ty, m); }); }
  else {
    const uTek = { value: [new THREE.Vector4(0, 0, 1, 1), new THREE.Vector4(0, 0, 1, -1), new THREE.Vector4(0, 0, 1, 1), new THREE.Vector4(0, 0, 1, -1)] };
    tekerM = tekerMalzemesi(uTek);
    const tekerIM = new THREE.InstancedMesh(tekerYigini(L).geometri({ sabit: true }), tekerM, 4), _m = new THREE.Matrix4(); tekerIM.name = 'ailevan_tekerler';
    yerler.forEach(([x, z], i) => { tekerIM.setMatrixAt(i, _m.makeTranslation(x, R_TEKER, z)); }); tekerIM.instanceMatrix.needsUpdate = true;
    tekerIM.computeBoundingBox(); tekerIM.computeBoundingSphere(); tekerIM.frustumCulled = false; tekerIM.castShadow = !mobil; tekerIM.receiveShadow = true; grup.add(tekerIM);
    const vekilGeo = new THREE.BufferGeometry(), vekil = () => { const m = new THREE.Mesh(vekilGeo, tekerM); m.visible = false; m.userData.yaricap = R_TEKER; return m; }; // dönme vekilleri (oyun döngüsü rotation yazar)
    for (const [x, z] of yerler.slice(0, 2)) { const mil = new THREE.Group(); mil.position.set(x, R_TEKER, z); grup.add(mil); const v = vekil(); mil.add(v); onlar.push(mil); tekerler.push(v); }
    { const v = vekil(); v.position.set(0, R_TEKER, ARKA_AKS); grup.add(v); tekerler.push(v); }
    tekerIM.onBeforeRender = () => { const [a, b] = onlar, [sa, sb, sr] = tekerler, u = uTek.value; u[0].x = a.rotation.y; u[0].y = sa.rotation.x; u[1].x = b.rotation.y; u[1].y = -sb.rotation.x; u[2].x = 0; u[2].y = sr.rotation.x; u[3].x = 0; u[3].y = -sr.rotation.x; };
    tekerOfsetAyarla = (dy) => { yerler.forEach(([x, z], i) => tekerIM.setMatrixAt(i, _m.makeTranslation(x, R_TEKER + (dy[i] || 0), z))); tekerIM.instanceMatrix.needsUpdate = true; };
  }

  // ============================ 11) ÇİZİMLER ============================
  const boyaMesh = new THREE.Mesh(boya.geometri(), boyaM); boyaMesh.name = 'ailevan_boya'; boyaMesh.castShadow = boyaMesh.receiveShadow = true;
  const ayrMesh = new THREE.Mesh(ayr.geometri(), ayrM); ayrMesh.name = 'ailevan_ayrinti'; ayrMesh.castShadow = !mobil; ayrMesh.receiveShadow = true; grup.add(boyaMesh, ayrMesh);
  const ortamListe = [[boyaM, 1.0], [ayrM, 1.0]]; let plakaMesh = null;
  if (cam.length) {
    const P = new Float32Array(cam.length * 3), N = new Float32Array(cam.length * 3), Cc = new Float32Array(cam.length * 4); cam.forEach((v, i) => { P.set(v.p, i * 3); N.set(v.n, i * 3); Cc.set(v.c, i * 4); });
    const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.BufferAttribute(P, 3)); q.setAttribute('normal', new THREE.BufferAttribute(N, 3)); q.setAttribute('color', new THREE.BufferAttribute(Cc, 4)); q.computeBoundingSphere();
    const m = new THREE.Mesh(q, camM); m.name = 'ailevan_cam'; m.renderOrder = 2; m.castShadow = m.receiveShadow = false; grup.add(m); ortamListe.push([camM, 2.2]);
  }
  if (!sade) { plakaMesh = new THREE.Mesh(plakaGeo, plakaMalz(plakaYazi)); plakaMesh.name = 'ailevan_plaka'; plakaMesh.castShadow = false; grup.add(plakaMesh); ortamListe.push([tekerM, 1.0]); }
  ortamBagla(boyaMesh, ortamListe); lamba.guncelle({});

  return {
    grup, tekerler, onlar, tekerNoktalari: sade ? undefined : yerler.map(([x, z]) => [x, z]), tekerYaricap: R_TEKER, tekerOfsetAyarla: sade ? undefined : tekerOfsetAyarla,
    farNoktalari, stopNoktalari, surusAyar: { ...(bilgi?.surusAyar ?? AILEVAN_SURUS), tekerYaricap: R_TEKER, aks: ON_AKS - ARKA_AKS },
    renkAyarla(css) { if (css) boyaM.color.copy(C(css)); },
    plakaAyarla(yazi) { if (!plakaMesh) return; plakaMesh.material = plakaMalz(String(yazi ?? plakaYazi).toUpperCase().trim().slice(0, 12) || plakaYazi); },
    lambalar(durum) { lamba.guncelle(durum); }, farlar: (gece) => lamba.guncelle({ far: gece ? 1 : 0, ic: !!gece }),
  };
}

// ---------------------------------------------------------------------------------------------
// Yardımcılar
// ---------------------------------------------------------------------------------------------
// Kırık çizgiyi taşmayan yumuşak eğriye çevirir (Hermite, eğimler parça boyuyla ölçekli)
function yumusakHat(nok, n) {
  if (nok.length < 3) return nok; const c = [], u = (i) => Math.hypot(nok[i + 1][0] - nok[i][0], nok[i + 1][1] - nok[i][1]);
  const eg = (i) => { const a = nok[Math.max(0, i - 1)], b = nok[Math.min(nok.length - 1, i + 1)], l = (i > 0 ? u(i - 1) : 0) + (i < nok.length - 1 ? u(i) : 0) || 1; return [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; };
  for (let i = 0; i < nok.length - 1; i++) { const p = nok[i], q = nok[i + 1], l = u(i), a = eg(i), b = eg(i + 1), k = l > 0.03 ? n : 2; for (let j = 0; j < k; j++) { const t = j / k, t2 = t * t, t3 = t2 * t, h0 = 2 * t3 - 3 * t2 + 1, h1 = t3 - 2 * t2 + t, h2 = 3 * t2 - 2 * t3, h3 = t3 - t2; c.push([0, 1].map((e) => h0 * p[e] + h1 * a[e] * l + h2 * q[e] + h3 * b[e] * l)); } }
  c.push(nok[nok.length - 1]); return c;
}
// (u, v) kırık çizgisi → yüzey noktaları ve normalleri, düzgün aralıkla örneklenmiş
function camHat(nok, fn, tur, L, adim = 0.02) {
  const P = [], N = [], ad = L === 2 ? adim : adim * 3.5;
  for (let i = 0; i < nok.length - 1; i++) {
    const [a, b] = nok[i], [c, d] = nok[i + 1], n = Math.max(1, Math.round(Math.hypot(c - a, d - b) / ad));
    for (let k = i ? 1 : 0; k <= n; k++) { const p = fn(a + (c - a) * k / n, b + (d - b) * k / n); P.push(p); N.push(normal([Math.abs(p[0]), p[1], p[2]], tur)); }
  }
  return { P, N };
}
function serit2(y, P, N, gen, ofset, kal = 0, yan = 0) { // iki yana şerit
  if (yan >= 0) y.serit(P, N, gen, ofset, kal);
  if (yan <= 0) y.serit(P.map((p) => [-p[0], p[1], p[2]]), N.map((n) => [-n[0], n[1], n[2]]), gen, ofset, kal);
}
function cizgi(y, { P, N }, gen, ofset, kapali = false, kal = 0, yan = 0) { if (P.length < 2) return; serit2(y, kapali ? [...P, P[0]] : P, kapali ? [...N, N[0]] : N, gen, ofset, kal, yan); }
const yonMat = (p, n) => new THREE.Matrix4().compose(new THREE.Vector3(...p), new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), new THREE.Vector3(...n).normalize()), new THREE.Vector3(1, 1, 1));
function halka(y, p, n, r, kal) { y.ayar('#101113', M.SIYAH); y.geo(new THREE.TorusGeometry(r, kal * 0.5, 4, 24), yonMat(p, n)); }
function disk(y, p, n, r, kal, L) { y.geo(new THREE.SphereGeometry(r, L === 2 ? 16 : 8, 6, 0, Math.PI * 2, 0, Math.PI / 2).rotateX(Math.PI / 2).scale(1, 1, kal / r), yonMat(p, n)); }
// Kapı kolunun arkasındaki parmak çukuru: kenarı sacla aynı düzlemde, ortası koyulaşan oval
function cukur(boya, ayr, fn, zc, yc, rz, ry, L) {
  const n = L === 2 ? 36 : 12, m = L === 2 ? 5 : 1, uc = [];
  const P = (i, k) => { const a = i / n * Math.PI * 2, r = 1 - k / (m + 1), p = fn(zc + Math.cos(a) * rz * r, yc + Math.sin(a) * ry * r), nn = normal(p, 0), t = 1 - r, d = 0.0009, e = 0.9 * Math.sin(Math.min(1, t * 1.6) * Math.PI) * (r > 0.99 ? 0 : 1); // gölge eğimi: yarı küresel
    const nx = [nn[0], nn[1] - Math.sin(a) * e, nn[2] - Math.cos(a) * e], l = Math.hypot(...nx); return { p: p.map((q, j) => q + nn[j] * d), n: nx.map((q) => q / l) }; };
  for (let k = 0; k <= m; k++) for (let i = 0; i < n; i++) { const a = P(i, k), b = P(i + 1, k), c = P(i + 1, k + 1), d = P(i, k + 1); uc.push({ p: [a.p, d.p, c.p], n: [a.n, d.n, c.n] }, { p: [a.p, c.p, b.p], n: [a.n, c.n, b.n] }); }
  boya.ayar('#c9cbcd', [0, 0]); yaz(boya, uc.map((T) => { const [a, b, c] = T.p, x = (b[1] - a[1]) * (c[2] - a[2]) - (b[2] - a[2]) * (c[1] - a[1]); return x >= 0 ? T : { p: [a, c, b], n: [T.n[0], T.n[2], T.n[1]] }; })); boya.ayar('#ffffff', [0, 0]);
}
// Yan ayna: üstü gövde renginde bombeli kabuk, altı ve ayağı siyah; cam iç mekânla birlikte gerçek görüntü verecek
function aynaKabugu(boya, ayr, s, L) {
  const c = [0.955, 1.098, 0.640], w = 0.118, h = 0.078, n = [8, 12, 36][L], kes = L === 2 ? [[-0.046, 0.94], [-0.050, 0.975], [-0.046, 1], [-0.020, 1.0], [0.012, 0.97], [0.040, 0.88], [0.062, 0.70], [0.076, 0.42], [0.081, 0]] : [[-0.048, 0.96], [-0.03, 1], [0.04, 0.88], [0.081, 0]];
  const sup = (f, k) => { const a = Math.cos(f), b = Math.sin(f), p = (q, e) => Math.sign(q) * Math.pow(Math.abs(q), e); return [p(a, 0.62) * w * k * (b < 0 ? 0.97 : 1), p(b, 0.62) * h * k * (1 - 0.10 * a)]; };
  const P = (i, r) => { const f = i / n * Math.PI * 2, [z, k] = kes[r], [x, y] = sup(f, k); return [s * (c[0] + x), c[1] + y - 0.10 * x, c[2] + z - 0.10 * x + 0.02 * (1 - k)]; };
  const nor = (i, r) => { const a = P(i - 1, r), b = P(i + 1, r), d = P(i, Math.max(0, r - 1)), e = P(i, Math.min(kes.length - 1, r + 1)), u = b.map((q, j) => q - a[j]), v = e.map((q, j) => q - d[j]); let m = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]; const l = Math.hypot(...m); if (l < 1e-9) return [0, 0, 1]; const o = P(i, r); m = m.map((q) => q / l); return m[0] * (o[0] - s * c[0]) + m[1] * (o[1] - c[1]) + m[2] * 0.02 * (r > 1 ? 1 : -1) < 0 ? m.map((q) => -q) : m; };
  const kabuk = new Sac(() => [0, 0, 1]), don = (p) => [s * p[0], p[1], p[2]];
  for (let r = 0; r < kes.length - 1; r++) for (let i = 0; i < n; i++) {
    const p = [P(i, r), P(i + 1, r), P(i + 1, r + 1), P(i, r + 1)].map(don), m = [nor(i, r), nor(i + 1, r), nor(i + 1, r + 1), nor(i, r + 1)].map(don);
    for (const h of [[0, 1, 2], [0, 2, 3]]) { const [a, b2, c2] = h.map((q) => p[q]), u = b2.map((v, j) => v - a[j]), v = c2.map((w2, j) => w2 - a[j]), k = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], q = m[h[0]], yon = k[0] * q[0] + k[1] * q[1] + k[2] * q[2] >= 0 ? h : [h[0], h[2], h[1]]; if (Math.hypot(...k) > 1e-10) kabuk.uc.push({ p: yon.map((j) => p[j]), n: yon.map((j) => m[j]), t: 0 }); }
  }
  const alt = kabuk.kes((p) => Math.max(p[1] - (c[1] - 0.036 - 0.10 * (p[0] - c[0])), -1), L === 2 ? 0.012 : 0.05), on = kabuk.kes((p) => p[2] + 0.10 * (p[0] - c[0]) - (c[2] - 0.040), L === 2 ? 0.012 : 0.05);
  ayr.ayar(PLASTIK_R, M.PLASTIK); yaz(ayr, alt.uc, { yan: s }); yaz(ayr, on.uc, { yan: s }); boya.ayar('#ffffff', [0, 0]); yaz(boya, kabuk.uc, { yan: s });
  // cam yüzü
  ayr.ayar('#9aa4ae', M.KROM); const o = [s * c[0], c[1], c[2] - 0.044]; for (let i = 0; i < n; i++) { const a = P(i, 0), b = P(i + 1, 0), A = [a[0], a[1], a[2] + 0.004], Bb = [b[0], b[1], b[2] + 0.004]; if (s > 0) ayr.ucgen(o, Bb, A, [0, 0, -1]); else ayr.ucgen(o, A, Bb, [0, 0, -1]); }
  // ayak: kapıdaki siyah üçgenden aynanın altına
  ayr.ayar(PLASTIK_R, M.PLASTIK); const x0 = kabukX(0.70, 1.010) - 0.01, KES2 = L === 2 ? 12 : 6, yol = [[x0, 1.012, 0.735, 0.075, 0.024], [x0 + 0.040, 1.018, 0.712, 0.058, 0.021], [c[0] - 0.045, 1.030, 0.672, 0.046, 0.018], [c[0] + 0.020, 1.040, 0.655, 0.040, 0.014]];
  const Q = (r, i) => { const [x, y, z, a, b] = yol[r], f = i / KES2 * Math.PI * 2; return [s * x, y + Math.sin(f) * b, z + Math.cos(f) * a]; };
  for (let r = 0; r < yol.length - 1; r++) for (let i = 0; i < KES2; i++) { const a = Q(r, i), b = Q(r, i + 1), d = Q(r + 1, i + 1), e = Q(r + 1, i), fa = i / KES2 * Math.PI * 2, fb = (i + 1) / KES2 * Math.PI * 2, na = [0, Math.sin(fa), Math.cos(fa)], nb = [0, Math.sin(fb), Math.cos(fb)]; if (s > 0) { ayr.ucgen(a, d, b, na, nb, nb); ayr.ucgen(a, e, d, na, na, nb); } else { ayr.ucgen(a, b, d, na, nb, nb); ayr.ucgen(a, d, e, na, nb, na); } }
}
