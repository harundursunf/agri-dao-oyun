// Uzun yol otobüsünün içi (13 m, 2+1, 45 yolcu): iç kaplama, salon, koltuklar, yolcular, basamaklar, bagajın içi; şoför yeri ve
// ekranlar otobus-kokpit.js'te. Dış gövde arac-otobus.js; ikisi otobus-olcu.js'teki sayılara oturur.
//   otobusIcKur({ mobil, sade, grup, lamba, uSabit, hat, tur, yanAynalar }) → { direksiyon, ibreler, kabinGoz, icGorunum, kollariGuncelle,
//     aynalar, koltuklar, yolcuAyarla(n), kapiDurum(t), degis(alan, deger), malzemeler, cizim }
//   Ağlarını grup'a kendisi ekler, ortam yansımasını kendisi bağlar. En çok 5 çizim: iç mekân, direksiyon, koltuk + yolcu
//   (tek InstancedMesh, 45 örnek), ekranlar ve aynalar (bu ikisi yalnız kabin kamerasında). Sürücü ayrıca (glb-surucu.js).
//   yolcuAyarla(n): koltuklar dizisindeki ilk n yer dolar (sıra karışıktır: yolcular salona dağılır). Yolcu köşeleri aynı ağdadır;
//   otobüs boşken geometri yalnız koltuğu çizer, doluyken gölgelendirici dolmayan örneklerin yolcusunu çizmez.
//   Gece salon ışığı yeni lamba değildir: K.IC kanalı yanınca döşemenin kendi rengi ılık parlar (salonIsigi).
// Yerel eksenler: +Z ileri, +X sol (sürücü), +Y yukarı.
import * as THREE from './lib/three.module.js';
import { Yigin, M, K, ayrintiMalzemesi, ortamBagla } from './arac-ortak.js';
import { aracIciKur, Ag, fotoIcMalzemesi, gercekciDireksiyonGeometrisi, MALZ, C } from './arac-ic.js';
import { icYiginHazirla } from './arac-ic-kur.js';
import { yuzeyOr, koltukKur } from './arac-kokpit.js';
import { kabinIsikUniform, kabinIsikHesapla } from './kabin-isik.js';
import { aynaKur, aynaTabani } from './arac-ayna.js';
import * as OL from './otobus-olcu.js';
import { otobusEkranKur, soforYeriKur, yuz, ikiYuz } from './otobus-kokpit.js';

const { OLCU, onYuz, yanYuz } = OL, camAltSofor = (z) => OL.soforCamAlt?.(z) ?? OLCU.SOFOR_CAM_ALT;
const GOZ = [0.64, 1.91, 5.12], R = 0.225, KOLON = { ileri: 0.48, asagi: 0.40, egim: 0.66 };
const TB = OLCU.TABAN, ST = OLCU.SOFOR_TABAN, TV = OLCU.TAVAN, W = OLCU.IC_EN, ZA = -6.23, ZO = 4.75, KOLTUK_Y = TB + 0.45, KO = OLCU.KAPI_ORTA, KN = OLCU.KAPI_ON;
export const IC_DIREK = [3.25, 1.70, 0.15, -1.40, -2.95, -4.50]; // salon camlarının iç direkleri
const RENK = { duvar: '#8d8a84', duvarAlt: '#4c5058', tavan: '#d5d0c4', raf: '#c9c4b8', rafAlt: '#a8a49a', hali: '#232c3c', haliOrta: '#2c3a52', perde: '#b98d5a', pervaz: '#26282d', ahsap: '#5a4030', saten: '#a9afb6', deri: '#262b34', kumas: '#33486a', dikis: '#c98a3c', basamak: '#2a2c30' };

// Koltuk yerleri: solda tekli 14 sıra; sağda ikili 9 + 4 sıra (arada orta kapı); arkada beşli sıra. Dizi dolma sırasındadır.
const YERLER = (() => {
  const L = []; for (let i = 0; i < 14; i++) L.push({ x: 0.880, z: 4.29 - i * 0.7015, e: 1 });
  for (let i = 0; i < 9; i++) for (const x of [-0.330, -0.900]) L.push({ x, z: 4.29 - i * 0.660, e: 1 });
  for (let i = 0; i < 4; i++) for (const x of [-0.330, -0.900]) L.push({ x, z: -2.66 - i * 0.72, e: 1 });
  for (const x of [0.952, 0.476, 0, -0.476, -0.952]) L.push({ x, z: -5.60, e: 0.84 });
  const sira = (k, i) => (4.4 - k.z) * 0.62 + ((i * 47) % 45) * 0.115 + (k.x === 0 ? 3 : 0); // önce önler dolar, araları açık kalır
  return L.map((k, i) => ({ x: k.x, y: KOLTUK_Y, z: k.z, e: k.e, s: sira(k, i) })).sort((a, b) => a.s - b.s);
})();

// ---------------------------------------------------------------------------------------------
// Koltuk (yerel: minderin üst ortası 0; taban y = −0,45)
// ---------------------------------------------------------------------------------------------
function koltukCiz(Y, az) {
  const HW = 0.242, ON = az ? [-1, -0.66, 0.66, 1] : [-1, -0.80, -0.60, 0, 0.60, 0.80, 1], AR = az ? [0.8, -0.8] : [0.92, 0.5, -0.5, -0.92], n = ON.length + AR.length;
  const kumasMi = (c) => c < ON.length - 1 && Math.abs((ON[c] + ON[c + 1]) / 2) < 0.6, kabar = (u) => (Math.abs(u) > 0.75 ? 1 : 0) * (Math.abs(u) < 0.95 ? 1 : 0.5);
  const boya = (r, c) => { if (kumasMi(c)) Y.ayar(RENK.kumas, M.KUMAS, K.YOK, MALZ.KUMAS); else Y.ayar(RENK.deri, M.DERI); };
  const nz = az ? 2 : 3; // minder
  yuzeyOr(Y, nz, n, (r, c) => {
    const t = r / (nz - 1), uc = t > 0.99 ? 1 : 0, z = -0.205 + 0.475 * t;
    if (c < ON.length) { const u = ON[c]; return [-u * HW * (1 - 0.04 * uc), 0.004 + 0.034 * kabar(u) * (az ? 0.6 : 1) - 0.050 * uc * (az ? 0.5 : 1) - 0.026 * Math.pow(Math.abs(u), 8), z]; }
    return [-AR[c - ON.length] * HW, -0.115 + 0.02 * uc, z - 0.02 * uc];
  }, { kapali: true, uc: 'son', boya });
  // sırtlık: geriye yatık, yanakları öne kabarık, başa doğru daralır
  const m = new THREE.Matrix4().makeTranslation(0, -0.05, -0.198).multiply(new THREE.Matrix4().makeRotationX(-0.19)), SR = az ? [0, 0.55, 0.835] : [0, 0.30, 0.60, 0.80, 0.845];
  yuzeyOr(Y, SR.length, n, (r, c) => {
    const y = SR[r], t = y / 0.845, w = HW * (1 - 0.20 * Math.max(0, (t - 0.62) / 0.38)), us = t > 0.98 ? 1 : 0;
    if (c < ON.length) { const u = ON[c]; return [-u * w * (1 - 0.06 * us), y, 0.030 + 0.052 * kabar(u) * (1 - 0.55 * t) + 0.014 * Math.exp(-((t - 0.3) ** 2) / 0.03) - 0.030 * us - 0.022 * Math.pow(Math.abs(u), 8)]; }
    return [-AR[c - ON.length] * w, y - 0.01 * us, -0.066 + 0.030 * t];
  }, { kapali: true, mat: m, uc: 'son', boya: (r, c) => { if (c >= ON.length - 1) Y.ayar('#3a3e46', M.PLASTIK); else if (!az && r === 1 && kumasMi(c)) Y.ayar('#8a6a3e', M.KUMAS, K.YOK, MALZ.KUMAS); else boya(r, c); } });
  const p = (x, y, z) => new THREE.Vector3(x, y, z).applyMatrix4(m).toArray(), on = (x, y0, y1, z) => yuz(Y, p(-x, y0, z), p(x, y0, z), p(x, y1, z), p(-x, y1, z), [0, 0, 1]);
  // baş yastığı ve örtüsü (krem, kehribar şeritli)
  Y.ayar('#e8e0cd', M.KUMAS, K.YOK, MALZ.KUMAS);
  if (az) on(0.150, 0.600, 0.800, 0.056); else { Y.yKutu(0, 0.715, 0.046, 0.310, 0.185, 0.072, 0.030, 2, m); Y.ayar(RENK.dikis, M.KUMAS, K.YOK, MALZ.DUZ); on(0.128, 0.646, 0.656, 0.0835); }
  // arka yüz: ekran, file cep, katlı masa
  const zb = (y) => -0.0685 + 0.030 * y / 0.845, ar = (x0, y0, x1, y1, o) => yuz(Y, p(x0, y0, zb(y0) - o), p(x1, y0, zb(y0) - o), p(x1, y1, zb(y1) - o), p(x0, y1, zb(y1) - o), [0, 0, -1]);
  Y.ayar('#0b0f16', M.EKRAN, K.YOK, MALZ.DUZ); ar(-0.120, 0.475, 0.120, 0.625, 0.006); Y.ayar('#16406e', M.EKRAN, K.EKRAN, MALZ.DUZ); ar(-0.108, 0.487, 0.108, 0.613, 0.008);
  if (!az) {
    const g = (a, b) => p(a, b, zb(b) - 0.0092); Y.ayar('#d8e6f2', M.EKRAN, K.EKRAN, MALZ.DUZ); Y.ucgen(g(-0.075, 0.495), g(-0.012, 0.575), g(0.055, 0.495), [0, 0, -1]); Y.ayar('#ffb03a', M.EKRAN, K.EKRAN, MALZ.DUZ); ar(0.060, 0.590, 0.098, 0.600, 0.0092);
    Y.ayar('#1c1f25', M.KUMAS, K.YOK, MALZ.KUMAS); Y.yKutu(0, 0.215, zb(0.215) - 0.012, 0.340, 0.190, 0.030, 0.010, 1, m); Y.ayar('#4a4f58', M.PLASTIK); Y.yKutu(0, 0.395, zb(0.395) - 0.008, 0.330, 0.100, 0.020, 0.006, 1, m);
  }
  // kolçaklar, ayak, ayak demiri
  for (const s of [1, -1]) { Y.ayar('#1d2026', M.DERI); if (az) { Y.kutu(s * 0.250 - 0.020, s * 0.250 + 0.020, 0.170, 0.205, -0.25, 0.17); continue; } Y.yKutu(s * 0.250, 0.188, -0.035, 0.042, 0.038, 0.425, 0.014, 1); Y.ayar('#2c3037', M.PLASTIK); const x = s * 0.262; yuz(Y, [x, -0.02, -0.16], [x, 0.172, -0.16], [x, 0.172, -0.09], [x, -0.02, -0.09], [s, 0, 0]); yuz(Y, [x, -0.02, -0.09], [x, 0.172, -0.09], [s * 0.232, 0.172, -0.09], [s * 0.232, -0.02, -0.09], [0, 0, 1]); }
  Y.ayar('#22252b', M.PLASTIK); if (az) { Y.kutu(-0.20, 0.20, -0.45, -0.11, -0.10, 0.10); return; }
  Y.yKutu(0, -0.140, 0.02, 0.43, 0.06, 0.40, 0.012, 1); Y.kutu(-0.050, 0.050, -0.45, -0.16, -0.13, 0.14);
  Y.ayar(RENK.saten, M.SATEN); Y.kutu(-0.19, 0.19, -0.325, -0.305, -0.355, -0.335); for (const s of [1, -1]) ikiYuz(Y, [s * 0.165, -0.315, -0.345], [s * 0.180, -0.315, -0.345], [s * 0.180, -0.150, -0.160], [s * 0.165, -0.150, -0.160], [0, 1, 1]);
}

// ---------------------------------------------------------------------------------------------
// Oturan yolcu. isaret (aKisi): 1 üst giysi, 2 alt giysi, 3 ten, 6 kendi rengi (ayakkabı), 7 baş, 8 kasket siperi, 9 kulak. Taban renk
// gridir; gerçek renk örnekten gelir (GRI'ye bölünerek çarpılır). Baş tek ağdır: saç, kasket, başörtüsü ve uzun saç aynı köşelerin
// gölgelendiricide şişirilmesidir (basYer), yüz ile saç çizgisi pikselde boyanır (yuzBoya); ek üçgen ve çizim yoktur.
// tip: 0 kısa saç, 1 başörtüsü, 2 kasket, 3 uzun saç. Baş merkezi (0; 0,690; -0,115).
// ---------------------------------------------------------------------------------------------
const GRI = '#808080';
function yolcuCiz(Y, az, isaret) {
  const geri = (y) => -0.055 - 0.155 * y, kum = () => Y.ayar(GRI, M.KUMAS, K.YOK, MALZ.KUMAS), D = MALZ.DUZ;
  // koltuğa bakan yüz açık bırakılır: 0…1 arası sütunlar önden dolanır
  const yay = (c, n, pay) => (-pay + (1 + 2 * pay) * c / (n - 1)) * Math.PI;
  // eklemli uzuv: merkezler boyunca halka; eklemde halka iki yönün ortasına dik durur, dirsek ve diz kırılmaz. acik: yalnız üst/ön yarı
  const uzuv = (L, k, acik = false) => { const P = L.map((p) => new THREE.Vector3(p[0], p[1], p[2])), yon = P.map((p, i) => P[Math.min(P.length - 1, i + 1)].clone().sub(P[Math.max(0, i - 1)]).normalize()); yuzeyOr(Y, L.length, k, (r, c) => { const f = acik ? yay(c, k, 0.14) : c / k * Math.PI * 2, u = new THREE.Vector3(1, 0, 0).addScaledVector(yon[r], -yon[r].x).normalize(), v = new THREE.Vector3().crossVectors(yon[r], u); return P[r].clone().addScaledVector(u, Math.cos(f) * L[r][3]).addScaledVector(v, Math.sin(f) * L[r][3]).toArray(); }, acik ? { bak: [L[0][0], 1.2, 1.6] } : { kapali: true }); };
  isaret(1); kum();
  { const L = az ? [[0, 0.178, 0.125], [0.34, 0.188, 0.112], [0.470, 0.150, 0.086], [0.536, 0.058, 0.052]] : [[0, 0.172, 0.128], [0.31, 0.184, 0.120], [0.432, 0.178, 0.102], [0.496, 0.128, 0.078], [0.536, 0.060, 0.056]], n = az ? 4 : 6; yuzeyOr(Y, L.length, n, (r, c) => { const [y, w, d] = L[r], f = yay(c, n, 0.14); return [Math.cos(f) * w, y, geri(y) + Math.sin(f) * d]; }, { bak: [0, 0.3, 4] }); }
  for (const s of [1, -1]) uzuv(az ? [[s * 0.120, 0.436, -0.122, 0.032], [s * 0.222, 0.215, -0.050, 0.054], [s * 0.100, 0.118, 0.185, 0.034]] : [[s * 0.120, 0.468, -0.126, 0.028], [s * 0.180, 0.408, -0.114, 0.053], [s * 0.229, 0.180, -0.016, 0.049], [s * 0.098, 0.118, 0.186, 0.032]], 4);
  isaret(2); kum(); for (const s of [1, -1]) uzuv(az ? [[s * 0.088, 0.055, -0.06, 0.086], [s * 0.100, 0.070, 0.290, 0.070], [s * 0.100, -0.415, 0.200, 0.050]] : [[s * 0.088, 0.055, -0.05, 0.084], [s * 0.099, 0.064, 0.288, 0.072], [s * 0.100, -0.392, 0.195, 0.047]], az ? 3 : 4, true);
  if (!az) { isaret(6); Y.ayar('#1c1c1f', M.LASTIK); for (const s of [1, -1]) { const a = s * 0.100 - 0.043, b = s * 0.100 + 0.043, u = -0.372, d = -0.449, z0 = 0.130, z2 = 0.345, y = -0.412; yuz(Y, [a, u, z0], [b, u, z0], [b, y, z2], [a, y, z2], [0, 1, 0.3]); yuz(Y, [a, y, z2], [b, y, z2], [b, d, z2], [a, d, z2], [0, 0, 1]); for (const [x, q] of [[a, -1], [b, 1]]) yuz(Y, [x, d, z0], [x, u, z0], [x, y, z2], [x, d, z2], [q, 0, 0]); } }
  isaret(3); Y.ayar(GRI, [0.62, 0], K.YOK, D);
  for (const s of [1, -1]) if (az) Y.geo(new THREE.ConeGeometry(0.036, 0.085, 3, 1, true).rotateX(1.45).translate(s * 0.092, 0.112, 0.218)); else Y.geo(new THREE.SphereGeometry(0.038, 4, 2).scale(0.86, 0.80, 1.25).rotateX(0.35).translate(s * 0.090, 0.113, 0.214));
  // baş ve boyun: önde sık, arkada seyrek sütunlar; burun ortadaki sütundur
  isaret(7); Y.ayar(GRI, [0.66, 0], K.YOK, D);
  const AC = (az ? [0, 32, 78, 135] : [0, 13, 36, 66, 100, 145]).map((g) => g * Math.PI / 180), N0 = AC.length, nk = N0 * 2 - 1, aci = (c) => (c < N0 ? AC[c] : -AC[nk - c]);
  // [yükseklik, yarı en, ön derinlik, arka derinlik, eksen kayması, burun payı]
  const HL = az ? [[0.118, 0, 0, 0, -0.008], [0.086, 0.057, 0.060, 0.068, 0], [0.024, 0.079, 0.089, 0.094, 0], [-0.034, 0.074, 0.087, 0.080, 0, 0.014], [-0.098, 0.040, 0.074, 0.054, 0], [-0.112, 0.050, 0.034, 0.050, -0.016], [-0.200, 0.055, 0.036, 0.052, -0.016]]
    : [[0.118, 0, 0, 0, -0.008], [0.099, 0.046, 0.046, 0.056, 0], [0.062, 0.073, 0.078, 0.087, 0], [0.016, 0.079, 0.088, 0.094, 0, -0.001], [-0.034, 0.074, 0.087, 0.082, 0, 0.017], [-0.058, 0.066, 0.085, 0.068, 0], [-0.100, 0.037, 0.074, 0.054, 0], [-0.113, 0.049, 0.034, 0.050, -0.016], [-0.200, 0.055, 0.036, 0.052, -0.016]];
  const nokta = (r, c) => { const [h, w, on, ar, ek, bur = 0] = HL[r], a = aci(c), cs = Math.cos(a), cene = h < -0.09 && h > -0.105 ? 0.026 * Math.min(1, Math.abs(a) / 1.7) : 0; return [Math.sin(a) * w * (cene ? 1 + 0.75 * Math.min(1, Math.abs(a) / 1.6) : 1), 0.690 + h + cene, -0.115 + ek + cs * (cs > 0 ? on : ar) + (Math.abs(a) < 0.01 ? bur : 0)]; };
  const V = HL.map((_, r) => Array.from({ length: nk }, (_, c) => nokta(r, c))), NO = V.map((s) => s.map(() => [0, 0, 0])), uc = [], ort = new THREE.Vector3();
  const ekle = (...q) => { const [a, b, c] = q.map(([r, k]) => V[r][k]), n = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]).cross(new THREE.Vector3(c[0] - a[0], c[1] - a[1], c[2] - a[2])); ort.set((a[0] + b[0] + c[0]) / 3, (a[1] + b[1] + c[1]) / 3 - 0.68, (a[2] + b[2] + c[2]) / 3 + 0.122); if (q[0][0] > 4 || q[2][0] > 4) ort.y = 0; if (n.dot(ort) < 0) { q = [q[0], q[2], q[1]]; n.negate(); } for (const [r, k] of q) for (const t of r ? [[r, k]] : V[0].map((_, i) => [0, i])) { NO[t[0]][t[1]][0] += n.x; NO[t[0]][t[1]][1] += n.y; NO[t[0]][t[1]][2] += n.z; } uc.push(q); };
  for (let r = 0; r < HL.length - 1; r++) for (let c = 0; c < nk; c++) { const d = (c + 1) % nk; if (r) ekle([r, c], [r + 1, d], [r, d]); ekle([r, c], [r + 1, c], [r + 1, d]); }
  for (const s of NO) for (const n of s) { const L = Math.hypot(...n) || 1; n[0] /= L; n[1] /= L; n[2] /= L; }
  for (const q of uc) Y.ucgen(...q.map(([r, k]) => V[r][k]), ...q.map(([r, k]) => NO[r][k]));
  // kasket siperi (alt yüzü masaüstünde), kulaklar
  isaret(8); Y.ayar(GRI, [0.9, 0], K.YOK, D);
  { const S = [-0.92, 0, 0.92], ic = (a) => [Math.sin(a) * 0.083, 0.690 + 0.054, -0.115 + Math.cos(a) * 0.088], dis = (a) => [Math.sin(a) * 0.092, 0.690 + 0.030 - 0.006 * Math.cos(a), -0.115 + 0.022 + Math.cos(a) * 0.128]; for (let i = 0; i < 2; i++) { const [a, b] = [S[i], S[i + 1]]; yuz(Y, ic(a), ic(b), dis(b), dis(a), [0, 1, 0]); if (!az) yuz(Y, ic(a), ic(b), dis(b), dis(a), [0, -1, 0]); } }
  if (!az) { isaret(9); Y.ayar(GRI, [0.66, 0], K.YOK, D); for (const s of [1, -1]) { const p = (x, h, z) => [s * x, 0.690 + h, -0.115 + z], u = p(0.0925, 0.014, -0.016), a = p(0.0755, 0.018, 0.010), b = p(0.0700, -0.034, 0.006), c = p(0.0760, 0.010, -0.022), n = [s * 0.9, 0, 0.4], uc3 = (q, w, e, m) => { const k = new THREE.Vector3(w[0] - q[0], w[1] - q[1], w[2] - q[2]).cross(new THREE.Vector3(e[0] - q[0], e[1] - q[1], e[2] - q[2])); if (k.x * m[0] + k.y * m[1] + k.z * m[2] < 0) Y.ucgen(q, e, w, m); else Y.ucgen(q, w, e, m); }; uc3(u, a, b, n); uc3(u, b, c, [s * 0.5, -0.1, -0.85]); uc3(u, c, a, [s * 0.4, 0.9, 0]); } }
}
// Yolcunun gölgelendirici işlevleri (yalnız tek sayılarla yazılır: deneme betiği aynı metni JS'e çevirip çizer)
const SAC_GLSL = `
float sacSinir(float a, float uzun) {
  float k = mix(0.067, 0.044, smoothstep(0.45, 1.00, a)); k = mix(k, -0.014, smoothstep(1.06, 1.24, a)); k = mix(k, -0.062, smoothstep(1.72, 2.00, a));
  float u = mix(0.076, -0.300, smoothstep(0.42, 1.12, a));
  return mix(k, u, uzun);
}
float yuzOval(float x, float h, float z) {
  float e = x * x / 0.0037 + (h + 0.013) * (h + 0.013) / 0.0066;
  return z < 0.0 ? 4.0 : e;
}`;
const BAS_GLSL = `
vec3 basYer(vec3 p, vec3 n, float tip) {
  float x = p.x, h = p.y - 0.690, z = p.z + 0.115, a = atan(abs(x), z), d = 0.0;
  float b = 1.0 - smoothstep(-0.112, -0.106, h), e = 1.0 - smoothstep(-0.190, -0.120, h), y = p.y, zk = p.z + 0.131, w = 0.0;
  if (tip < 0.5) d = 0.013 * smoothstep(-0.004, 0.036, h - sacSinir(a, 0.0));
  else if (tip < 1.5) { d = 0.013 * smoothstep(0.70, 1.40, yuzOval(x, h, z)); w = b; float o = max(cos(a), 0.0); x *= mix(1.0, mix(1.55, 3.35, e), w); zk *= mix(1.0, mix(1.70, 3.45, e), w); y -= w * (mix(0.0, 0.018, e) + mix(0.004, 0.036, e) * o * o); }
  else if (tip < 2.5) { d = 0.005 * smoothstep(-0.004, 0.030, h - sacSinir(a, 0.0)) + 0.015 * smoothstep(0.020, 0.060, h); y -= 0.014 * smoothstep(0.092, 0.118, h); }
  else { d = 0.015 * smoothstep(-0.004, 0.036, h - sacSinir(a, 1.0)); w = b * smoothstep(0.70, 1.15, a); x *= mix(1.0, mix(1.60, 2.10, e), w); zk *= mix(1.0, mix(1.35, 1.70, e), w); }
  d *= 1.0 - b;
  return vec3(x + n.x * d, y + n.y * d, zk - 0.131 + n.z * d);
}
vec3 basYon(vec3 p, vec3 n, float tip) {
  float h = p.y - 0.690, z = p.z + 0.115, a = atan(abs(p.x), z), b = 1.0 - smoothstep(-0.112, -0.106, h), zk = p.z + 0.131, L = max(sqrt(p.x * p.x + zk * zk), 0.001);
  float w = tip > 0.5 && tip < 1.5 ? b : tip > 2.5 ? b * smoothstep(0.70, 1.15, a) : 0.0;
  return normalize(vec3(mix(n.x, p.x / L * 0.82, w), mix(n.y, 0.50, w), mix(n.z, zk / L * 0.82, w)));
}`;
const YUZ_GLSL = `
vec3 kat(vec3 c, float k) { return c * k; }
float can(float d, float s) { return exp(-d * d / (s * s)); }
vec3 yuzBoya(vec3 p, vec3 ten, vec3 alt, float tip, float sakal, float uyku, float pk) {
  float x = p.x, ax = abs(x), h = p.y - 0.690, z = p.z + 0.115, a = atan(ax, z), on = smoothstep(0.012, 0.045, z);
  float kadin = tip > 0.5 && tip < 1.5 ? 1.0 : tip > 2.5 ? 1.0 : 0.0;
  vec3 kil = tip > 0.5 && tip < 1.5 ? vec3(0.040, 0.026, 0.019) : tip > 1.5 && tip < 2.5 ? vec3(0.120, 0.112, 0.104) : kat(alt, 0.85), c = ten;
  // yanak pembesi, göz çukuru, burun kenarları, burun ve dudak altı, çene altı
  c = mix(c, vec3(ten.x * 1.08, ten.y * 0.84, ten.z * 0.82), 0.55 * can(ax - 0.043, 0.020) * can(h + 0.027, 0.018) * on);
  c = kat(c, 1.0 - 0.26 * can(ax - 0.028, 0.019) * can(h - 0.012, 0.011) * on);
  c = kat(c, 1.0 - 0.17 * can(ax - 0.0135, 0.006) * can(h + 0.014, 0.022) * on);
  c = kat(c, 1.0 - 0.38 * can(ax, 0.015) * can(h + 0.0425, 0.005) * on);
  c = kat(c, 1.0 - 0.20 * can(ax, 0.017) * can(h + 0.0725, 0.006) * on);
  c = kat(c, 1.0 - 0.30 * smoothstep(0.094, 0.112, -h));
  // sakal: 1 bıyık, 2 kirli sakal, 3 sakal
  if (sakal > 0.5) {
    float ust = mix(-0.050, 0.004, smoothstep(0.45, 1.15, a)), alan = smoothstep(-0.006, 0.006, ust - h) * smoothstep(-0.124, -0.104, h) * (1.0 - smoothstep(1.45, 1.70, a));
    alan *= 1.0 - (1.0 - smoothstep(0.016, 0.024, ax)) * smoothstep(-0.074, -0.066, h);
    float biyik = (1.0 - smoothstep(0.024, 0.033, ax)) * (1.0 - smoothstep(0.0040, 0.0075, abs(h + 0.0485 + 0.12 * ax)));
    float g = sakal < 1.5 ? 0.85 * biyik : sakal < 2.5 ? 0.34 * max(alan, biyik) : 0.86 * max(alan, biyik);
    c = mix(c, kil, g * (0.95 + 0.05 * sin(ax * 900.0) * sin(h * 700.0)));
  }
  // dudaklar: ince ağız çizgisi, uçları hafif yukarı
  float hm = -0.0585 + 6.0 * ax * ax, dk = 1.0 - smoothstep(0.018, 0.024, ax), dt = 0.0068 * (1.0 - ax * ax / 0.00068);
  c = mix(c, vec3(ten.x * 0.80, ten.y * mix(0.62, 0.50, kadin), ten.z * mix(0.66, 0.56, kadin)), 0.72 * dk * on * (1.0 - smoothstep(dt - 0.002 - pk, dt + 0.002 + pk, abs(h - hm + 0.0012))));
  c = mix(c, vec3(ten.x * 0.30, ten.y * 0.20, ten.z * 0.20), 0.80 * dk * on * (1.0 - smoothstep(0.0002, 0.0022 + pk, abs(h - hm))));
  // gözler
  float gx = (ax - 0.0295) / 0.0150, hy = h - 0.003, kp = 1.0 - min(gx * gx, 1.0), ust2 = 0.0064 * kp, alt2 = -0.0046 * kp, en = 1.0 - smoothstep(0.88, 1.06, abs(gx));
  if (uyku < 0.5) {
    float ic2 = smoothstep(alt2 - 0.0008 - pk, alt2 + 0.0008 + pk, hy) * (1.0 - smoothstep(ust2 - 0.0008 - pk, ust2 + 0.0008 + pk, hy)) * en * on, r = sqrt((ax - 0.0290) * (ax - 0.0290) + (hy - 0.0008) * (hy - 0.0008));
    c = mix(c, vec3(0.560, 0.520, 0.480), ic2); c = mix(c, vec3(0.040, 0.022, 0.014), ic2 * (1.0 - smoothstep(0.0050, 0.0066 + pk, r)));
    c = mix(c, vec3(0.030, 0.019, 0.015), (0.62 + 0.24 * kadin) * en * on * (1.0 - smoothstep(0.0006, 0.0022 + pk, abs(hy - ust2 - 0.0003))));
  } else c = mix(c, vec3(ten.x * 0.26, ten.y * 0.20, ten.z * 0.20), 0.85 * en * on * (1.0 - smoothstep(0.0004, 0.0020 + pk, abs(hy - alt2 * 0.75))));
  // kaşlar: iç ucu yüksek, dışa doğru iner (yumuşak bakış)
  float bx = (ax - 0.0310) / 0.0180, hb = 0.0225 + 0.0042 * (1.0 - bx * bx) - 0.075 * (ax - 0.0310), kt = mix(0.0034, 0.0020, kadin) * (1.0 - 0.45 * smoothstep(0.0, 1.0, bx));
  c = mix(c, kil, mix(0.78, 0.66, kadin) * on * (1.0 - smoothstep(0.80, 1.06, abs(bx))) * (1.0 - smoothstep(kt - 0.0012, kt + 0.0018 + pk, abs(h - hb))));
  if (tip > 0.5 && tip < 1.5) {
    // başörtüsü: yüzü saran kenar, kıvrımlar, küçük çiçek deseni
    float e = yuzOval(x, h, z), s = 0.030 + pk * 24.0, m = smoothstep(1.0 - s, 1.0 + s, e), boy = smoothstep(-0.112, -0.100, h);
    c = kat(c, 1.0 - 0.40 * smoothstep(0.70, 1.0, e));
    float kiv = 1.0 + 0.09 * sin(a * 7.0 + h * 60.0) + mix(0.16 * sin(a * 11.0 + 0.6), 0.05 * sin(a * 17.0 - h * 38.0), boy), kenar = 1.0 - 0.16 * can(e - 1.32, 0.10);
    float qx = fract(a * 4.2) - 0.5, qy = fract(h * 46.0 + 0.5 * floor(a * 4.2)) - 0.5, cic = (1.0 - smoothstep(0.10, 0.20 + pk * 40.0, sqrt(qx * qx + qy * qy))) * boy * step(1.6, e) * step(0.5, fract(alt.x * 37.0 + alt.z * 11.0));
    c = mix(c, mix(kat(alt, kiv * kenar), vec3(0.520, 0.440, 0.300), 0.45 * cic), m);
  } else {
    float uz = tip > 2.5 ? 1.0 : 0.0, tel = 0.0022 * sin(ax * 310.0 + a * 40.0), fh = h - sacSinir(a, uz) + tel, m = smoothstep(-0.0030 - pk, 0.0040 + pk, fh);
    vec3 sac = tip > 1.5 && tip < 2.5 ? vec3(0.130, 0.122, 0.115) : alt;
    c = kat(c, 1.0 - 0.24 * smoothstep(-0.020, 0.0, fh) * smoothstep(-0.080, -0.060, h));
    c = mix(c, kat(sac, 0.98 + 0.16 * sin(a * 47.0 + h * 21.0) + 0.12 * sin(a * 83.0 - h * 34.0)), m * (1.0 - 0.35 * step(1.5, tip) * step(tip, 2.5)));
    if (tip > 1.5 && tip < 2.5) { float k = smoothstep(0.0445 - pk, 0.0465 + pk, h); c = kat(c, 1.0 - 0.45 * smoothstep(0.020, 0.044, h)); c = mix(c, kat(alt, (0.94 + 0.10 * sin(a * 8.0) * smoothstep(0.075, 0.110, h)) * (1.0 - 0.32 * can(h - 0.0600, 0.0022))), k); }
  }
  return c;
}
vec3 giysiBoya(vec3 p, vec3 c, float tur, float pk) {
  float ax = abs(p.x), y = p.y, on = smoothstep(-0.090, -0.060, p.z + 0.06 * smoothstep(0.38, 0.52, y)) * step(ax, 0.150);
  vec3 g = kat(c, 1.0 - 0.22 * smoothstep(0.508, 0.522, y) * step(ax, 0.075)); // yaka
  if (tur > 0.5 && tur < 1.5) { // önü açık ceket, içinde açık renk gömlek
    float w = 0.012 + 0.140 * max(y - 0.200, 0.0), m = (1.0 - smoothstep(w - 0.0015 - pk, w + 0.0015 + pk, ax)) * step(0.200, y) * on;
    g = kat(g, 1.0 - 0.40 * on * step(0.200, y) * can(ax - w - 0.004, 0.007)); g = mix(g, kat(mix(vec3(0.480, 0.470, 0.440), c, 0.18), 1.0 - 0.35 * can(ax, 0.0022 + pk)), m);
    g = kat(g, 1.0 - 0.45 * on * can(ax, 0.0024 + pk) * step(y, 0.200) * step(0.060, y));
  } else if (tur > 1.5 && tur < 2.5) g = kat(g, 1.0 - 0.60 * on * can(ax, 0.0030 + pk) * step(0.060, y)); // fermuarlı mont
  else if (tur > 2.5) g = mix(g, kat(mix(c, vec3(0.500, 0.480, 0.440), 0.60), 1.0), (smoothstep(0.300 - pk, 0.304 + pk, y) - smoothstep(0.330 - pk, 0.334 + pk, y)) + (smoothstep(0.342 - pk, 0.346 + pk, y) - smoothstep(0.350 - pk, 0.354 + pk, y))); // göğsü çizgili kazak
  return g;
}`;

// ---------------------------------------------------------------------------------------------
// Kaplama: her yüzü içeriye bakar; dış gövde tek yüzlüdür, kabini tek başına bu ağ kapatır
// ---------------------------------------------------------------------------------------------
const CAM_PAY = 0.005; // pervazların cama kalan payı
const camX = (y) => (y > 3.2 ? yanYuz(y) - 0.012 : yanYuz(y) - CAM_PAY), UST_Y = 3.395; // dış tavan 3,40'tan sonra içe kıvrılır
const onSinir = (x, y, pay = 0.05) => onYuz(x, Math.max(0.3, Math.min(3.40, y)), -pay)[2];
function kaplamaCiz(ic, az) {
  const ay = (r, m, kn = K.YOK, mz = null) => ic.ayar(r, m, kn, mz), D = MALZ.DUZ;
  // (x, y) kesiti z0…z1 boyunca uzat; bak: kesitin iç yanı [x, y]
  const uzat = (L, z0, z1, bak, boya = null) => { for (let i = 0; i < L.length - 1; i++) { boya?.(i); const [a, b] = [L[i], L[i + 1]]; yuz(ic, [a[0], a[1], z0], [b[0], b[1], z0], [b[0], b[1], z1], [a[0], a[1], z1], [bak[0] - (a[0] + b[0]) / 2, bak[1] - (a[1] + b[1]) / 2, 0]); } };
  const yer = (x0, x1, y, z0, z1, n = [0, 1, 0]) => yuz(ic, [x0, y, z0], [x1, y, z0], [x1, y, z1], [x0, y, z1], n);
  const dikX = (x, y0, y1, z0, z1, n) => yuz(ic, [x, y0, z0], [x, y1, z0], [x, y1, z1], [x, y0, z1], [n, 0, 0]);
  const dikZ = (z, x0, x1, y0, y1, n) => yuz(ic, [x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z], [0, 0, n]);
  // ön kenarı burnun kavisini izleyen döşeme
  const yerOn = (x0, x1, y, z0, n) => { for (let i = 0; i < n; i++) { const a = x0 + (x1 - x0) * i / n, b = x0 + (x1 - x0) * (i + 1) / n; yuz(ic, [a, y, z0], [b, y, z0], [b, y, onSinir(b, y)], [a, y, onSinir(a, y)], [0, 1, 0]); } };
  // direk kaplaması: iç yüz x0, dış kenar cama yaslanır
  const direk = (s, x0, y0, y1, z0, z1, on = true, arka = true) => { const A = s * camX(y0), B = s * camX(y1); dikX(x0, y0, y1, z0, z1, -s); if (on) yuz(ic, [x0, y0, z1], [A, y0, z1], [B, y1, z1], [x0, y1, z1], [0, 0, 1]); if (arka) yuz(ic, [x0, y0, z0], [A, y0, z0], [B, y1, z0], [x0, y1, z0], [0, 0, -1]); ay('#0d0e10', M.PLASTIK, K.YOK, D); yuz(ic, [A, y0, z0], [B, y1, z0], [B, y1, z1], [A, y0, z1], [s, 0, 0]); };
  const kutu = (...a) => ic.kutu(...a), boru = (a, b, r, n = 8) => ic.boru(a, b, r, az ? Math.min(5, n) : Math.min(8, n));

  // ============================ SALON: duvar, pervaz, direkler ============================
  for (const s of [1, -1]) {
    const DUV = [[s * 1.125, TB], [s * 1.125, TB + 0.125], [s * W, TB + 0.165], [s * W, 1.900], [s * (W - 0.012), 1.915], [s * (W - 0.012), 1.985], [s * W, 2.020], [s * camX(2.03), 2.032]];
    const boya = (i) => (i < 2 ? ay('#34373d', M.DOKULU) : i === 2 ? ay(RENK.duvar, M.KUMAS, K.YOK, MALZ.ALCANTARA) : i < 5 ? ay(RENK.ahsap, M.PLASTIK, K.YOK, MALZ.AHSAP) : ay(RENK.pervaz, M.YUMUSAK));
    for (const [z0, z1] of s > 0 ? [[ZA, 4.71]] : [[ZA, KO.z0], [KO.z1, 4.71]]) uzat(DUV, z0, z1, [0, 2.3], boya);
    if (s < 0) { // orta kapının üstü: alt yüzü de kapalı ray
      ay(RENK.pervaz, M.YUMUSAK); uzat([[s * camX(1.97), 1.965], [s * (W - 0.012), 1.965], [s * (W - 0.012), 1.985], [s * W, 2.020], [s * camX(2.03), 2.032]], KO.z0, KO.z1, [0, 1.985]); yuz(ic, [s * camX(1.97), 1.965, KO.z0], [s * 1.188, 1.965, KO.z0], [s * 1.188, 1.965, KO.z1], [s * camX(1.97), 1.965, KO.z1], [0, -1, 0]);
      ay('#34373d', M.DOKULU); for (const [z, n] of [[KO.z0, 1], [KO.z1, -1]]) { dikZ(z, s * 1.125, s * W, TB, TB + 0.165, n); dikZ(z, s * W, s * 1.245, TB, 2.02, n); }
    }
    for (const z of IC_DIREK) { ay(RENK.tavan, M.KUMAS, K.YOK, MALZ.ALCANTARA); direk(s, s * 1.208, 2.02, 3.02, z - 0.044, z + 0.044); }
    // arka köşe ve B direği
    for (const [z0, z1, y0] of s > 0 ? [[ZA, -6.015, 2.02], [4.70, 4.895, TB]] : [[ZA, -6.015, 2.02], [4.70, 4.895, TB], [5.045, KN.z0, ST]]) { ay(RENK.tavan, M.KUMAS, K.YOK, MALZ.ALCANTARA); direk(s, s * 1.186, y0, 3.36, z0, z1, true, z0 > ZA); }

    // ============================ BAGAJ RAFI ============================
    const RAF = az ? [[1.236, 3.010], [0.84, 2.965], [0.712, 3.035], [0.745, 3.105], [0.905, 3.353]] : [[1.236, 3.010], [1.10, 2.985], [0.84, 2.966], [0.755, 2.980], [0.717, 3.022], [0.716, 3.070], [0.742, 3.100], [0.750, 3.112], [0.798, 3.180], [0.846, 3.262], [0.905, 3.353]];
    const zR = 4.55, nB = az ? 1 : 6, ucMu = az ? [1, 2] : [3, 6];
    yuzeyOr(ic, nB + 1, RAF.length, (r, c) => [s * RAF[c][0], RAF[c][1], ZA + (zR - ZA) * r / nB], { bak: [0, 2.6, 0], boya: (r, c) => (c < ucMu[0] ? ay(RENK.rafAlt, M.PLASTIK) : c < ucMu[1] ? ay(RENK.ahsap, M.PLASTIK, K.YOK, MALZ.AHSAP) : ay(RENK.raf, M.PLASTIK)) });
    ay(RENK.raf, M.PLASTIK); { const o = [s * 1.05, 3.16, zR]; for (let i = 0; i < RAF.length; i++) { const a = RAF[i], b = RAF[(i + 1) % RAF.length], c = i === RAF.length - 1 ? [1.236, 3.353] : null, u = (p, q) => { const A = [s * p[0], p[1], zR], B = [s * q[0], q[1], zR]; if (s > 0) ic.ucgen(o, B, A, [0, 0, 1]); else ic.ucgen(o, A, B, [0, 0, 1]); }; if (c) { u(a, c); u(c, b); } else u(a, b); } }
    ay('#ffdfae', M.LED, K.IC, D); { const a = RAF[az ? 2 : 5], b = RAF[az ? 3 : 6]; const p = (t, z) => [s * (a[0] + (b[0] - a[0]) * t - 0.0015), a[1] + (b[1] - a[1]) * t, z]; yuz(ic, p(0.30, ZA + 0.05), p(0.75, ZA + 0.05), p(0.75, zR - 0.04), p(0.30, zR - 0.04), [-s, 0.2, 0]); }
    if (!az) for (let i = 0; i <= 7; i++) { // kapak aralıkları ve kulpları
      const z = zR - 0.02 - i * 1.53; ay('#5d5a53', M.PLASTIK, K.YOK, D); if (i && z > ZA) for (let k = 6; k < RAF.length - 1; k++) { const A = RAF[k], B = RAF[k + 1], o = 0.0022; yuz(ic, [s * (A[0] - o), A[1] - o, z - 0.004], [s * (B[0] - o), B[1] - o, z - 0.004], [s * (B[0] - o), B[1] - o, z + 0.004], [s * (A[0] - o), A[1] - o, z + 0.004], [-s, -0.6, 0]); }
      if (z - 0.76 > ZA) { ay(RENK.saten, M.SATEN); ic.yKutu(s * 0.752, 3.128, z - 0.765, 0.020, 0.022, 0.150, 0.006, 1); }
    }
    { // okuma ışıkları, hava üfleçleri
      const L = s > 0 ? Array.from({ length: 14 }, (_, i) => 4.29 - i * 0.7015) : [...Array.from({ length: 9 }, (_, i) => 4.29 - i * 0.66), ...Array.from({ length: 4 }, (_, i) => -2.66 - i * 0.72)];
      for (const z0 of L) {
        const z = z0 + 0.16, x = s * 0.965, y = 2.9745; ay('#2b2d32', M.PLASTIK); if (az) { yer(x - 0.10, x + 0.10, y - 0.004, z - 0.05, z + 0.05, [0, -1, 0]); } else { yer(x - 0.115, x + 0.115, y - 0.012, z - 0.055, z + 0.055, [0, -1, 0]); for (const q of [1, -1]) { dikX(x + q * 0.115, y - 0.012, y + 0.02, z - 0.055, z + 0.055, q); dikZ(z + q * 0.055, x - 0.115, x + 0.115, y - 0.012, y + 0.02, q); } }
        const h = az ? 0.0055 : 0.0135; ay('#fff0d2', M.LED, K.IC, D); for (const q of s > 0 ? [0] : [-0.055, 0.055]) yer(x + q - 0.017, x + q + 0.017, y - h, z - 0.040, z - 0.010, [0, -1, 0]);
        if (!az) { ay('#8d9299', M.SATEN); for (const q of [-0.055, 0.055]) ic.geo(new THREE.CircleGeometry(0.018, 7).rotateX(Math.PI / 2).translate(x + q, y - 0.0145, z + 0.026)); }
      }
    }
    // tavanın kenarı: cama kadar iç şerit, dışarıya bakan koyu yüz (camın üst bandının arkası)
    ay(RENK.tavan, M.PLASTIK); uzat([[s * 0.90, TV], [s * W, TV], [s * camX(3.31), 3.31]], zR - 0.01, 5.66, [0, 2]); ay('#0b0c0e', M.PLASTIK, K.YOK, D);
    yuz(ic, [s * 1.236, 3.00, ZA], [s * 1.232, UST_Y, ZA], [s * 1.232, UST_Y, zR], [s * 1.236, 3.00, zR], [s, 0, 0]); yuz(ic, [s * camX(3.31), 3.31, zR], [s * 1.232, UST_Y, zR], [s * 1.232, UST_Y, 5.66], [s * camX(3.31), 3.31, 5.66], [s, 0, 0]);

    // ============================ PERDELER ============================
    const PR = [3.25, 1.70, 0.15, -1.40, -2.95, -4.50], nP = az ? 4 : 6, yP = az ? [2.05, 2.96] : [2.045, 2.32, 2.48, 2.965];
    for (const z of PR) yuzeyOr(ic, yP.length, nP, (r, c) => { const t = c / (nP - 1), y = yP[r], bog = az ? 0 : Math.exp(-(((y - 2.40) / 0.09) ** 2)), pil = az ? 0 : 0.013 * Math.cos(c * Math.PI); return [s * (1.196 - Math.sin(t * Math.PI) * (0.040 - 0.014 * bog) - pil * Math.sin(t * Math.PI)), y, z + 0.055 + (0.135 - 0.050 * bog) * t]; }, { bak: [0, 2.5, z + 0.12], iki: true, boya: () => ay(RENK.perde, M.KUMAS, K.YOK, MALZ.KUMAS) });
    if (!az) { ay('#6d4a2a', M.KUMAS, K.YOK, D); for (const z of PR) ic.yKutu(s * 1.176, 2.400, z + 0.098, 0.050, 0.020, 0.098, 0.006, 1); }
    ay(RENK.perde, M.KUMAS, K.YOK, MALZ.KUMAS); { const n = az ? 7 : 44, zk = (i) => ZA + 0.22 + (4.68 - ZA - 0.22) * i / n, y = (i) => 2.905 - (az ? 0 : 0.010 * (i % 2)), x = (i) => s * (1.200 - (az ? 0 : 0.012 * (i % 2))); for (let i = 0; i < n; i++) ikiYuz(ic, [s * 1.205, 3.012, zk(i)], [s * 1.205, 3.012, zk(i + 1)], [x(i + 1), y(i + 1), zk(i + 1)], [x(i), y(i), zk(i)], [s, 0, 0.01]); }
  }
  // arka duvar, motor/klima sandığı
  ay(RENK.duvar, M.KUMAS, K.YOK, MALZ.ALCANTARA); for (const [y0, y1] of [[1.50, 3.20], [3.20, UST_Y]]) for (const q of [1, -1]) { if (q < 0) ay('#0b0c0e', M.PLASTIK, K.YOK, D); else ay(RENK.duvar, M.KUMAS, K.YOK, MALZ.ALCANTARA); const z = q > 0 ? ZA : ZA - 0.004; yuz(ic, [-camX(y0), y0, z], [camX(y0), y0, z], [camX(y1), y1, z], [-camX(y1), y1, z], [0, 0, q]); }
  ay('#5a5d63', M.DOKULU); dikZ(-5.99, -1.19, 1.19, TB, 2.20, 1); ay(RENK.duvarAlt, M.KUMAS, K.YOK, MALZ.HALI); yuz(ic, [-1.19, 2.20, -5.99], [1.19, 2.20, -5.99], [1.19, 2.235, ZA], [-1.19, 2.235, ZA], [0, 1, 0.2]);
  if (!az) { ay('#2b2d32', M.DOKULU); for (const x of [-0.62, 0.62]) for (let i = 0; i < 5; i++) kutu(x - 0.22, x + 0.22, 2.50 + i * 0.05, 2.525 + i * 0.05, ZA, ZA + 0.012); ay(RENK.saten, M.SATEN); ic.yKutu(0, 2.62, ZA + 0.01, 0.44, 0.26, 0.018, 0.008, 1); ay('#0d1420', M.EKRAN, K.YOK, D); dikZ(ZA + 0.0205, -0.20, 0.20, 2.51, 2.73, 1); }

  // ============================ TAVAN ============================
  ay(RENK.tavan, M.KUMAS, K.YOK, MALZ.ALCANTARA); for (const [a, b] of [[-0.92, -0.33], [0.33, 0.92]]) yer(a, b, TV, ZA, 5.62, [0, -1, 0]); ay('#c2bcae', M.PLASTIK); yer(-0.33, 0.33, TV + 0.002, ZA, 5.62, [0, -1, 0]);
  ay('#ffdfae', M.LED, K.IC, D); for (const x of [-0.33, 0.33]) yer(x - 0.014, x + 0.014, TV - 0.0025, ZA + 0.15, 4.45, [0, -1, 0]);
  for (const [z, w] of [[2.55, 0.29], [-1.15, 0.29], [-4.6, 0.29]]) { ay('#a8a398', M.PLASTIK); ic.yKutu(0, TV - 0.008, z, w * 2, 0.030, 0.62, 0.012, 1); if (!az) { ay('#8d887d', M.PLASTIK); ic.yKutu(0, TV - 0.026, z, w * 1.62, 0.016, 0.46, 0.007, 1); ay('#b3231a', M.PLASTIK, K.YOK, D); ic.yKutu(0, TV - 0.040, z - 0.18, 0.16, 0.016, 0.028, 0.006, 1); } }
  if (!az) { ay('#5f5b52', M.DOKULU, K.YOK, D); for (let i = 0; i < 9; i++) for (const q of [1, -1]) yer(q * 0.17 - 0.06, q * 0.17 + 0.06, TV - 0.001, 3.75 - i * 1.13 - 0.10, 3.75 - i * 1.13 + 0.10, [0, -1, 0]); }
  // sarkan ekranlar (yolcuya bakar) ve önde saat
  for (const z of az ? [4.50] : [4.50, -0.35]) { ay('#141518', M.PLASTIK); ic.yKutu(0, TV - 0.175, z, 0.54, 0.315, 0.035, 0.010, az ? 1 : 2); boru([-0.12, TV, z], [-0.12, TV - 0.03, z], 0.012, 6); boru([0.12, TV, z], [0.12, TV - 0.03, z], 0.012, 6); ay('#17406b', M.EKRAN, K.EKRAN, D); dikZ(z - 0.0182, -0.25, 0.25, TV - 0.317, TV - 0.034, -1); if (!az) { ay('#e8f1f8', M.EKRAN, K.EKRAN, D); ic.ucgen([0.14, TV - 0.28, z - 0.0192], [-0.02, TV - 0.28, z - 0.0192], [0.06, TV - 0.13, z - 0.0192], [0, 0, -1]); ic.ucgen([0.02, TV - 0.28, z - 0.0192], [-0.16, TV - 0.28, z - 0.0192], [-0.07, TV - 0.18, z - 0.0192], [0, 0, -1]); ay('#ffb03a', M.EKRAN, K.EKRAN, D); dikZ(z - 0.0192, -0.21, -0.10, TV - 0.07, TV - 0.055, -1); } }

  // ============================ TABAN ve koridor ============================
  ay('#34373d', M.HALI); yer(-1.20, 1.20, TB, ZA, KO.z0); yer(-0.02, 1.20, TB, KO.z0, KO.z1); yer(-1.20, 1.20, TB, KO.z1, ZO);
  { const a = 0.005, b = 0.585, y = TB + 0.004, z0 = -5.25, z1 = ZO - 0.05; ay(RENK.haliOrta, M.HALI); yer(a, b, y, z0, z1); ay(RENK.dikis, M.HALI); for (const x of [a + 0.030, b - 0.030]) yer(x - 0.007, x + 0.007, y + 0.0015, z0, z1); ay('#4d638a', M.HALI); const n = az ? 11 : 26, d = (z1 - z0) / n, m = (a + b) / 2; for (let i = 0; i < n; i++) { const z = z0 + (i + 0.5) * d, q = az ? 0.10 : 0.085; yuz(ic, [m - q, y + 0.0015, z], [m, y + 0.0015, z - q * 1.35], [m + q, y + 0.0015, z], [m, y + 0.0015, z + q * 1.35], [0, 1, 0]); if (!az) { ic.ayar(RENK.dikis, M.HALI); const e = 0.030; yuz(ic, [m - e, y + 0.003, z], [m, y + 0.003, z - e * 1.35], [m + e, y + 0.003, z], [m, y + 0.003, z + e * 1.35], [0, 1, 0]); ic.ayar('#4d638a', M.HALI); } } }

  // ============================ ORTA KAPI KUYUSU ============================
  { const n = 5, x0 = -1.245, dx = (-0.02 - x0) / n, y0 = 0.40, dy = (TB - y0) / n;
    for (let i = 0; i < n; i++) {
      const a = x0 + i * dx, b = a + dx, y = y0 + i * dy; ay(RENK.basamak, M.LASTIK); yer(a, b, y, KO.z0, KO.z1); ay('#3d4046', M.DOKULU); dikX(b, y, y + dy, KO.z0, KO.z1, -1); for (const [z, q] of [[KO.z0, 1], [KO.z1, -1]]) dikZ(z, a, b, y, TB, q);
      ay('#e0a53a', M.LASTIK, K.YOK, D); yer(a + 0.004, a + 0.030, y + 0.0015, KO.z0 + 0.01, KO.z1 - 0.01); ay('#ffdca6', M.LED, K.IC, D); dikX(b - 0.0015, y + dy - 0.050, y + dy - 0.040, KO.z0 + 0.10, KO.z1 - 0.10, -1);
    }
    for (const [z, q] of [[KO.z0 - 0.018, -1], [KO.z1 + 0.018, 1]]) { ay('#6a6d73', M.PLASTIK); kutu(-1.198, -0.055, TB, 2.12, z - 0.014, z + 0.014); ay(RENK.ahsap, M.PLASTIK, K.YOK, MALZ.AHSAP); kutu(-1.198, -0.055, 2.12, 2.16, z - 0.018, z + 0.018); ay('#c9923f', M.SATEN); boru([-0.045, TB - 0.02, z], [-0.045, 2.78, z], 0.0165, 10); boru([-0.045, 2.78, z], [-0.72, 3.02, z], 0.0165, 10); boru([-0.10, 2.02, z - q * 0.045], [-0.98, 1.22, z - q * 0.045], 0.0145, 8); }
  }

  // ============================ ÖN: rıht, basamaklar, bölme ============================
  ay('#3d4046', M.DOKULU); dikZ(ZO, -1.245, 1.245, ST - 0.005, TB, 1);
  for (const [y, z0, z1] of [[1.365, 4.75, 4.97], [1.165, 4.97, 5.19], [0.965, 5.19, 5.41]]) { ay('#3d4046', M.DOKULU); dikZ(z1, -0.45, 0.34, ST, y, 1); dikX(0.34, ST, y, z0, z1, 1); dikX(-0.45, ST, y, z0, z1, -1); ay(RENK.basamak, M.LASTIK); yer(-0.45, 0.34, y, z0, z1); ay('#e0a53a', M.LASTIK, K.YOK, D); yer(-0.44, 0.33, y + 0.0015, z1 - 0.028, z1 - 0.003); ay('#ffdca6', M.LED, K.IC, D); dikZ(z1 + 0.0012, -0.30, 0.20, y - 0.050, y - 0.040, 1); }
  { const z = 4.707, k = 0.016; // şoför bölmesi (x 0,36…1,2) ve sağ bölme; arada geçit
    for (const [a, b] of [[0.375, 1.190], [-1.190, -0.085]]) {
      ay('#6a6d73', M.PLASTIK); kutu(a, b, TB, 2.10, z - k, z + k); ay(RENK.ahsap, M.PLASTIK, K.YOK, MALZ.AHSAP); kutu(a, b, 2.10, 2.145, z - k - 0.006, z + k + 0.006); ay('#c9923f', M.SATEN); const u = a > 0 ? a : b, d = a > 0 ? b : a, e = a > 0 ? 1 : -1; boru([u, TB - 0.02, z], [u, 2.80, z], 0.0175, 10); boru([u, 2.80, z], [u + e * 0.10, 2.90, z], 0.0175, 10); boru([u + e * 0.10, 2.90, z], [d, 2.90, z], 0.0175, 10);
      if (!az) { ay('#8d9299', M.SATEN); for (const x of [a + 0.10, b - 0.10]) { boru([x, 2.14, z], [x, 2.90, z], 0.0075, 8); } ay(RENK.kumas, M.KUMAS, K.YOK, MALZ.KUMAS); for (const q of [1, -1]) dikZ(z + q * (k + 0.0015), a + 0.05, b - 0.05, TB + 0.12, 2.04, q); }
    }
    ay('#6b7f94', M.KUMAS, K.YOK, MALZ.KUMAS); { const n = az ? 6 : 26, x = (i) => 0.42 + 0.72 * i / n, zp = (i) => z + (az ? 0 : 0.012 * (i % 2 ? 1 : -1)); for (let i = 0; i < n; i++) ikiYuz(ic, [x(i), 2.145, zp(i)], [x(i + 1), 2.145, zp(i + 1)], [x(i + 1), 2.885, zp(i + 1)], [x(i), 2.885, zp(i)], [0.01, 0, 1]); } // şoförün arkasında perde: gece salon ışığı ön cama vurmaz
  }
  // ön platform ve ön kapı kuyusu
  ay(RENK.basamak, M.LASTIK); yerOn(-0.72, 1.245, ST, 4.75, az ? 4 : 9); yer(-1.245, -0.72, ST, 4.75, KN.z0); yerOn(-1.245, -0.97, 0.36, KN.z0, az ? 2 : 4); yerOn(-0.97, -0.72, 0.565, KN.z0, 2);
  ay('#3d4046', M.DOKULU); dikX(-0.97, 0.36, 0.565, KN.z0, onSinir(-0.97, 0.36), -1); dikX(-0.72, 0.565, ST, KN.z0, onSinir(-0.72, 0.565), -1); dikZ(KN.z0, -1.245, -0.97, 0.36, ST, 1); dikZ(KN.z0, -0.97, -0.72, 0.565, ST, 1);
  ay('#e0a53a', M.LASTIK, K.YOK, D); yer(-0.966, -0.940, 0.5665, KN.z0 + 0.02, KN.z1); yer(-0.716, -0.690, ST + 0.0015, KN.z0 + 0.02, KN.z1); ay('#ffdca6', M.LED, K.IC, D); dikX(-0.9715, 0.515, 0.525, KN.z0 + 0.12, KN.z1 - 0.10, -1); dikX(-0.7215, 0.715, 0.725, KN.z0 + 0.12, KN.z1 - 0.10, -1);
  if (!az) { ay('#43474e', M.LASTIK); for (let i = 0; i < 7; i++) { const x = -0.60 + i * 0.13; yer(x, x + 0.018, ST + 0.0012, 5.43, 6.02); } }
  // sol duvar (şoför): tabandan cama; cam altı öne doğru kıvrılıp iner
  { const n = az ? 5 : 14, z = (i) => ZO + (5.60 - ZO) * i / n, ye = (i) => camAltSofor(z(i)) + 0.016;
    for (let i = 0; i < n; i++) { const a = z(i), b = z(i + 1), A = ye(i), B = ye(i + 1), k = Math.min(1.14, A - 0.02); ay('#45484e', M.DOKULU); yuz(ic, [W, ST, a], [W, k, a], [W, Math.min(1.14, B - 0.02), b], [W, ST, b], [-1, 0, 0]); ay(RENK.deri, M.DERI); yuz(ic, [W, k, a], [W, A - 0.035, a], [W, B - 0.035, b], [W, Math.min(1.14, B - 0.02), b], [-1, 0, 0]); ay(RENK.pervaz, M.YUMUSAK); yuz(ic, [W, A - 0.035, a], [W + 0.012, A, a], [W + 0.012, B, b], [W, B - 0.035, b], [-1, 0.6, 0]); ay(RENK.pervaz, M.DOKULU); yuz(ic, [W + 0.012, A, a], [camX(A), A + 0.002, a], [camX(B), B + 0.002, b], [W + 0.012, B, b], [0, 1, 0]); }
    if (!az) for (let i = 0; i < n; i++) { const a = z(i), b = z(i + 1), A = ye(i), B = ye(i + 1), x = W - 0.0015; ay(RENK.dikis, M.DERI, K.YOK, D); const c = a + (b - a) * 0.72, Cc = A + (B - A) * 0.72; if (B > 1.42) yuz(ic, [x, A - 0.062, a], [x, A - 0.0595, a], [x, Cc - 0.0595, c], [x, Cc - 0.062, c], [-1, 0, 0]); if (B - 0.12 > 1.30 && a > 4.86) { ay(RENK.kumas, M.KUMAS, K.YOK, MALZ.KUMAS); yuz(ic, [x, 1.275, a], [x, A - 0.105, a], [x, B - 0.105, b], [x, 1.275, b], [-1, 0, 0]); ay(RENK.saten, M.SATEN); yuz(ic, [x - 0.0008, A - 0.105, a], [x - 0.0008, A - 0.098, a], [x - 0.0008, B - 0.098, b], [x - 0.0008, B - 0.105, b], [-1, 0, 0]); } }
    { const m = az ? 7 : 16, zf = (i) => 4.89 + (6.050 - 4.89) * i / m, yf = (i, k) => camAltSofor(zf(i)) + k, X = (y) => camX(y) - 0.002; ay('#0b0c0e', M.LASTIK, K.YOK, D); for (let i = 0; i < m; i++) yuz(ic, [X(yf(i, 0)), yf(i, 0), zf(i)], [X(yf(i, 0.072)), yf(i, 0.072), zf(i)], [X(yf(i + 1, 0.072)), yf(i + 1, 0.072), zf(i + 1)], [X(yf(i + 1, 0)), yf(i + 1, 0), zf(i + 1)], [-1, 0, 0]); yuz(ic, [X(2.8), 2.795, 5.90], [X(2.87), 2.87, 5.90], [X(2.87), 2.87, 6.05], [X(2.8), 2.795, 6.05], [-1, 0, 0]); } // cam fitili: dıştaki siyah çerçevenin iç yüzü
    ay('#23262c', M.DERI); ic.yKutu(W - 0.028, 1.225, 4.99, 0.070, 0.050, 0.34, 0.020, az ? 1 : 3); ay('#0c0d0f', M.DOKULU); if (!az) { ic.geo(new THREE.CylinderGeometry(0.066, 0.066, 0.012, 22).rotateZ(Math.PI / 2).translate(W - 0.004, 1.00, 4.98)); ay(RENK.saten, M.SATEN); ic.geo(new THREE.TorusGeometry(0.066, 0.004, 3, 20).rotateY(Math.PI / 2).translate(W - 0.010, 1.00, 4.98)); }
  }
  // sağ duvar: muavin koltuğunun yanı (z 4,75…5,10), üstünde pencere
  ay('#45484e', M.DOKULU); dikX(-W, ST, TB + 0.10, ZO, KN.z0, 1); ay(RENK.deri, M.DERI); dikX(-W, TB + 0.10, 1.985, ZO, KN.z0, 1); ay(RENK.pervaz, M.YUMUSAK); uzat([[-W, 1.985], [-1.212, 2.020], [-camX(2.03), 2.032]], ZO, KN.z0, [0, 2.3]);
  // ön köşe (A) direkleri: ön camdan yan cama; iki yüzlü (camdan bakınca da dolu)
  for (const s of [1, -1]) { const Y = s > 0 ? [1.30, 1.36, 2.05, 2.86, UST_Y] : [0.30, 1.0, 1.36, 2.05, 2.86, UST_Y], X = OLCU.ON_CAM_X, zy = s > 0 ? 6.040 : 6.058;
    yuzeyOr(ic, Y.length, 5, (r, c) => { const y = Y[r], o = onSinir(s * (X - 0.020), y, 0.016), L = [[s * (X - 0.020), o], [s * (X - 0.016), o - 0.016], [s * (X - 0.011), zy + 0.020], [s * (X + 0.004), zy + 0.002], s > 0 ? [camX(y) - 0.007, zy - 0.068] : [s * camX(y), zy]]; return [L[c][0], y, L[c][1]]; }, { bak: [0, 2, 5.2], iki: true, boya: () => ay('#2a2b2f', M.KUMAS, K.YOK, MALZ.ALCANTARA) }); }
  { ay('#c9923f', M.SATEN); boru([-1.150, 1.42, 6.010], [-1.150, 2.10, 6.005], 0.0135, 10); for (const y of [1.42, 2.10]) boru([-1.150, y, 6.005], [-1.178, y, 6.045], 0.0110, 8); boru([-1.120, 1.05, 5.145], [-1.120, 1.95, 5.145], 0.0145, 10); for (const y of [1.05, 1.95]) boru([-1.120, y, 5.145], [-1.150, y, 5.095], 0.0115, 8); }
  // ön üst kasanın dışarıdan görünen yanları ve tabelanın arkası
  ay('#0b0c0e', M.PLASTIK, K.YOK, D);
  for (const s of [1, -1]) { const L = [[2.841, 5.93], [2.87, 5.885], [3.045, 5.82], [3.245, 5.68], [3.31, 5.63], [UST_Y, 5.62], [UST_Y, 6.04], [2.841, 6.04]], x = s * 1.2315, o = [x, 3.12, 5.92]; for (let i = 0; i < L.length; i++) { const a = L[i], b = L[(i + 1) % L.length], A = [x, a[0], a[1]], B = [x, b[0], b[1]], n = (A[1] - o[1]) * (B[2] - o[2]) - (A[2] - o[2]) * (B[1] - o[1]); if (n * s > 0) ic.ucgen(o, A, B, [s, 0, 0]); else ic.ucgen(o, B, A, [s, 0, 0]); } }
  { const n = az ? 6 : 14, x = (i) => -1.228 + 2.456 * i / n, p = (i, y) => [x(i), y, Math.min(6.085, onSinir(x(i), y, 0.030))]; for (let i = 0; i < n; i++) yuz(ic, p(i, 2.842), p(i + 1, 2.842), p(i + 1, UST_Y), p(i, UST_Y), [0, 0, 1]); }

  // ============================ MUAVİN KOLTUĞU, sandık, yangın tüpü ============================
  { const x = -0.830, z = 4.930; ay('#3a3d43', M.PLASTIK); ic.yKutu(x, (ST + 1.09) / 2, z - 0.005, 0.60, 1.09 - ST, 0.290, 0.012, 1); if (!az) { ay('#2a2c31', M.PLASTIK); ic.yKutu(x, ST + 0.165, z + 0.142, 0.54, 0.26, 0.012, 0.005, 1); ay(RENK.saten, M.SATEN); ic.yKutu(x, ST + 0.265, z + 0.152, 0.16, 0.014, 0.012, 0.004, 1); ay('#7cc8ff', M.LED, K.IC, D); kutu(x + 0.20, x + 0.23, ST + 0.262, ST + 0.268, z + 0.146, z + 0.1495); }
    ay(RENK.deri, M.DERI); ic.yKutu(x, 1.135, z + 0.015, 0.47, 0.095, 0.350, 0.036, az ? 1 : 3); ay(RENK.kumas, M.KUMAS, K.YOK, MALZ.KUMAS); ic.yKutu(x, 1.150, z + 0.020, 0.30, 0.080, 0.330, 0.028, az ? 1 : 2); const m = new THREE.Matrix4().makeRotationX(-0.05).setPosition(x, 1.475, z - 0.150); ay(RENK.deri, M.DERI); ic.yKutu(0, 0, 0, 0.46, 0.60, 0.080, 0.034, az ? 1 : 3, m); ay(RENK.kumas, M.KUMAS, K.YOK, MALZ.KUMAS); ic.yKutu(0, -0.03, 0.010, 0.29, 0.48, 0.075, 0.026, az ? 1 : 2, m); ay('#e8e0cd', M.KUMAS, K.YOK, MALZ.KUMAS); ic.yKutu(0, 0.23, 0.012, 0.28, 0.12, 0.078, 0.026, az ? 1 : 2, m);
    if (!az) { ay('#c0221a', M.PLASTIK, K.YOK, D); boru([-0.585, ST + 0.02, 5.14], [-0.585, ST + 0.33, 5.14], 0.048, 16); ic.geo(new THREE.SphereGeometry(0.048, 14, 6, 0, Math.PI * 2, 0, Math.PI / 2).translate(-0.585, ST + 0.33, 5.14)); ay('#17181b', M.PLASTIK); boru([-0.585, ST + 0.37, 5.14], [-0.585, ST + 0.41, 5.14], 0.014, 10); boru([-0.585, ST + 0.405, 5.14], [-0.585, ST + 0.395, 5.21], 0.008, 6); boru([-0.585, ST + 0.395, 5.185], [-0.540, ST + 0.18, 5.165], 0.008, 6); ay('#e8e4da', M.PLASTIK, K.YOK, D); kutu(-0.615, -0.555, ST + 0.13, ST + 0.23, 5.1878, 5.1885); }
  }

  // ============================ BAGAJIN İÇİ (kapaklar açılınca) ============================
  { const y0 = 0.32, y1 = 1.17, z0 = -0.68, z1 = 2.83, X = 1.235; ay('#4a4d52', M.HALI); yer(-X, X, y0, z0, z1); ay('#5b5e63', M.PLASTIK); yer(-X, X, y1, z0, z1, [0, -1, 0]); dikZ(z0, -X, X, y0, y1, 1); dikZ(z1, -X, X, y0, y1, -1); dikX(0, y0, y1, z0, z1, 1); dikX(0, y0, y1, z0, z1, -1);
    ay('#fff0d2', M.LED, K.IC, D); for (const s of [1, -1]) yer(s * 0.95 - 0.02, s * 0.95 + 0.02, y1 - 0.004, 0.55, 1.60, [0, -1, 0]);
    const V = [['#7a1f24', 0.46, 0.66, 0.28], ['#1f3a5c', 0.50, 0.60, 0.30], ['#2b2d31', 0.42, 0.54, 0.26], ['#7b6a4a', 0.52, 0.40, 0.34], ['#2f5a44', 0.44, 0.62, 0.27], ['#8a4a1f', 0.48, 0.36, 0.30]];
    for (const s of [-1, 1]) (s < 0 ? [[0, 2.45], [1, 1.86], [3, 1.22], [4, 0.66], [2, 0.10], [5, -0.40]] : [[2, 2.40], [4, 1.80], [5, 1.05], [0, 0.20]]).forEach(([i, z], q) => { const [r, w, h, d] = V[i], x = s * (0.62 + 0.10 * ((q * 7) % 3) / 2); ay(r, M.PLASTIK, K.YOK, D); const m = new THREE.Matrix4().makeRotationY(((q * 5) % 7 - 3) * 0.035).setPosition(x, y0 + h / 2 + 0.004, z); ic.yKutu(0, 0, 0, d * 1.5, h, w, 0.035, 1, m); if (az) return; ay('#141518', M.PLASTIK); ic.yKutu(s * d * 0.75, h * 0.25, 0, 0.02, 0.03, 0.16, 0.008, 1, m); for (const e of [-0.3, 0.3]) ic.yKutu(s * d * 0.752, 0, w * e, 0.006, h * 0.86, 0.022, 0.002, 1, m); });
  }
}

// ---------------------------------------------------------------------------------------------
// Örnekli koltuk + yolcu malzemesi ve gece salon ışığı
// ---------------------------------------------------------------------------------------------
// Gece: K.IC kanalı (uL[6]) yanınca salonun döşemesi kendi renginde ılık parlar; şoför yerinde (z > 4,8) çok az (cama yansıma olmasın)
const SALON_ISIK = `#include <emissivemap_fragment>
{ float si = smoothstep(0.4, 1.4, uL[6]); if (si > 0.0) { float sz = 1.0 - smoothstep(4.55, 5.0, vKabP.z), sy = 0.45 + 0.55 * clamp(normalize(vKabN).y * 0.7 + 0.5, 0.0, 1.0);
  sy *= 0.65 + 0.35 * smoothstep(1.5, 3.0, vKabP.y); totalEmissiveRadiance += diffuseColor.rgb * vec3(1.0, 0.80, 0.56) * si * sy * mix(0.012, 0.15, sz) * step(1.5, vKabP.y + 1.0 - sz); } }`;
function salonIsigi(mat, ad) {
  const eski = mat.onBeforeCompile, anahtar = mat.customProgramCacheKey();
  mat.onBeforeCompile = (sh, r) => { eski(sh, r); sh.fragmentShader = sh.fragmentShader.replace('#include <emissivemap_fragment>', SALON_ISIK); };
  mat.customProgramCacheKey = () => `${anahtar}-${ad}`; return mat;
}
const GRI_D = C(GRI).r.toFixed(5);
function koltukMalzemesi(lamba, uSabit, kabin, uYolcu) {
  const mat = salonIsigi(fotoIcMalzemesi(lamba.uL, uSabit, { kabin }), 'otobus-koltuk-v2'), eski = mat.onBeforeCompile;
  mat.onBeforeCompile = (sh, r) => {
    eski(sh, r); sh.uniforms.uYolcu = uYolcu;
    sh.vertexShader = sh.vertexShader.replace('#include <common>', `#include <common>
attribute float aKisi; attribute vec4 aYolcu; attribute vec4 aGiysi; attribute vec4 aAlt; uniform float uYolcu;
vec3 yolcuDon(vec3 v, float a) { float c = cos(a), s = sin(a); return vec3(c * v.x + s * v.z, v.y, c * v.z - s * v.x); }
vec3 basEg(vec3 v, float t) { float c = cos(aGiysi.w * t), s = sin(aGiysi.w * t); v = vec3(v.x, c * v.y - s * v.z, s * v.y + c * v.z); c = cos(aAlt.w * t); s = sin(aAlt.w * t); return vec3(c * v.x - s * v.y, s * v.x + c * v.y, v.z); }
float yolcuBas(float y) { return smoothstep(0.50, 0.58, y); }${SAC_GLSL}${BAS_GLSL}`)
      .replace('#include <beginnormal_vertex>', `#include <beginnormal_vertex>
if (aKisi > 0.5) {
  float yt = yolcuBas(position.y); if (aKisi > 6.5) { if (aKisi < 7.5) objectNormal = basYon(position, objectNormal, mod(aYolcu.w, 4.0)); objectNormal = basEg(objectNormal, yt); }
  objectNormal = yolcuDon(objectNormal, aYolcu.y + aYolcu.z * yt);
}`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
if (aKisi > 0.5) {
  int kisi = int(aKisi + 0.5); float yt = yolcuBas(position.y), tip = mod(aYolcu.w, 4.0); vec3 q = transformed;
  if (kisi >= 7) { // baş: biçim, çocukta büyük baş, eğilme
    if (kisi == 7) q = basYer(position, normal, tip); const vec3 y0 = vec3(0.0, 0.52, -0.13), y1 = vec3(0.0, 0.585, -0.128);
    q = y0 + (q - y0) * (1.0 + max(0.0, 0.92 - aYolcu.x) * 0.9); q = y1 + basEg(q - y1, yt);
  }
  q.z += 0.13; q = yolcuDon(q, aYolcu.y + aYolcu.z * yt) * aYolcu.x; q.z -= 0.13; transformed = q;
  if (float(gl_InstanceID) + 0.5 > uYolcu || (kisi == 8 && (tip < 1.5 || tip > 2.5)) || (kisi == 9 && (tip > 2.5 || (tip > 0.5 && tip < 1.5)))) transformed = vec3(0.0, -0.2, 0.0);
  vec3 ten = mix(vec3(0.58, 0.34, 0.22), vec3(0.40, 0.22, 0.135), fract(float(gl_InstanceID) * 0.37));
  vec3 kr = kisi == 1 ? aGiysi.rgb : kisi == 2 ? mix(vec3(0.028, 0.034, 0.052), aGiysi.rgb, 0.10) : kisi == 6 ? vColor.rgb : kisi == 8 ? aAlt.rgb * 0.8 : ten;
  if (kisi != 6) vColor.rgb *= kr / ${GRI_D};
}`)
      // yeni varying açılmaz (telefonda sınır dar): başta nesne normali saç/örtü rengini, malzeme no'su kişinin çeşidini taşır
      .replace('vObjN = normalize(normal);', `vObjN = normalize(normal);
if (aKisi > 6.5 && aKisi < 7.5) { vObjN = aAlt.rgb; vMalz = 20.0 + mod(aYolcu.w, 32.0); }
if (aKisi > 0.5 && aKisi < 1.5) vKanal = -1.0 - floor(aYolcu.w / 32.0);`)
      .replace('vKabP = (uKabinM * vec4(position, 1.0)).xyz;\nvKabN = mat3(uKabinM) * normal;', 'vKabP = (uKabinM * (instanceMatrix * vec4(transformed, 1.0))).xyz;\nvKabN = mat3(uKabinM) * (mat3(instanceMatrix) * objectNormal);');
    sh.fragmentShader = sh.fragmentShader.replace('void main() {', `${SAC_GLSL}${YUZ_GLSL}
void main() {`).replace('#include <color_fragment>', `#include <color_fragment>
{
  vec3 yF = fwidth(vObjP); float yPk = 0.6 * max(yF.x, max(yF.y, yF.z)), yV = floor(vMalz - 19.5), yG = floor(-vKanal - 0.5);
  if (yV > -0.5) diffuseColor.rgb = yuzBoya(vObjP, diffuseColor.rgb, vObjN, mod(yV, 4.0), mod(floor(yV / 4.0), 4.0), floor(yV / 16.0), yPk);
  else if (yG > -0.5) diffuseColor.rgb = giysiBoya(vObjP, diffuseColor.rgb, yG, yPk);
}`);
  };
  return mat;
}
const GIYSI = ['#6b2f2f', '#2c4a72', '#3d5a3c', '#b8ad98', '#3a3c42', '#7c5c3a', '#543a58', '#b9bbbe', '#23424a', '#8a4a30', '#4c5a6e', '#6a7050', '#1f2430', '#93806a'], SAC = ['#17130f', '#2a1d14', '#0f0f12', '#6a6a6a', '#3a281a'], ORTU = ['#d8cfc0', '#5b3a55', '#2d4f63', '#8a5a4c', '#3f5a48', '#bfa974', '#dedad2', '#33333c'], KASKET = ['#3b3d42', '#4a3f33', '#23262d', '#5a564e'];
// i. yolcunun çeşidi: [ölçek, gövde yönü, baş yönü, tip + 4·sakal + 16·uyku + 32·giysi, öne eğik, yana eğik, saç/örtü rengi, giysi rengi]
function yolcuCesit(i, x) {
  const rs = (k) => { const v = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return v - Math.floor(v); }, sec = (L, k) => L[Math.floor(rs(k) * L.length)], t = rs(1), cocuk = t > 0.86 && x < -0.6 && x > -0.94; // çocuk cam kenarında, yanında büyüğü oturur
  const tip = cocuk ? (rs(13) < 0.5 ? 0 : 3) : t < 0.42 ? 0 : t < 0.54 ? 2 : t < 0.80 ? 1 : 3, sakal = cocuk || tip % 2 ? 0 : tip === 2 ? (rs(3) < 0.7 ? 1 : 3) : [0, 0, 2, 2, 1, 3][Math.floor(rs(3) * 6)];
  const cam = x > 0 ? 1 : -1, hal = rs(4), uyku = hal > 0.86 ? 1 : 0; let yon = (rs(5) - 0.5) * 0.36, one = 0.03 + rs(6) * 0.09, yan = (rs(7) - 0.5) * 0.08;
  if (uyku) { one = 0.20 + rs(6) * 0.14; yan = -cam * (0.10 + rs(7) * 0.14); yon = cam * 0.15; } else if (hal > 0.62) yon = cam * (0.40 + rs(5) * 0.35); else if (hal > 0.50) yon = -cam * (0.30 + rs(5) * 0.35); else if (hal > 0.38) one = 0.26 + rs(6) * 0.10;
  return [cocuk ? 0.72 + rs(8) * 0.10 : (tip % 2 ? 0.94 : 0.98) + rs(8) * 0.07, (rs(9) - 0.5) * 0.10, yon, tip + 4 * sakal + 16 * uyku + 32 * (tip === 1 ? (rs(10) < 0.5 ? 0 : 1) : Math.floor(rs(10) * 4)), one, yan, tip === 1 ? sec(ORTU, 11) : tip === 2 ? sec(KASKET, 11) : cocuk ? SAC[Math.floor(rs(11) * 2)] : sec(SAC, 11), GIYSI[(i * 5 + Math.floor(rs(12) * 4)) % GIYSI.length]];
}

// Uzak ve sade gövde için birkaç kutuluk salon: camın ardı boş görünmez
function sadeSalon(grup, malz) {
  const ic = icYiginHazirla(new Yigin()); ic.ayar('#3a3d43', M.HALI); ic.kutu(-1.2, 1.2, TB - 0.02, TB, ZA, ZO); ic.ayar('#6a6d73', M.PLASTIK); ic.kutu(-1.2, 1.2, 3.0, 3.35, ZA, 4.55); ic.ayar(RENK.kumas, M.KUMAS); for (let i = 0; i < 14; i++) { const z = 4.12 - i * 0.70; ic.kutu(0.64, 1.12, TB, 2.72, z - 0.10, z); if (z < -1.3 && z > -2.4) continue; ic.kutu(-1.14, -0.09, TB, 2.72, z - 0.10, z); }
  ic.ayar('#1c1d21', M.PLASTIK); ic.kutu(-1.2, 1.24, 0.80, 1.38, 5.95, 6.12); ic.kutu(0.40, 0.88, ST, 2.2, 4.78, 4.92); const m = new THREE.Mesh(ic.geometri(), malz); m.name = 'otobus_ic'; m.castShadow = false; grup.add(m); return m;
}

// ---------------------------------------------------------------------------------------------
export function otobusIcKur({ mobil = false, sade = false, grup, lamba, uSabit = { value: new THREE.Vector2(1.4, 1.0) }, hat = 'AĞRI - ANKARA', tur = 'otobus', yanAynalar = null, korunan = new Set() }) {
  const bos = () => {}, koltuklar = YERLER.map(({ x, y, z }) => ({ x, y, z })), ayrM = ayrintiMalzemesi(lamba.uL, uSabit), icAg = new Ag(), lamAg = new Ag();
  const cfg = { tur, goz: GOZ, en: 2.4, yTaban: ST, direksiyonR: R, direksiyonIleri: KOLON.ileri, direksiyonAsagi: KOLON.asagi, kolonEgim: KOLON.egim, maxKmh: 140, maxRpm: 3000, yalnizSurucu: true, koltuklarDisarda: true, tavansiz: true };
  if (sade) {
    const s = aracIciKur(grup, korunan, icAg, lamAg, ayrM, lamba.mat, { ...cfg, acikKabin: true }, { ic: false, mobil }), m = sadeSalon(grup, ayrM); ortamBagla(m, [[ayrM, 0.5]]);
    return { direksiyon: s.direksiyon, ibreler: s.ibreler, kabinGoz: s.kabinGoz, icGorunum: s.icGorunum ?? bos, kollariGuncelle: s.kollariGuncelle ?? bos, aynalar: null, koltuklar, yolcuAyarla: bos, kapiDurum: bos, degis: bos, malzemeler: { ic: ayrM }, cizim: 1 };
  }
  const az = !!mobil, u = kabinIsikUniform(), uTers = { value: new THREE.Matrix4() }, uIc = { ...u, uKabinM: { value: new THREE.Matrix4() }, uKabinTers: uTers }, uDir = { ...u, uKabinM: { value: new THREE.Matrix4() }, uKabinTers: uTers };
  // iç mekân yığını
  const ic = icYiginHazirla(new Yigin()), ek = otobusEkranKur({ mobil, uL: lamba.uL, hat, maxKmh: 140, maxRpm: 3000 });
  const [gx, gy, gz] = GOZ, yer = soforYeriKur(ic, { az, goz: GOZ, R, kolon: { sx: gx, sy: gy - KOLON.asagi, sz: gz + KOLON.ileri, k: KOLON.egim } }); kaplamaCiz(ic, az);
  const ekranAg = ek.yerlestir(yer.gosterge, yer.orta); grup.add(ekranAg); korunan.add(ekranAg);
  const icSon = aracIciKur(grup, korunan, icAg, lamAg, ayrM, lamba.mat, { ...cfg, ibreler: ek.ibreler, icGorunum: ek.gorunum, kabinIsik: uDir, direksiyonTema: DIR_TEMA }, { mobil });
  if (icSon.direksiyon?.geometry) { icSon.direksiyon.geometry.dispose(); icSon.direksiyon.geometry = gercekciDireksiyonGeometrisi(R, az ? 1 : 2, DIR_TEMA); }
  ic.agAktar(icAg); ic.agAktar(lamAg, { lamba: true, malzeme: M.LENS });
  // aynalar: önce dikiz aynası (salonu gösterir), sonra dış gövdenin iki yan aynası
  const yan = yanAynalar ?? [['sol', 1], ['sag', -1]].map(([ad, s]) => ({ ...aynaTabani(OLCU.AYNA[ad], GOZ, [s * 0.16, -0.045, -1]), w: OLCU.AYNA.w, h: OLCU.AYNA.h, kose: OLCU.AYNA.kose, disbukey: OLCU.AYNA.disbukey }));
  const aynalar = aynaKur(grup, [yer.icAyna, ...yan], { mobil }); if (aynalar) korunan.add(aynalar.mesh);

  // sabit iç mekân ağı
  const icM = salonIsigi(fotoIcMalzemesi(lamba.uL, uSabit, { kabin: uIc }), 'otobus-salon-v1'), geo = ic.geometri(), icP = geo.attributes.position.array;
  const icAgi = new THREE.Mesh(geo, icM); icAgi.name = 'otobus_ic'; icAgi.castShadow = !mobil; icAgi.receiveShadow = true; grup.add(icAgi);

  // koltuklar ve yolcular: tek örnekli ağ. Boşken aynı öznitelikleri paylaşan, yalnız koltuğu sayan geometri kullanılır
  const Y = icYiginHazirla(new Yigin()), sinir = [[0, 0]]; koltukCiz(Y, az); const nKoltuk = Y.P.length / 3; yolcuCiz(Y, az, (k) => sinir.push([Y.P.length / 3, k]));
  const dolu = Y.geometri(), nTop = Y.P.length / 3, kisi = new Uint8Array(nTop); sinir.forEach(([b, k], i) => kisi.fill(k, b, sinir[i + 1]?.[0] ?? nTop)); dolu.setAttribute('aKisi', new THREE.BufferAttribute(kisi, 1));
  const n = YERLER.length, aY = new Float32Array(n * 4), aG = new Float32Array(n * 4), aA = new Float32Array(n * 4);
  for (let i = 0; i < n; i++) { const [olcek, govde, bas, kod, one, yan, sac, giysi] = yolcuCesit(i, YERLER[i].x), g = C(giysi), s = C(sac); aY.set([olcek, govde, bas, kod], i * 4); aG.set([g.r, g.g, g.b, one], i * 4); aA.set([s.r, s.g, s.b, yan], i * 4); }
  dolu.setAttribute('aYolcu', new THREE.InstancedBufferAttribute(aY, 4)); dolu.setAttribute('aGiysi', new THREE.InstancedBufferAttribute(aG, 4)); dolu.setAttribute('aAlt', new THREE.InstancedBufferAttribute(aA, 4));
  const bosG = new THREE.BufferGeometry(); for (const [ad, a] of Object.entries(dolu.attributes)) bosG.setAttribute(ad, a); bosG.setIndex(new THREE.BufferAttribute(Uint16Array.from({ length: nKoltuk }, (_, i) => i), 1)); bosG.computeBoundingSphere();
  const uYolcu = { value: 0 }, kM = koltukMalzemesi(lamba, uSabit, uIc, uYolcu), kAg = new THREE.InstancedMesh(bosG, kM, n); kAg.name = 'otobus_koltuk_ic'; kAg.castShadow = false; kAg.receiveShadow = true;
  { const m = new THREE.Matrix4(), q = new THREE.Quaternion(); YERLER.forEach((k, i) => kAg.setMatrixAt(i, m.compose(new THREE.Vector3(k.x, k.y, k.z), q, new THREE.Vector3(k.e, 1, 1)))); kAg.instanceMatrix.needsUpdate = true; kAg.computeBoundingBox(); kAg.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 2.3, -0.8), 5.9); }
  grup.add(kAg); let yolcu = 0;

  // ortam yansıması, kabin ışığı (bir kez hesaplanır; koltuklar kaba kutularla engel olur)
  const sahte = {}; ortamBagla(sahte, [[icM, 0.5], [kM, 0.5]]); let isikli = false;
  const isikEngel = () => { const E = new Yigin(); E.ayar('#000'); for (const k of YERLER) { const h = 0.24 * k.e; E.dortgen([k.x - h, k.y, k.z - 0.2], [k.x + h, k.y, k.z - 0.2], [k.x + h, k.y, k.z + 0.26], [k.x - h, k.y, k.z + 0.26]); E.dortgen([k.x - h, k.y, k.z - 0.22], [k.x + h, k.y, k.z - 0.22], [k.x + h, k.y + 0.78, k.z - 0.36], [k.x - h, k.y + 0.78, k.z - 0.36]); } return E.P; };
  const once = function (renderer, sahne) {
    sahte.onBeforeRender(renderer, sahne); u.uKNotr.value = renderer.toneMapping === THREE.NeutralToneMapping ? 1 : 0; u.uKPoz.value = renderer.toneMappingExposure;
    uTers.value.copy(grup.matrixWorld).invert(); uDir.uKabinM.value.multiplyMatrices(uTers.value, icSon.direksiyon.matrixWorld);
    if (!isikli) { isikli = true; kabinIsikHesapla(u, { kutu: { x0: -1.30, x1: 1.30, y0: 0.25, y1: 3.45, z0: -6.30, z1: 6.55 }, engeller: [icP, isikEngel()], mobil: true, bitti: () => { grup.userData.kabinIsikHazir = true; } }); }
  };
  icAgi.onBeforeRender = once; kAg.onBeforeRender = once;

  return {
    direksiyon: icSon.direksiyon, ibreler: icSon.ibreler, kabinGoz: icSon.kabinGoz, kollariGuncelle: icSon.kollariGuncelle, aynalar, koltuklar,
    icGorunum(acik) { icSon.icGorunum(acik); aynalar?.gorunum(acik); },
    // salonda n yolcu oturur (koltuklar dizisinin ilk n yeri)
    yolcuAyarla(k) { k = Math.max(0, Math.min(n, Math.round(Number(k) || 0))); if (k === yolcu) return; yolcu = k; uYolcu.value = k; kAg.geometry = k ? dolu : bosG; ek.degis('yolcu', k); },
    kapiDurum(t) { ek.degis('kapi', t > 0.02); },
    degis(alan, deger) { ek.degis(alan, deger); },
    malzemeler: { ic: icM, koltuk: kM, ekran: ek.malzeme }, cizim: 5,
    ucgen: { ic: icP.length / 9, koltuk: nKoltuk / 3, yolcu: (nTop - nKoltuk) / 3, direksiyon: (icSon.direksiyon?.geometry?.attributes.position.count ?? 0) / 3 },
  };
}
const DIR_TEMA = { duzTaban: false, kulakcik: false, simitRenk: '#1b1c20', gobekRenk: '#17181b', dikis: '#c98a3c', metalRenk: '#a9afb6', vurgu: '#c9923f' };
