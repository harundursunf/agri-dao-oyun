// Büyük lüks arazi aracı: ikiz turbo V8, dört çeker, 24 inç jant. Marka, model adı ve gerçek amblem yok; ızgaradaki, göbekteki ve
// arkadaki çift doruk işareti bu oyun için çizildi. Yüzey ve ölçüler arac-buyuksuv-yuzey.js'te (fotoğraftan hesaplandı); camlar, farlar,
// ızgara, petekler, kaput çıkışları arac-yuzey.js ile gövdeden kesilir: her parçanın derinliği ve kenarı var.
// Çizim: boya, ayrıntı, cam, tekerlek (4 örnek), plaka, iç, direksiyon, ekranlar ve sürücü.
// Sade (sec.ic === false: trafik, park): boya + ayrıntı = 2 çizim, camlar opak koyu. sec.dis: yalnız dış gövde, tam ayrıntı.
// Parlak siyah parçalar (tavan, direkler, ön dudak, ayna) boya çiziminin içinde, köşe rengiyle siyahtır: renk değişse de siyah kalır.
// Yerel eksenler: +Z ileri, +X sol (sürücü), +Y yukarı; lastiklerin altı tam y = 0.
import * as THREE from './lib/three.module.js';
import { C, lambaMalzemesiKur } from './arac-ic.js';
import { M, K, Yigin, yerYansimasi, ayrintiMalzemesi, tekerMalzemesi, ortamBagla, plakaYedekMalzeme, egri, yumusak } from './arac-ortak.js';
import { Sac, bolge, yaz, camYaz, YAN, YUZ, UST } from './arac-yuzey.js';
import { ON_AKS, ARKA_AKS, R_TEKER, KEMER, kemerUzak, yK, normal, kabukX, kabukZ, ustY, camEz, govdeKur } from './arac-buyuksuv-yuzey.js';
import { yumusakHat, camHat, seritUc, derz, pahli, normalYenile, orgu, dogru, birim, kutulu, GOLGE } from './arac-buyuksuv-parca.js';
import { onYuzKur, arkaYuzKur } from './arac-buyuksuv-yuz.js';
import { tekerYigini } from './arac-buyuksuv-teker.js';
import { buyuksuvKabin, GOZ, KAPLAMA } from './arac-buyuksuv-kabin.js';
import { aynaTabani } from './arac-ayna.js';

// 2.450 kg, 4,4 litre ikiz turbo V8 (635 beygir): 0-100 3,8 sn, 290 km/sa; dört çeker
export const BUYUKSUV_SURUS = { maxHiz: 80.5, ivme: 17, fren: 20.5, donus: 0.93, agirlik: 2450, yerdenYukseklik: 0.22, tekerYaricap: R_TEKER, aks: ON_AKS - ARKA_AKS };

const IZ = 0.842, SIYAH = '#060607';
const YN = (z, y) => [kabukX(z, y), y, z], US = (x, z) => [x, ustY(x, z), z];

// ---------------------------------------------------------------------------------------------
// Bölgeler (metre). Yan: (z, y); ön cam: (|x|, z*); kaput ve tavan: (|x|, z)
// ---------------------------------------------------------------------------------------------
const yanMi = kutulu((p) => p[0] > 0.45, [0.45, 9, -9, 9, -9, 9]), kaputMu = kutulu((p) => p[1] > 1.02 && p[2] > 0.88, [-9, 9, 1.02, 9, 0.88, 9]);
const kemerKutu = (km, d) => [0.45, 9, -9, km.yc + 0.66 + d, km.zw - 0.66 - d, km.zw + 0.66 + d]; // çamurluk ağzını (dış kırık en çok 0,652) d payıyla içine alır
const seraOn = egri([[0, 0.990], [0.34, 0.996], [0.60, 0.992], [0.74, 1.000], [0.80, 1.045], [0.87, 1.135], [1.0, 1.30]]);
const esikY = egri([[-1.10, 0.350], [-0.857, 0.343], [-0.238, 0.316], [0.556, 0.300], [1.078, 0.281], [1.20, 0.278]]);
const B = {
  onCam: () => bolge([[-0.5, 0.250], [0, 0.250], [0.350, 0.247], [0.560, 0.240], [0.628, 0.234, 0.040], [0.686, 0.527, 1], [0.718, 0.714, 1], [0.744, 0.880, 1], [0.750, 0.938, 0.030], [0.600, 0.950], [0.350, 0.957], [0, 0.960], [-0.5, 0.960]], (p) => [p[0], camEz(p[0], p[2])], { kosul: (p) => p[1] > 1.15 && p[2] > -0.05, kutu: [-9, 0.75, 1.15, 9, -0.05, 0.96] }),
  kamera: () => bolge([[-0.4, 0.15], [0.150, 0.15], [0.105, 0.385, 0.03], [-0.4, 0.385]], (p) => [p[0], camEz(p[0], p[2])]),
  camOn: () => bolge([[-0.382, 1.622, 0.030], [-0.216, 1.629], [-0.010, 1.630], [0.040, 1.618, 0.030], [0.248, 1.504, 1], [0.444, 1.384, 1], [0.744, 1.199, 0.012], [0.280, 1.2085], [-0.166, 1.2265, 0.012]], YAN, { kosul: yanMi }),
  camArka: () => bolge([[-1.112, 1.600, 0.020], [-0.759, 1.6145], [-0.532, 1.6185, 0.020], [-0.476, 1.565, 0.05], [-0.293, 1.2325, 0.012], [-0.760, 1.2385], [-1.215, 1.2455, 0.012], [-1.206, 1.376, 1], [-1.163, 1.520, 1]], YAN, { kosul: yanMi }),
  camYan: () => bolge([[-1.236, 1.603, 0.020], [-1.300, 1.500, 1], [-1.352, 1.360, 1], [-1.352, 1.2485, 0.012], [-1.840, 1.2560, 0.030], [-1.700, 1.500], [-1.625, 1.588, 0.030], [-1.450, 1.597]], YAN, { kosul: yanMi }),
  arkaCam: () => bolge([[-0.4, 1.588], [0, 1.588], [0.380, 1.584], [0.560, 1.570, 0.030], [0.668, 1.290, 0.035], [0.400, 1.268], [0, 1.262], [-0.4, 1.262]], YUZ, { kosul: (p) => p[2] < -1.85 }),
  tavanOn: () => bolge([[-0.4, 0.000], [0.440, 0.000, 0.050], [0.462, -0.520, 0.050], [-0.4, -0.520]], UST, { kosul: (p) => p[1] > 1.60 }),
  tavanArka: () => bolge([[-0.4, -0.610], [0.464, -0.610, 0.050], [0.452, -1.300, 0.060], [-0.4, -1.318]], UST, { kosul: (p) => p[1] > 1.60 }),
  pano: () => bolge([[-0.5, 0.86], [0.345, 0.86], [0.356, 1.150], [0.363, 1.400, 1], [0.363, 1.700, 1], [0.365, 1.880, 0.05], [0.346, 2.014, 0.030], [0.200, 2.041], [0, 2.050], [-0.5, 2.050]], UST, { kosul: kaputMu }),
  kama: () => bolge([[0.342, 1.430, 0.004], [0.3485, 1.600], [0.3485, 1.880], [0.330, 1.990, 0.010], [0.262, 2.006, 0.010], [0.270, 1.890, 1], [0.304, 1.660, 1]], UST, { kosul: kaputMu }),
  sirt: () => bolge([[0.524, 0.86], [0.500, 1.156, 1], [0.480, 1.371, 1], [0.468, 1.562, 1], [0.474, 1.791, 1], [0.485, 1.965, 1], [0.505, 2.082, 0.008], [0.548, 2.030, 0.03], [0.578, 1.940, 0.05], [0.567, 1.728, 1], [0.571, 1.517, 1], [0.588, 1.327, 1], [0.611, 1.156, 1], [0.634, 0.86]], UST, { kosul: kaputMu }),
  cikis: () => bolge([[0.806, 1.050, 0.014], [0.782, 1.189, 1], [0.744, 1.400, 1], [0.697, 1.561, 1], [0.640, 1.680, 1], [0.592, 1.754, 0.005], [0.594, 1.620, 1], [0.604, 1.460, 1], [0.628, 1.281, 1], [0.660, 1.075, 0.014]], UST, { kosul: kaputMu }),
  solungac: () => bolge([[0.944, 1.0455, 0.004], [1.082, 1.0470, 0.012], [1.106, 1.0680, 0.008], [1.268, 1.0625, 0.006], [1.137, 0.9700, 0.012], [1.098, 0.9620, 0.012], [0.975, 0.9630, 0.012], [0.936, 0.9720, 0.004]], YAN, { kosul: yanMi }),
};

// Vernikteki yansıma: yolda karanlık, ufukta dalgalı bir yamaç çizgisi, üstünde gök. Çizgi keskin olduğu için siyah boya parlak okunur
// (öbür araçların yumuşak yer örtüsü siyahı mat gösteriyordu). Yaygın ışık (irradiance) eski örtüyle kalır, renkli boyalar değişmez.
const UFUK = `float ufuk( vec3 v ) {
  float h = 0.045 + 0.034 * sin( 5.0 * v.x + 1.7 ) * sin( 4.0 * v.z + 0.6 ) + 0.010 * sin( 17.0 * v.x - 9.0 * v.z );
  float yol = mix( 0.020, 0.055, smoothstep( -0.7, 0.0, v.y ) ), gok = mix( 0.25, 0.46, smoothstep( 0.05, 0.75, v.y ) );
  return mix( yol, gok, smoothstep( h - 0.012, h + 0.012, v.y ) );
}
`;
function vernikYansimasi(sh) {
  yerYansimasi(sh);
  sh.fragmentShader = sh.fragmentShader.replace('float yerOrtu(', UFUK + 'float yerOrtu(').replace('return envMapColor.rgb * envMapIntensity * yerOrtu( reflectVec );', 'vec3 yn = envMapColor.rgb * envMapIntensity * ufuk( reflectVec ); return yn / ( 1.0 + 0.5 * max( yn.r, max( yn.g, yn.b ) ) );'); // parlak gökte de sınırlı: siyah gri görünmez
}
// cam: dışarıdan aynı ufuk çizgisi, içeriden bakınca yansıma yok denecek kadar az
function camYansimasi(sh) {
  vernikYansimasi(sh);
  sh.fragmentShader = sh.fragmentShader.replace('ufuk( reflectVec )', 'ufuk( reflectVec ) * ( gl_FrontFacing ? 1.0 : 0.12 )');
}

// ---------------------------------------------------------------------------------------------
export function buyuksuvOlustur(sec = {}, bilgi = null) {
  const mobil = !!sec.mobil, sade = sec.ic === false, dis = !!sec.dis, opak = sade || dis;
  const L = sade ? (mobil ? 0 : 1) : (mobil ? 1 : 2), az = L < 2, ince = [0.06, 0.028, 0.011][L];
  const renk = sec.renk ?? bilgi?.varsayilanRenk ?? '#0b0c0e', plakaYazi = sec.plaka ?? bilgi?.varsayilanPlaka ?? '04 TD 635';
  const plakaMalz = typeof sec.plakaMalzemesi === 'function' ? sec.plakaMalzemesi : plakaYedekMalzeme;
  const grup = new THREE.Group(); grup.rotation.order = 'YXZ'; grup.name = 'buyuksuv';

  const lamba = lambaMalzemesiKur(), uSabit = { value: new THREE.Vector2(1.7, 1.0) };
  // düz (metalik olmayan) boya: alt kat neredeyse yansıtmaz, parlaklık yalnız vernikten gelir; siyah mat griye dönmez
  const boyaM = sade && mobil ? new THREE.MeshStandardMaterial({ color: C(renk), metalness: 0, roughness: 0.13, vertexColors: true })
    : new THREE.MeshPhysicalMaterial({ color: C(renk), metalness: 0, roughness: 0.34, specularIntensity: 0.12, clearcoat: 1.0, clearcoatRoughness: 0.03, vertexColors: true });
  boyaM.onBeforeCompile = vernikYansimasi; boyaM.customProgramCacheKey = () => 'agrida-buyuksuv-boya-v4';
  const ayrM = ayrintiMalzemesi(lamba.uL, uSabit);
  const camM = opak && az ? null : new THREE.MeshPhysicalMaterial({ vertexColors: true, transparent: true, roughness: 0.02, metalness: 0.0, depthWrite: false, side: THREE.DoubleSide });
  if (camM) { camM.userData.outlineParameters = { visible: false }; camM.onBeforeCompile = camYansimasi; camM.customProgramCacheKey = () => 'agrida-buyuksuv-cam-v3'; }

  const boya = new Yigin(), ayr = new Yigin(), cam = []; ayr.ince = !az; boya.ince = !az;
  const CUKUR = az ? GOLGE : M.PLASTIK; // çıkışların dibi: hafif sürümde sığdır, gök yansıtmasın
  const RENKLI = () => boya.ayar('#ffffff', [0, 0]), KARA = () => boya.ayar(SIYAH, [0, 0]);
  const camEkle = (p, n, rgba) => cam.push({ p, n, c: rgba });
  const pencere = (parca, rgba, ofset = 0) => { if (opak) { ayr.ayar('#0b0e10', M.LENS); yaz(ayr, parca, { ofset }); } else camYaz(camEkle, parca, rgba, { ofset }); };

  // ============================ 1) YÜZEY VE KIRIKLAR ============================
  const DUZ = sade ? (mobil ? [0.007, 26] : [0.004, 13]) : mobil ? [0.0014, 4.5] : [0.0002, 0.9], g = new Sac(normal, { tol: DUZ[0], aci: DUZ[1], uyum: 0.0001 });
  govdeKur(g, [[9, 12, 7], [16, 28, 14], [42, 78, 34]][L], L, [4, 8, 24][L]);
  const yanOtur = (p, t) => (t === 0 && p[0] > 0.4 && p[2] < 2.05 && p[2] > -2.2 ? [kabukX(p[2], p[1]), p[1], p[2]] : null);
  if (L > 0) for (const km of KEMER) g.yerel(kemerKutu(km, 0.135), () => { for (const d of L === 2 ? [0.135, 0.085, 0.045, 0.018] : [0.080]) g.kirik(kutulu((p) => (p[0] < 0.45 ? 1 : kemerUzak(km, p[2], p[1], true) - d), kemerKutu(km, d)), yanOtur, L === 2 ? 0.030 : 0.07); });
  if (L > 0) g.yerel([0.45, 9, 0.97, 1.18, -2.1, 1.8], () => { for (const d of L === 2 ? [-0.030, 0, 0.018] : [0]) g.kirik((p) => (p[0] < 0.45 || p[2] > 1.8 || p[2] < -2.1 ? 1 : p[1] - yK(p[2]) - d), yanOtur, L === 2 ? 0.030 : 0.07); }); // bel kırığı
  g.sadele(); // kesimlerden önce bir kez: sonraki adımlar az üçgenle hızlı koşar

  // ============================ 2) ÇAMURLUK AĞIZLARI, ALT, EŞİK ============================
  const inceK = [0.07, 0.035, 0.020][L];
  for (const km of KEMER) {
    const D = kutulu((p) => (p[0] < 0.45 ? 1 : kemerUzak(km, p[2], p[1], true)), kemerKutu(km, 0)), yAlt = (z) => (z > 1.45 ? 0.270 : z < -1.62 ? 0.300 : 0.262), n = [10, 18, 96][L], RAD = Math.PI / 180;
    const cek = (p, d) => { const a = [p[2] - km.zw, p[1] - km.yc], l = Math.hypot(...a); return [p[0], p[1] + a[1] / l * d, p[2] + a[0] / l * d]; };
    g.kes(D, inceK); normalYenile(g, (p, t) => { if (t) return null; const d = D(p); return d < 0.050 && d > -0.002 ? cek(p, Math.max(0, 0.006 - d)) : null; }); // dış kırık keskin: ışık sacın kendi yüzeyinden
    const A = Array.from({ length: n + 1 }, (_, i) => -118 + 236 * i / n), nok = (der, r) => { const a = der * RAD, z = km.zw + Math.sin(a) * r; return [Math.max(yAlt(z), km.yc + Math.cos(a) * r), z]; };
    { // bant: dış kırıktan ağıza düzgün ızgara, ağızda içeri kıvrılır
      const T = [[1], [1, 0.5], [1, 0.75, 0.5, 0.25]][L], KIV = L === 2 ? [[0, 0], [-0.0025, -0.0012], [-0.0040, -0.0045], [-0.0040, -0.018]] : [[0, 0], [-0.004, -0.018]], m = T.length + KIV.length, uc = [], Pn = [];
      for (const der of A) { const ri = km.ic(der), rd = km.dis(der), s = []; for (let j = 0; j < m; j++) { if (j < T.length) { const r = ri + (rd - ri) * T[j] + (j ? 0 : L === 2 ? 0.0010 : 0.010), [y, z] = nok(der, r), p = [kabukX(z, y) - (j ? 0 : L === 2 ? 0.0003 : 0.003), y, z], q = nok(der, Math.min(r, rd - 0.007)); s.push({ p, n: normal([kabukX(q[1], q[0]), q[0], q[1]], 0) }); } else { const [dr, dx] = KIV[j - T.length], [y, z] = nok(der, ri + dr), [y0, z0] = nok(der, ri), a = der * RAD, t = Math.min(1, (j - T.length) / (KIV.length - 1) * 1.3), k = normal([kabukX(z0, y0), y0, z0], 0); s.push({ p: [kabukX(z0, y0) + dx, y, z], n: birim([k[0] * (1 - t), k[1] * (1 - t) - Math.cos(a) * t, k[2] * (1 - t) - Math.sin(a) * t]) }); } } Pn.push(s); }
      for (let i = 0; i < n; i++) for (let j = 0; j < m - 1; j++) { const a = Pn[i][j], b = Pn[i + 1][j], c = Pn[i + 1][j + 1], e = Pn[i][j + 1]; uc.push(...dogru([a.p, b.p, c.p], [a.n, b.n, c.n]), ...dogru([a.p, c.p, e.p], [a.n, c.n, e.n])); }
      RENKLI(); yaz(boya, uc);
    }
    { // çamurluk içi
      const uc = [], ic = [], kx = (der) => { const [y, z] = nok(der, km.ic(der)); return kabukX(z, y); };
      for (let i = 0; i < n; i++) { const [a, b] = [A[i], A[i + 1]], P = (der) => { const [y, z] = nok(der, km.ic(der) - 0.004), w = der * RAD; return { y: Math.max(0.2, y), z, x: kx(der) - 0.018, n: [0, -Math.cos(w), -Math.sin(w)] }; }, p = P(a), q = P(b), x0 = km.xi; uc.push(...dogru([[p.x, p.y, p.z], [q.x, q.y, q.z], [x0, q.y, q.z]], [p.n, q.n, q.n]), ...dogru([[p.x, p.y, p.z], [x0, q.y, q.z], [x0, p.y, p.z]], [p.n, q.n, p.n])); ic.push(...dogru([[x0, 0.24, km.zw], [x0, p.y, p.z], [x0, q.y, q.z]], [[1, 0, 0], [1, 0, 0], [1, 0, 0]])); }
      ayr.ayar('#060708', GOLGE); yaz(ayr, uc); yaz(ayr, ic);
    }
  }
  { // taban ve motor bölmesi: aralıklardan bakınca zemin görünmesin
    ayr.ayar('#070809', GOLGE); if (mobil) KARA();
    const tb = mobil ? boya : ayr; // telefonda gölgeyi yalnız boya ağı düşürür: taban onda, gölgenin ortası delik kalmaz
    const alt = (z0, z1, x0, x1, y0, y1) => { tb.dortgen([-x0, y0, z0], [-x1, y1, z1], [x1, y1, z1], [x0, y0, z0]); tb.dortgen([x0, y0 + 0.004, z0], [x1, y1 + 0.004, z1], [-x1, y1 + 0.004, z1], [-x0, y0 + 0.004, z0]); };
    alt(2.29, 2.02, 0.45, 0.86, 0.245, 0.240); alt(2.02, 1.10, 0.62, 0.62, 0.240, 0.235); alt(1.10, -0.96, 0.93, 0.93, 0.250, 0.258); alt(-0.96, -1.95, 0.62, 0.62, 0.258, 0.290); alt(-1.95, -2.42, 0.84, 0.50, 0.295, 0.300);
    ayr.dortgen([-0.78, 0.2, 1.05], [0.78, 0.2, 1.05], [0.72, 1.085, 1.05], [-0.72, 1.085, 1.05], [0, 0, 1]);
    const e = g.kes(kutulu((p) => (p[0] < 0.6 || p[2] > 1.16 || p[2] < -1.05 ? 1 : p[1] - esikY(p[2])), [0.6, 9, -9, 0.36, -1.05, 1.16]), ince); KARA(); yaz(boya, e); // eşiğin altı parlak siyah
    const n = [2, 4, 14][L], ky = [[0.000, 0.262], [-0.010, 0.246], [-0.050, 0.238], [-0.12, 0.236]];
    ayr.ayar('#101113', M.PLASTIK); yaz(ayr, orgu(n + 1, 4, (i, j) => { const z = 1.075 - 1.99 * i / n; return [kabukX(z, 0.262) + ky[j][0], ky[j][1], z]; }, { bak: [0.3, -1, 0] }));
  }

  // ============================ 3) CAMLAR, DİREKLER, TAVAN ============================
  const sera = g.kes(kutulu((p) => Math.max(yK(p[2]) + 0.100 - p[1], p[2] > -0.2 ? camEz(p[0], p[2]) - seraOn(p[0]) : -1), [-9, 9, 1.10, 9, -9, 1.31]), ince);
  const cerceve = [], icDuvar = []; // kabin için: camın kararmış kenarı, camdan tavan kaplamasına dönen kenar
  const icKenar = (p, d0) => { if (!opak) icDuvar.push(p.duvar(d0, -KAPLAMA)); };
  {
    const zs = (p) => camEz(p[0], p[2]), onF = B.onCam(), kam = B.kamera(), onCam = sera.kes(onF, ince); icKenar(onCam, 0);
    const cowl = sera.kes(kutulu((p) => (p[2] < 0.3 || p[0] > 0.80 ? 1 : Math.max(0.9625 - zs(p), p[0] - 0.765, zs(p) - seraOn(p[0]) + 0.0025)), [-9, 0.765, -9, 9, 0.72, 9]), ince); ayr.ayar('#0a0b0c', M.DOKULU); yaz(ayr, az ? cowl : cowl.kaydir(-0.016)); if (!az) yaz(ayr, cowl.duvar(0, -0.016));
    { const n = az ? 3 : 12; ayr.ayar('#060708', M.DOKULU); yaz(ayr, orgu(n + 1, 4, (i, j) => { const x = 0.79 * i / n, zy = [0.925, 0.950, 1.005, 1.030][j], z = zy - camEz(x, zy) + zy; return [x, ustY(x, z) - [0.012, 0.034, 0.036, 0.020][j], z]; }, { bak: [0, 1, 0.2] })); } // camla kaput arasındaki boşluğun dibi
    const orta = onCam.kes((p) => Math.max(onF(p) + 0.022, zs(p) - 0.915, 0.292 - zs(p), p[2] < 0.6 ? -kam(p) : -1), ince);
    ayr.ayar('#050607', [0.05, 0.05]); yaz(ayr, onCam); pencere(orta, [0.055, 0.068, 0.072, 0.27]); cerceve.push(onCam);
  }
  const KOYU = [0.012, 0.014, 0.016, 0.84]; // arka camlar koyu film kaplı; arka cam biraz açık (iç ayna oradan görür)
  for (const [f, renkC] of [[B.camOn(), [0.05, 0.060, 0.064, 0.34]], [B.camArka(), KOYU], [B.camYan(), KOYU]]) {
    const c = sera.kes(f, ince); if (!az) { ayr.ayar('#060707', M.DOKULU); yaz(ayr, c.duvar(0, -0.0045)); } pencere(c, renkC, az ? 0 : -0.0045); icKenar(c, az ? 0 : -0.0045);
  }
  {
    const f = B.arkaCam(), c = sera.kes(f, ince); icKenar(c, 0); const orta = c.kes((p) => f(p) + 0.030, ince); ayr.ayar('#050607', [0.05, 0.05]); yaz(ayr, c); pencere(orta, [0.014, 0.016, 0.018, 0.78]); cerceve.push(c);
  }
  if (!opak) for (const f of [B.tavanOn(), B.tavanArka()]) { // cam tavan: dışarıdan siyah, içeriden koyu gök
    const c = sera.kes(f, ince); pencere(c, [0.010, 0.012, 0.014, 0.80]); icKenar(c, 0);
  }
  KARA(); yaz(boya, sera); // tavan ve direkler

  // ============================ 4) KAPUT ============================
  if (L > 0) {
    const kes = (f, h, w) => { const p = g.kes(f, ince); if (az) { const q = p.kaydir(h); RENKLI(); yaz(boya, q); yaz(boya, p.duvar(0, h, { disa: h > 0 })); return null; } return pahli(p, f, h, w, ince); };
    { // ortadaki çökük pano ve iki yanındaki koyu kama çıkışlar
      const f = B.pano(), kf = B.kama(), h = -0.014, r = az ? null : pahli(g.kes(f, ince), f, h, 0.011, ince), or = az ? g : r.orta, k = or.kes(kf, ince);
      if (r) { RENKLI(); yaz(boya, r.kenar); yaz(boya, r.orta); }
      ayr.ayar('#070809', CUKUR); if (az) yaz(ayr, k); else { const der = (p) => 0.004 + 0.026 * yumusak(1.45, 1.92, p[2]), ind = (p) => [p[0], p[1] - der(p), p[2]]; yaz(ayr, k.sadele().uc.map((T) => ({ p: T.p.map(ind), n: T.n, t: 1 }))); ayr.ayar('#0b0c0d', M.PARLAK_SIYAH); yaz(ayr, k.duvar(0, -0.031, { yon: [0, 1, 0] })); }
    }
    { const r = kes(B.sirt(), 0.0085, 0.013); if (r) { RENKLI(); yaz(boya, r.kenar); yaz(boya, r.orta); } } // cama uzanan iki sırt
    { // dış çıkışlar: siyah yuva, içinde üç kanatçık
      const f = B.cikis(), c = g.kes(f, ince), D = az ? 0.010 : 0.030; ayr.ayar('#060708', CUKUR); yaz(ayr, c.kaydir(-D, [0, 1, 0])); ayr.ayar('#0b0c0d', M.PARLAK_SIYAH); yaz(ayr, c.duvar(0, -D, { yon: [0, 1, 0] }));
      if (!az) for (const t of [0.24, 0.50, 0.76]) { // kanatçık: iç kenardan dış kenara oranla ilerleyen çizgi
        const ic = egri([[1.05, 0.662], [1.281, 0.628], [1.460, 0.604], [1.620, 0.594], [1.754, 0.592]]), dd = egri([[1.05, 0.806], [1.189, 0.782], [1.400, 0.744], [1.561, 0.697], [1.680, 0.640], [1.754, 0.592]]), n = 18, z0 = 1.062, z1 = [1.700, 1.655, 1.590][Math.round((t - 0.24) / 0.26)];
        const X = (i) => { const z = z0 + (z1 - z0) * i / n; return [ic(z) + (dd(z) - ic(z)) * t, z]; }, KE = [[-0.013, -0.024], [0.006, -0.0055], [0.0095, -0.0055], [0.0085, -0.0085], [-0.009, -0.026]];
        KARA(); yaz(boya, orgu(n + 1, 5, (i, j) => { const [x, z] = X(i), s = 1 - 0.6 * (i / n) ** 3; return [x + KE[j][0] * s, ustY(x, z) + KE[j][1], z]; }, { kapali: true, keskin: [1, 2], bas: true, son: true }));
      }
    }
  }

  // ============================ 5) ÖN VE ARKA YÜZ ============================
  const farNoktalari = [], stopNoktalari = [];
  const yuz = { g, boya, ayr, cam: camM ? camEkle : null, L, az, ince, sade, mobil, RENKLI, KARA, farNoktalari, stopNoktalari };
  onYuzKur(yuz); arkaYuzKur(yuz);

  // ============================ 6) ÇAMURLUK ÇIKIŞI ============================
  if (L > 0) {
    const f = B.solungac(), c = g.kes(f, ince), ek = (p) => 0.006 + 0.026 * yumusak(1.24, 0.95, p[2]), ind = (p) => [p[0] - (az ? 0 : ek(p)), p[1], p[2]];
    ayr.ayar('#060708', CUKUR); yaz(ayr, c.sadele().uc.map((T) => ({ p: T.p.map(ind), n: T.n, t: 0 }))); ayr.ayar('#0a0b0c', M.PARLAK_SIYAH); if (!az) yaz(ayr, c.duvar(0, -0.034, { yon: [1, 0, 0] }));
    if (!az) for (const [y0, y1, z0, z1, w] of [[1.0380, 1.0320, 0.944, 1.222, 0.0115], [1.0035, 0.9990, 0.944, 1.170, 0.0075]]) { // iki bıçak: arkaya doğru dışarı çıkar
      const n = 14, KE = [[-0.030, 0.35], [-0.002, 1], [0.0012, 0.6], [0.0012, -0.6], [-0.002, -1], [-0.030, -0.35]];
      KARA(); yaz(boya, orgu(n + 1, 6, (i, j) => { const t = i / n, z = z0 + (z1 - z0) * t, y = y0 + (y1 - y0) * t, h = w * (1 - 0.86 * t ** 2.2); return [kabukX(z, y) + KE[j][0] * (1 - 0.7 * t) + (j > 0 && j < 5 ? 0.0010 : 0), y + KE[j][1] * h, z]; }, { kapali: true, keskin: [1, 4], bas: true, son: true }));
    }
  }

  // ============================ 7) SAC ARALIKLARI, KAPI KOLLARI, KAPAK ============================
  const ara = (nok, fn, tur = 0, gen = 0.0034, sec2 = {}) => derz(boya, ayr, camHat(yumusakHat(nok, L === 2 ? 5 : 2), fn, tur, L, 0.022), { L, gen, ...sec2 });
  const serit = (nok, fn, tur, a, b, d) => yaz(ayr, seritUc(camHat(yumusakHat(nok, L === 2 ? 5 : 2), fn, tur, L, 0.03), a, b, d));
  if (L > 0) {
    ara([[-0.296, 1.222], [-0.284, 1.187], [-0.240, 1.130], [-0.226, 1.100], [-0.228, 1.050], [-0.238, 0.980], [-0.246, 0.865], [-0.246, 0.700], [-0.240, 0.550], [-0.230, 0.420], [-0.226, 0.360], [-0.205, 0.290]], YN); // ön / arka kapı arası
    ara([[0.848, 1.180], [0.889, 1.143], [0.922, 1.095], [0.926, 1.070], [0.920, 1.020], [0.912, 0.960], [0.904, 0.880], [0.893, 0.700], [0.888, 0.550], [0.893, 0.420], [0.905, 0.340], [0.912, 0.286]], YN); // ön kapı önü
    ara([[-1.336, 1.236], [-1.318, 1.203], [-1.285, 1.150], [-1.273, 1.110], [-1.271, 1.040], [-1.274, 0.980], [-1.290, 0.930], [-1.306, 0.886]], YN); // arka kapı arkası
    // bel kırığı: kaput ek yeri fardan kapıya aralık, sonra stopa kadar kıvrımlı sac çizgisi
    const kir = (z0, z1, n) => Array.from({ length: n + 1 }, (_, i) => { const z = z0 + (z1 - z0) * i / n; return [z, yK(z)]; });
    derz(boya, ayr, camHat(kir(1.768, 0.926, 24), YN, 0, L, 0.03), { L, gen: 0.0052 });
    const bh = camHat(kir(0.926, -1.70, 40), YN, 0, L, 0.05); derz(boya, ayr, bh, { L, gen: 0.0028 });
    if (!az) { RENKLI(); yaz(boya, seritUc(bh, 0.0030, 0.0085, 0.0008, -0.75)); } // kırığın altındaki ışık alan pah
    ara([[1.080, 0.388], [0.376, 0.414], [-0.262, 0.439], [-0.950, 0.463]], YN, 0, 0.0026); // eşik üstü
    // yan camların üstündeki kalın siyah fitil ve cam altı fitili
    ayr.ayar('#040505', M.SIYAH);
    serit([[0.062, 1.6455], [0.040, 1.6530], [-0.004, 1.6640], [-0.075, 1.6670], [-0.322, 1.6640], [-0.528, 1.6600], [-0.896, 1.6480], [-1.205, 1.6340], [-1.487, 1.6080], [-1.812, 1.5790]], YN, 0, -0.0035, 0.0035, az ? 0.0026 : 0.0012);
    serit([[0.850, 1.1860], [0.626, 1.1905], [0.281, 1.2005], [-0.297, 1.2165], [-0.795, 1.2270], [-1.320, 1.2385], [-1.800, 1.2475], [-2.150, 1.2510]], YN, 0, -0.0030, 0.0030, az ? 0.0026 : 0.0012);
    const cd = { kenar: SIYAH };
    ara([[-0.488, 1.658], [-0.462, 1.600], [-0.398, 1.440], [-0.337, 1.300], [-0.300, 1.226]], YN, 0, 0.0030, cd); // B direği: kapıların arası
    ara([[-1.177, 1.634], [-1.236, 1.532], [-1.285, 1.420], [-1.318, 1.330], [-1.334, 1.244]], YN, 0, 0.0030, cd); // C direği
    ara([[-1.026, 1.243], [-1.070, 1.330], [-1.123, 1.430], [-1.160, 1.510]], YN, 0, 0.0040, cd); // arka kapıdaki sabit cam
    ara([[-1.905, 1.632], [-1.985, 1.580], [-2.040, 1.535]], YN, 0, 0.0030, cd);
    // cam tavan ve yan dikişler
    ara([[0.641, 0.117], [0.622, 0.029], [0.575, -0.147], [0.566, -0.500], [0.560, -1.000], [0.548, -1.500], [0.520, -1.900]], US, 1, 0.0032, cd);
    ara([[0.590, 0.140], [0.588, 0.090], [0.575, 0.012], [0.548, -0.138], [0.536, -0.500], [0.530, -1.000], [0.520, -1.280], [0.490, -1.350], [0.400, -1.372], [0.200, -1.380], [0, -1.382]], US, 1, 0.0050, cd);
    ara([[0, -0.560], [0.25, -0.560], [0.535, -0.556]], US, 1, 0.0050, cd);
  }
  if (L > 0) { // gömme kapı kolları (gövdeyle aynı düzlemde), yakıt kapağı
    const kapaliHat = (nok, r) => { const P = bolge(nok.map(([a, b, c]) => [a, b, c ?? r]), YAN).cizgi, h = camHat([...P, P[0]], YN, 0, L, 0.03); h.P.pop(); h.N.pop(); return h; };
    for (const nok of [[[-1.112, 1.1105], [-0.916, 1.1075], [-0.922, 1.0750], [-1.114, 1.0790]], [[-0.104, 1.0865], [0.092, 1.0790], [0.085, 1.0490], [-0.110, 1.0555]]]) derz(boya, ayr, kapaliHat(nok, 0.009), { L, gen: 0.0030, kapali: true });
    derz(boya, ayr, kapaliHat([[-1.523, 1.107], [-1.437, 1.107], [-1.398, 1.091], [-1.388, 1.043], [-1.415, 0.988], [-1.500, 0.949], [-1.573, 0.950], [-1.592, 0.971], [-1.587, 1.062]], 0.030), { L, gen: 0.0030, kapali: true, yan: -1 });
    if (!az) for (const s of [1, -1]) { const p = YN(0.0, 1.0665), n = normal(p, 0); ayr.ayar('#1b1d20', M.SATEN); ayr.geo(new THREE.CylinderGeometry(0.0042, 0.0042, 0.002, 14).rotateZ(Math.PI / 2).translate(s * (p[0] + n[0] * 0.001), p[1], p[2] + 0.075)); }
  }

  // ============================ 8) AYNA, SPOYLER, ANTEN, SİLECEK ============================
  const yanAynalar = L > 0 || !mobil ? aynaKur(boya, ayr, L, KARA) : [];
  spoylerKur(boya, ayr, L, KARA);
  if (L > 0) { // köpek balığı yüzgeci anten
    const n = az ? 4 : 12, z0 = -1.60, boy = 0.165, KE = az ? 6 : 14; KARA();
    yaz(boya, orgu(n + 1, KE, (i, j) => { const t = i / n, z = z0 - boy * t, h = 0.050 * Math.pow(Math.min(1, t * 1.02), 1.35) * (1 - Math.pow(t, 9)), w = 0.030 * Math.pow(Math.sin(Math.PI * (0.10 + 0.86 * t)), 0.7), a = j / (KE - 1) * Math.PI, c = Math.cos(a), s = Math.sin(a); const x = w * Math.sign(c) * Math.pow(Math.abs(c), 1.6 - 0.6 * (1 - s)); return [x, ustY(Math.abs(x), z) - 0.002 + h * Math.pow(s, 1.25), z]; }, { bak: [0, 1, 0] }), { yan: 1 });
  }
  if (L > 0 && !sade) { // silecekler: kaputun arkasındaki boşlukta yatar
    const on = (x, ze, h) => { let z = ze; for (let i = 0; i < 8; i++) z = ze - (camEz(Math.abs(x), z) - z); const p = [Math.abs(x), ustY(x, z), z], n = normal(p, 1); return [x + Math.sign(x || 1) * n[0] * h, p[1] + n[1] * h, z + n[2] * h]; };
    ayr.ayar('#0b0c0d', M.SIYAH);
    for (const [xa, xb] of [[0.66, 0.03], [-0.02, -0.64]]) { const n = L === 2 ? 9 : 3; for (let i = 0; i < n; i++) { const X = (k) => xa + (xb - xa) * k / n, Zz = (k) => 0.962 - 0.030 * k / n; ayr.boru(on(X(i), Zz(i), 0.006), on(X(i + 1), Zz(i + 1), 0.006), 0.0062, az ? 4 : 7); } const k = on(xa, 0.978, -0.002); ayr.geo(new THREE.CylinderGeometry(0.014, 0.017, 0.022, az ? 6 : 14).translate(k[0], k[1], k[2])); }
  }

  RENKLI(); yaz(boya, g); // kalan sac

  // ============================ 9) PLAKALAR ============================
  const plakaYerleri = [{ x: 0, y: 0.5375, z: kabukZ(true, 0, 0.54) + 0.010, arka: false }, { x: 0, y: 0.800, z: yuz.plakaZ, arka: true }];
  ayr.ayar('#08090a', M.SIYAH);
  for (const pl of plakaYerleri) { const d = pl.arka ? -1 : 1; for (const [w, h, a, b] of [[0.2635, 0.0585, 0.010, 0.0015], [0.17, 0.040, 0.030, 0.009]]) ayr.kutu(-w, w, pl.y - h, pl.y + h, Math.min(pl.z - d * a, pl.z - d * b), Math.max(pl.z - d * a, pl.z - d * b)); }
  if (sade) { ayr.ayar('#eeece4', M.PLASTIK); for (const pl of plakaYerleri) { const d = pl.arka ? -1 : 1; ayr.kutu(-0.26, 0.26, pl.y - 0.055, pl.y + 0.055, Math.min(pl.z, pl.z + d * 0.003), Math.max(pl.z, pl.z + d * 0.003)); } }
  const plakaGeo = sade ? null : (() => {
    const P = [], N = [], U = [];
    for (const { x, y, z, arka } of plakaYerleri) { const w = arka ? -0.26 : 0.26, h = 0.055, a = [x - w, y - h, z], b = [x + w, y - h, z], c = [x + w, y + h, z], d = [x - w, y + h, z]; P.push(...a, ...b, ...c, ...a, ...c, ...d); for (let i = 0; i < 6; i++) N.push(0, 0, arka ? -1 : 1); U.push(0, 0, 1, 0, 1, 1, 0, 0, 1, 1, 0, 1); }
    const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); q.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); q.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); q.computeBoundingSphere(); return q;
  })();

  // ============================ 10) TEKERLEKLER ============================
  const yerler = [[IZ, ON_AKS], [-IZ, ON_AKS], [IZ, ARKA_AKS], [-IZ, ARKA_AKS]], onlar = [], tekerler = [];
  let tekerOfsetAyarla = () => {}, tekerM = null;
  if (sade) { const ty = tekerYigini(L, true); yerler.forEach(([x, z], i) => { const m = new THREE.Matrix4().makeTranslation(x, R_TEKER, z); if (i % 2) m.multiply(new THREE.Matrix4().makeRotationY(Math.PI)); ayr.ekle(ty, m); }); }
  else {
    const uTek = { value: [new THREE.Vector4(0, 0, 1, 1), new THREE.Vector4(0, 0, 1, -1), new THREE.Vector4(0, 0, 1, 1), new THREE.Vector4(0, 0, 1, -1)] };
    tekerM = tekerMalzemesi(uTek);
    const tekerIM = new THREE.InstancedMesh(tekerYigini(L).geometri({ sabit: true }), tekerM, 4), _m = new THREE.Matrix4(); tekerIM.name = 'buyuksuv_tekerler';
    yerler.forEach(([x, z], i) => { tekerIM.setMatrixAt(i, _m.makeTranslation(x, R_TEKER, z)); }); tekerIM.instanceMatrix.needsUpdate = true;
    tekerIM.computeBoundingBox(); tekerIM.computeBoundingSphere(); tekerIM.frustumCulled = false; tekerIM.castShadow = !mobil; tekerIM.receiveShadow = true; grup.add(tekerIM);
    const vekilGeo = new THREE.BufferGeometry(), vekil = () => { const m = new THREE.Mesh(vekilGeo, tekerM); m.visible = false; m.userData.yaricap = R_TEKER; return m; }; // dönme vekilleri (oyun döngüsü rotation yazar)
    for (const [x, z] of yerler.slice(0, 2)) { const mil = new THREE.Group(); mil.position.set(x, R_TEKER, z); grup.add(mil); const v = vekil(); mil.add(v); onlar.push(mil); tekerler.push(v); }
    { const v = vekil(); v.position.set(0, R_TEKER, ARKA_AKS); grup.add(v); tekerler.push(v); }
    tekerIM.onBeforeRender = () => { const [a, b] = onlar, [sa, sb, sr] = tekerler, u = uTek.value; u[0].x = a.rotation.y; u[0].y = sa.rotation.x; u[1].x = b.rotation.y; u[1].y = -sb.rotation.x; u[2].x = 0; u[2].y = sr.rotation.x; u[3].x = 0; u[3].y = -sr.rotation.x; };
    tekerOfsetAyarla = (dy) => { yerler.forEach(([x, z], i) => tekerIM.setMatrixAt(i, _m.makeTranslation(x, R_TEKER + (dy[i] || 0), z))); tekerIM.instanceMatrix.needsUpdate = true; };
  }

  const kabin = opak ? null : buyuksuvKabin({ sec, mobil, az, grup, ayr, ayrM, lamba, uSabit, yanAynalar }, { sera, cerceve, duvar: icDuvar });
  kabin?.bitir([boya.P, ayr.P]);
  // ============================ 11) ÇİZİMLER ============================
  const boyaMesh = new THREE.Mesh(boya.geometri(), boyaM); boyaMesh.name = 'buyuksuv_boya'; boyaMesh.castShadow = boyaMesh.receiveShadow = true;
  const ayrMesh = new THREE.Mesh(ayr.geometri(), ayrM); ayrMesh.name = 'buyuksuv_ayrinti'; ayrMesh.castShadow = !mobil; ayrMesh.receiveShadow = true; grup.add(boyaMesh, ayrMesh);
  const ortamListe = [[boyaM, 1.0], [ayrM, 1.0]]; let plakaMesh = null;
  if (cam.length) {
    const P = new Float32Array(cam.length * 3), N = new Float32Array(cam.length * 3), Cc = new Float32Array(cam.length * 4); cam.forEach((v, i) => { P.set(v.p, i * 3); N.set(v.n, i * 3); Cc.set(v.c, i * 4); });
    const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.BufferAttribute(P, 3)); q.setAttribute('normal', new THREE.BufferAttribute(N, 3)); q.setAttribute('color', new THREE.BufferAttribute(Cc, 4)); q.computeBoundingSphere();
    const m = new THREE.Mesh(q, camM); m.name = 'buyuksuv_cam'; m.renderOrder = 2; m.castShadow = m.receiveShadow = false; grup.add(m); ortamListe.push([camM, 1.35]);
  }
  if (!sade) { plakaMesh = new THREE.Mesh(plakaGeo, plakaMalz(plakaYazi)); plakaMesh.name = 'buyuksuv_plaka'; plakaMesh.castShadow = false; grup.add(plakaMesh); ortamListe.push([tekerM, 1.0]); }
  if (kabin) ortamListe.push([kabin.malzeme, 1]);
  ortamBagla(boyaMesh, ortamListe); lamba.guncelle({});

  return {
    grup, tekerler, onlar, tekerNoktalari: sade ? undefined : yerler.map(([x, z]) => [x, z]), tekerYaricap: R_TEKER, tekerOfsetAyarla: sade ? undefined : tekerOfsetAyarla,
    farNoktalari, stopNoktalari, surusAyar: { ...(bilgi?.surusAyar ?? BUYUKSUV_SURUS), tekerYaricap: R_TEKER, aks: ON_AKS - ARKA_AKS },
    ...(kabin && { direksiyon: kabin.direksiyon, ibreler: kabin.ibreler, kabinGoz: kabin.kabinGoz,
      icGorunum: kabin.icGorunum, kollariGuncelle: kabin.kollariGuncelle, aynalar: kabin.aynalar }),
    renkAyarla(css) { if (css) boyaM.color.copy(C(css)); },
    plakaAyarla(yazi) { if (!plakaMesh) return; plakaMesh.material = plakaMalz(String(yazi ?? plakaYazi).toUpperCase().trim().slice(0, 12) || plakaYazi); },
    lambalar(durum) { lamba.guncelle(durum); }, farlar: (gece) => lamba.guncelle({ far: gece ? 1 : 0, ic: !!gece }),
  };
}

// ---------------------------------------------------------------------------------------------
// Yan ayna: üstü yuvarlak kabuk, altında siyah tabla ve ince sinyal şeridi, kapıya oturan siyah ayak
// ---------------------------------------------------------------------------------------------
export const AYNA = { x: 0.986, y: 1.290, z: 0.465, w: 0.118, h: 0.080 };
function aynaKur(boya, ayr, L, KARA) {
  const { x: cx, y: cy, z: cz, w, h } = AYNA, az = L < 2, n = [8, 14, 40][L];
  // kesit: öne bakan kabuk; f = 0 dış uç, π/2 üst. Üst yarım elips, alt düz (tablaya oturur)
  const KES = az ? [[-0.050, 0.96], [-0.030, 1], [0.040, 0.86], [0.078, 0]] : [[-0.0535, 0.930], [-0.0560, 0.965], [-0.0520, 0.995], [-0.0300, 1.0], [-0.005, 0.985], [0.020, 0.940], [0.042, 0.850], [0.060, 0.700], [0.072, 0.500], [0.079, 0.250], [0.081, 0]];
  const sup = (f) => { const c = Math.cos(f), s = Math.sin(f), p = (q, e) => Math.sign(q) * Math.pow(Math.abs(q), e); return [p(c, 0.80) * w, s >= 0 ? p(s, 0.80) * h : p(s, 0.35) * h * 0.26]; };
  const egik = (dz) => 0.16 + 0.14 * yumusak(0.020, -0.050, dz); // arka ağız sürücüye doğru daha eğik
  const kabuk = orgu(KES.length, n, (i, j) => { const [dz, k] = KES[i], [x, y] = sup(j / n * Math.PI * 2); return [cx + x * k, cy + y * k + (1 - k) * -0.012, cz + dz - egik(dz) * x - 0.02 * Math.abs(x) / w]; }, { kapali: true, son: false });
  KARA(); yaz(boya, kabuk);
  // cam: kabuğun içine gömülü, sürücünün gözüne ayarlı düzlem (iki yanda başka eğik); gerçek ayna bunun üstüne biner
  const aynalar = [];
  for (const s of [1, -1]) {
    const t = aynaTabani([s * cx, cy + 0.026, cz], GOZ, [s * 0.16, -0.045, -1]), zD = (x, y) => t.c.z - (t.n.x * (x - t.c.x) + t.n.y * (y - t.c.y)) / t.n.z;
    const agiz = Array.from({ length: n }, (_, j) => { const [x, y] = sup(j / n * Math.PI * 2); return [s * (cx + x * 0.93), cy + y * 0.93, cz - 0.0535 - egik(-0.0535) * x - 0.02 * Math.abs(x) / w]; });
    t.c.z += Math.max(...agiz.map((p) => p[2] - zD(p[0], p[1]))) + 0.0035;
    const kn = agiz.map((p) => { const x = s * cx + (p[0] - s * cx) * 0.985, y = cy + 0.026 + (p[1] - cy - 0.026) * 0.975; return [x, y, zD(x, y)]; }), nn = t.n.toArray(), o = [t.c.x, t.c.y, t.c.z], ucC = [], ucD = [];
    for (let j = 0; j < n; j++) {
      const k = (j + 1) % n, m = birim([o[0] - (kn[j][0] + kn[k][0]) / 2, o[1] - (kn[j][1] + kn[k][1]) / 2, 0]); ucC.push(...dogru([o, kn[j], kn[k]], [nn, nn, nn]));
      ucD.push(...dogru([agiz[j], agiz[k], kn[k]], [m, m, m]), ...dogru([agiz[j], kn[k], kn[j]], [m, m, m]));
    }
    ayr.ayar('#9aa4ae', M.KROM); yaz(ayr, ucC, { yan: 1 }); ayr.ayar('#0b0c0d', M.DOKULU); yaz(ayr, ucD, { yan: 1 });
    const uv = kn.map((p) => { const q = [p[0] - o[0], p[1] - o[1], p[2] - o[2]]; return [q[0] * t.u.x + q[1] * t.u.y + q[2] * t.u.z, q[0] * t.v.x + q[1] * t.v.y + q[2] * t.v.z]; }), en = [0, 1].map((e) => [Math.min(...uv.map((q) => q[e])), Math.max(...uv.map((q) => q[e]))]), or = en.map(([a, b]) => (a + b) / 2);
    aynalar.push({ c: t.c.clone().addScaledVector(t.u, or[0]).addScaledVector(t.v, or[1]).addScaledVector(t.n, 0.0012), u: t.u, v: t.v, n: t.n, w: en[0][1] - en[0][0], h: en[1][1] - en[1][0], kenar: uv.map(([a, b]) => [a - or[0], b - or[1]]), disbukey: 1.9 });
  }
  if (!az) for (const s of [1, -1]) { // tablanın üstündeki ince sinyal şeridi (dış yarı)
    const P = [], N = []; for (let i = 0; i <= 22; i++) { const f = 0.02 + 1.30 * i / 22, c = Math.cos(f), q = Math.sin(f), x = c * w * 1.016; P.push([s * (cx + x), cy - 0.0330, cz + q * 0.0815 * 1.016 - 0.16 * x - 0.02 * Math.abs(x) / w]); N.push([s * c, 0, q]); }
    ayr.ayar('#ffb860', M.LED, s > 0 ? K.SOL : K.SAG); yaz(ayr, seritUc({ P, N }, -0.0026, 0.0026, 0.0009), { yan: 1 });
  }
  { // ayak: kapının üst köşesine oturan siyah kaide, dışarı uzanan yassı kol, kabuğun altındaki tabla
    const m = az ? 6 : 24, KESIT = (f, a, b) => { const c = Math.cos(f), q = Math.sin(f), e = 0.62; return [Math.sign(c) * Math.pow(Math.abs(c), e) * a, Math.sign(q) * Math.pow(Math.abs(q), e) * b]; };
    // [z, y, yarı boy, yarı yükseklik, saca göre yükseklik] kapı sacına oturan taban; [x, y, z, yarı boy, yarı yükseklik] kol
    const taban = [[0.615, 1.1480, 0.086, 0.0270, -0.004], [0.615, 1.1480, 0.084, 0.0262, 0.003], [0.608, 1.1530, 0.075, 0.0215, 0.0095]], kol = [[0.953, 1.1710, 0.590, 0.061, 0.0170], [0.971, 1.1910, 0.566, 0.053, 0.0148], [0.990, 1.2090, 0.538, 0.047, 0.0130], [1.012, 1.2250, 0.505, 0.040, 0.0115], [1.030, 1.2320, 0.490, 0.034, 0.0100]];
    const H = az ? [taban[0], kol[0], kol[2], kol[4]] : [...taban, ...kol];
    KARA(); yaz(boya, orgu(H.length, m, (i, j) => { const q = H[i], f = j / m * Math.PI * 2; if (!taban.includes(q)) { const [u, v] = KESIT(f, q[3], q[4]); return [q[0], q[1] + v, q[2] + u]; } const [u, v] = KESIT(f, q[2], q[3]), p = YN(q[0] + u, q[1] + v), n = normal(p, 0); return p.map((w, k) => w + n[k] * q[4]); }, { kapali: true, son: true }));
    const T = az ? [[-0.0200, 0.90], [-0.0240, 1.01], [-0.0600, 0.98], [-0.0800, 0.70]] : [[-0.0190, 0.90], [-0.0200, 0.990], [-0.0225, 1.012], [-0.0250, 1.016], [-0.0480, 1.010], [-0.0620, 0.975], [-0.0720, 0.900], [-0.0785, 0.770], [-0.0815, 0.550], [-0.0825, 0.050]], k = az ? 12 : 44;
    yaz(boya, orgu(T.length, k, (i, j) => { const f = j / k * Math.PI * 2, c = Math.cos(f), q = Math.sin(f), [dy, r] = T[i], x = c * w * r, dz = q >= 0 ? q * 0.0815 : -Math.pow(-q, 0.30) * 0.0545; return [cx + x, cy + dy - 0.05 * x * (dy < -0.04 ? 1 : 0), cz + dz * r - egik(dz) * x - 0.02 * Math.abs(x) / w]; }, { kapali: true, keskin: [], bas: true }));
  }
  return aynalar;
}

// Tavan ucundaki spoyler: tavanı uzatır, altı cama döner; üçüncü stop altında. Kesit yan uçta gövdeye kapanır
function spoylerKur(boya, ayr, L, KARA) {
  const az = L < 2, n = [5, 9, 30][L], X1 = 0.655, KE = az ? [[0, 0], [0.55, 0], [0.90, -0.004], [1, -0.030], [0.93, -0.064]] : [[0, 0], [0.18, 0], [0.36, 0], [0.54, 0], [0.70, -0.0004], [0.82, -0.0022], [0.91, -0.0072], [0.968, -0.0170], [0.995, -0.0300], [1.0, -0.0410], [0.985, -0.0530], [0.955, -0.0620], [0.910, -0.0665]], ALT = az ? 1 : 3; // alt yüz uçtan arka camın üst kenarına döner
  const ucZ = (x) => -2.262 + 0.085 * Math.pow(x / 0.58, 3), y0 = (x) => 1.6140 - 0.030 * (x / 0.6) ** 2.4;
  const kokZ = (x) => { let z = -1.70; for (let k = 0; k < 40 && kabukX(z - 0.012, ustY(x, z - 0.012)) > x + 0.012; k++) z -= 0.012; return Math.max(z, -2.02) + 0.03; }; // tavanın bittiği yerin biraz önü
  const X = Array.from({ length: n + 1 }, (_, i) => X1 * Math.sin(i / n * Math.PI / 2)), kz = X.map(kokZ);
  KARA(); yaz(boya, orgu(n + 1, KE.length + ALT, (i, jj) => {
    const j = Math.min(jj, KE.length - 1), x = X[i], t = x / X1, s = Math.sqrt(Math.max(0, 1 - Math.pow(t, 7))), a = kz[i], b = a - 0.06 + (ucZ(x) - a + 0.06) * s, u = KE[j][0], z = a + (b - a) * u, w = u * u * (3 - 2 * u), ust = (ustY(x, a) + 0.0012) * (1 - w) + (ustY(x, a) + (y0(x) - ustY(x, a)) * s) * w;
    const y = ust + KE[j][1] * (0.35 + 0.65 * s), k = (jj - j) / ALT; if (!k) return [x, y, z];
    const yb = y - 0.004; return [x, y + (yb - y) * k, z + (Math.max(z, kabukZ(false, x, yb) - 0.0005) - z) * k];
  }, { bak: null }));
  if (L > 0) { ayr.ayar('#7d0a12', M.LENS, K.STOP); yaz(ayr, orgu(az ? 3 : 9, 2, (i, j) => { const x = 0.20 * i / (az ? 2 : 8); return [x, y0(x) - 0.0595 + 0.013 * j, ucZ(x) + 0.0065 - 0.0062 * j - 0.0025]; }, { bak: [0, -0.2, -1] })); }
}
