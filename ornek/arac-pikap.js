// Çift Kabin Pikap (2020'ler, 4 kapılı 4x4 iş ve köy aracı): markasız, özgün tasarım. Örnek alınan sınıf: bugünün bir tonluk çift
// kabin pikapları (dik burun, altıgen geniş ızgara, kabarık çamurluklar ve kalın siyah plastik dodikler, yüksek duruş, kabinden ayrı
// açık kasa, kasa takla demiri, basamak boruları, dikey stoplar, basamaklı çelik arka tampon). Logo, amblem, yazı yok.
// Gövde altyapısı arac-makam.js ile aynı (kesitlerden loft, oyulmuş jant kemerleri, cam evi bölgeleri, ışınla yüzeye sarılan
// farlar ve stoplar). Ek: kabin ile kasa arasında gerçek aralık, içi boş kasa (taban, yan duvarlar, davlumbazlar, kapak).
// Ölçüler: boy ~5,37, en 1,89, yükseklik 1,82, dingil 3,085, iz 1,57, 265/65 R17, yerden 29 cm; kasa içi 1,55 × 1,58 × 0,48.
// İç: arac-kokpit.js (koyu gri kumaş, kiremit dikiş, fırçalı metal) + arka sıra. Göz 1,47 m.
// Çizim: boya, ayrıntı, cam, tekerlek, plaka, iç, aynalar, direksiyon + sürücü. Sade (trafik): 2 çizim.
// Sözleşme (araclar-modeller.js ile aynı): pikapOlustur({ mobil, renk, plaka, ic, plakaMalzemesi }, bilgi?) → makamOlustur ile aynı.
// Yerel eksenler: +Z ileri, +X sol (sürücü), +Y yukarı; lastiklerin altı tam y = 0. Kasa tabanı: PIKAP_KASA.
import * as THREE from './lib/three.module.js';
import { C, lambaMalzemesiKur, MALZ } from './arac-ic.js';
import {
  egri, kuvvet, yumusak, yumusakMin, bez, M, K, Yigin, yerYansimasi, ayrintiMalzemesi, tekerMalzemesi, ortamBagla,
  plakaYedekMalzeme, izgaraNormal, hucreYaz, yuzHaritasi,
} from './arac-ortak.js';
import { icMekanKur, icYiginHazirla, yanAynaKur, arkaBolumKur, arkaSiraKur, camDudagi, aynaZ } from './arac-ic-kur.js';

// 2.080 kg, ~200 PS dizel, dört çeker: 0-100 ~10 sn, 180 km/sa; yaprak yaylı arka, sert ama uzun yollu
export const PIKAP_SURUS = { maxHiz: 50, ivme: 9.6, fren: 16.5, donus: 0.88, agirlik: 2080, yerdenYukseklik: 0.29, tekerYaricap: 0.388, aks: 3.085, burun: 2.5, yariEn: 0.88 };
// Kasanın içi (yük dizmek için): x yarı eni, davlumbaz arası yarı en, taban y, ön ve arka z
export const PIKAP_KASA = { x: 0.78, xDar: 0.56, y: 0.755, z0: -1.10, z1: -2.57 };

// ---------------------------------------------------------------------------------------------
// Ölçüler (m)
// ---------------------------------------------------------------------------------------------
const ON_AKS = 1.56, ARKA_AKS = -1.525, R_TEKER = 0.388;
const IZ_ON = 0.785, IZ_ARKA = 0.785;
const KEMER = [{ zw: ON_AKS, r: 0.445, xi: 0.58 }, { zw: ARKA_AKS, r: 0.445, xi: 0.60 }];
const Z_ON_KAP = 2.35, RC_ON = 0.16, M_ON = 4.6, YM_ON = 0.78;       // dik burun → uç z ≈ 2,52
const Z_ARKA_KAP = -2.655, RC_ARKA = 0.055, M_ARKA = 7.0, YM_ARKA = 0.90; // düz kuyruk (kasa kapağı) → uç z ≈ -2,71
const Z_CAM_ON = 1.10, Z_CAM_ARKA = -1.02;                          // ön cam tabanı, kabinin arkası
const Z_CAM_UST = 0.28, Z_ARKA_CAM_UST = -0.900;                    // ön cam üstü, dik arka camın üstü
const Z_KASA = -1.045, Z_KAPAK = -2.60;                             // kasanın önü (kabinle arası 2,5 cm boş), kasa kapağının içi
const Y_KASA = 0.755, KASA_DUVAR = 0.085;                           // kasa tabanı, yan duvar kalınlığı
const BOLMELER = [{ z: -0.05, w: 0.095 }, { z: -0.70, w: 0.030 }];  // siyah B direği, arka kapı / sabit cam ayırıcı
const Z_C = -0.905, EGIM_C = 4.2;                                   // C direği: yan cam arkada dik biter
const GOZ = [0.38, 1.47, 0.10];

// Renkler
const KROM_R = '#dfe2e6', LASTIK_R = '#0f1012', JANT_R = '#17181b', JANT_YUZ = '#a9adb2', KALIPER_R = '#5a5d61', SATEN = '#a9adb1', DODIK = '#15161a', KASA_R = '#1a1b1e';
const TAVAN_R = '#b5b2ab', DIREK_R = '#a3a09a', HALI_R = '#1b1a19', PLASTIK_R = '#1c1c1d', TORP = '#232426';
const KUMAS_R = '#34363a', KUMAS_ORTA = '#26272b', DIKIS = '#b4532a';

// ---------------------------------------------------------------------------------------------
// Gövde profilleri (z → değer; z artan sırada)
// ---------------------------------------------------------------------------------------------
const PR = {
  w: egri([[-2.655, 0.882], [-2.40, 0.902], [-2.00, 0.915], [-1.525, 0.920], [-1.00, 0.918], [0.0, 0.915], [1.00, 0.918], [1.56, 0.924], [1.90, 0.912], [2.15, 0.880], [2.35, 0.838]]),
  yc: egri([[-2.655, 0.880], [-1.50, 0.860], [0.0, 0.840], [1.00, 0.840], [1.60, 0.835], [2.35, 0.780]]),
  ybot: egri([[-2.655, 0.560], [-2.30, 0.500], [-1.90, 0.440], [-1.00, 0.400], [1.00, 0.400], [1.80, 0.405], [2.10, 0.425], [2.35, 0.440]]),
  ins: egri([[-2.655, 0.052], [-1.10, 0.050], [0.0, 0.056], [0.70, 0.066], [1.10, 0.088], [1.56, 0.118], [2.35, 0.128]]),
  yb: egri([[-2.655, 1.222], [-1.60, 1.218], [-1.00, 1.208], [-0.40, 1.194], [0.40, 1.180], [1.10, 1.170], [1.56, 1.158], [1.90, 1.138], [2.15, 1.106], [2.35, 1.052]]),
  al: egri([[-2.655, 0.62], [-1.30, 0.40], [-1.00, 0.26], [-0.60, 0.22], [0.70, 0.22], [1.00, 0.36], [1.24, 0.54], [1.56, 0.62], [2.35, 0.72]]),
  yt: egri([[-2.655, 1.236], [-1.60, 1.236], [-1.00, 1.232], [0.40, 1.230], [1.10, 1.244], [1.30, 1.238], [1.56, 1.226], [1.90, 1.202], [2.15, 1.168], [2.35, 1.108]]),
  nl: egri([[-2.655, 7.0], [-1.50, 5.5], [1.50, 5.5], [2.35, 7.5]]),
  lu: egri([[-2.655, 0.05], [-1.05, 0.10], [0.80, 0.14], [1.15, 0.07], [2.35, 0.05]]),
  yk: egri([[-2.655, 0.36], [0.80, 0.40], [1.15, 0.32], [2.35, 0.28]]),
  // kabin
  ycl: egri([[-1.020, 1.232], [-1.008, 1.292], [-0.985, 1.430], [-0.960, 1.565], [-0.935, 1.678], [-0.912, 1.738], [-0.880, 1.770], [-0.80, 1.788], [-0.50, 1.808], [-0.10, 1.819], [0.12, 1.813], [0.26, 1.792], [0.36, 1.748], [0.50, 1.660], [0.70, 1.524], [0.90, 1.384], [1.10, 1.240]]),
  ag: egri([[-1.02, 0.30], [-0.80, 0.24], [0.0, 0.23], [0.60, 0.26], [1.10, 0.36]]),
  xt3: egri([[-1.02, 0.720], [-0.95, 0.690], [-0.90, 0.650], [-0.80, 0.622], [-0.50, 0.615], [0.10, 0.625], [0.34, 0.660], [0.60, 0.728], [1.10, 0.812]]),
};
// Omuz hattı: yanda fardan stopa uzanan kırık (üstü dışa çıkar, altı içe çöker)
const HAT_Y = egri([[-2.655, 1.085], [-1.40, 1.072], [0.0, 1.050], [1.00, 1.034], [1.56, 1.026], [2.00, 1.004], [2.35, 0.975]]);
const hatGuc = (z) => yumusak(2.30, 1.95, z) * (0.6 + 0.4 * yumusak(-2.60, -2.2, z));
const HAT_DIS = 0.0075, HAT_IC = 0.0090;
// Kaput sırtı: iki kalın kırık, arası yüksek (güç kabartması)
const SIRT_X = egri([[1.10, 0.560], [1.56, 0.520], [2.35, 0.470]]);
const sirtGuc = (z) => yumusak(1.14, 1.42, z) * yumusak(2.40, 2.14, z);
// Çamurluk kabarması: jant kemerlerinin çevresinde sac dışa çıkar
const kabar = (z, y) => { let b = 0; for (const km of KEMER) { const d = Math.hypot(z - km.zw, y - R_TEKER); b += 0.024 * yumusak(km.r + 0.200, km.r + 0.045, d); } return b; };

function kesit(z) {
  const w = PR.w(z), ins = PR.ins(z);
  return {
    z, w, yc: PR.yc(z), ybot: PR.ybot(z), xb: w - ins, yb: PR.yb(z), al: PR.al(z), yt: PR.yt(z), nl: PR.nl(z), lu: PR.lu(z), yk: PR.yk(z),
    hy: HAT_Y(z), hg: hatGuc(z), sx: SIRT_X(z), sg: sirtGuc(z), eg: yumusak(1.06, 0.90, z) * yumusak(-1.06, -0.90, z),
  };
}
// Alt süperelips: a = 0 alt orta → a = 1 en geniş nokta (dik teğet); kapı altında yumuşak bir dışa kırık
function altN(k, a) {
  const th = (1 - a) * Math.PI * 0.5, p = 2 / k.nl, y = k.yc - (k.yc - k.ybot) * kuvvet(Math.sin(th), p);
  const x = k.w * kuvvet(Math.sin(a * Math.PI * 0.5), p);
  return [x + (k.eg > 0 ? 0.011 * k.eg * yumusak(0.68, 0.58, y) * yumusak(0.47, 0.53, y) : 0) + kabar(k.z, y) * yumusak(0.70, 0.96, x / k.w), y];
}
// Yan (omuz): a = 0 en geniş nokta (dik) → a = 1 bel çizgisi (teğet açısı al), omuz hattı üstüne eklenir
function hat(k, y) {
  if (k.hg <= 0) return 0;
  const d = k.hy - y;
  if (d <= 0) { const u = Math.min(1, -d / Math.max(0.01, k.yb - k.hy)); return k.hg * HAT_DIS * (1 - u) * (1 - u); }
  return k.hg * (d < 0.03 ? HAT_DIS - (HAT_DIS + HAT_IC) * d / 0.03 : -HAT_IC * (1 - yumusak(0.03, Math.min(0.17, k.hy - k.yc), d)));
}
function yanN(k, a) {
  const h = k.yb - k.yc, sa = Math.sin(k.al), ca = Math.cos(k.al), L = Math.hypot(k.w - k.xb, h) * k.yk;
  const p = bez([k.w, k.yc], [k.w, k.yc + h * 0.45], [k.xb + sa * L, k.yb - ca * L], [k.xb, k.yb], a);
  p[0] += hat(k, p[1]) + kabar(k.z, p[1]);
  return p;
}
// Üst (kaput / bagaj): a = 0 bel çizgisi (aynı teğet) → a = 1 orta (yatay)
function ustN(k, a) {
  const sa = Math.sin(k.al), ca = Math.cos(k.al), L = k.xb * k.lu;
  const p = bez([k.xb, k.yb], [k.xb - sa * L, k.yb + ca * L], [k.xb * 0.52, k.yt], [0, k.yt], a);
  if (k.sg > 0) p[1] += 0.017 * k.sg * yumusak(k.sx + 0.026, k.sx - 0.026, p[0]);
  return p;
}
// Kesit sütunları: kırıkların tam üstüne ve iki yanına düşen örnekler (ortadan bele, belden en geniş noktaya)
const bul = (f, hedef, artan) => { let lo = 0, hi = 1; for (let i = 0; i < 26; i++) { const m = (lo + hi) / 2; if ((f(m) < hedef) === artan) lo = m; else hi = m; } return (lo + hi) / 2; };
function ustSutun(k, Nt) {
  if (Nt < 8) return Array.from({ length: Nt + 1 }, (_, i) => 1 - i / Nt);
  const s = k.sx, ic = s - 0.028, dis = s + 0.028, xs = [ic * 0.26, ic * 0.52, ic * 0.77, ic, s - 0.009, s + 0.009, dis];
  const kalan = Nt - 1 - xs.length; for (let i = 1; i <= kalan; i++) xs.push(dis + (k.xb - dis) * i / (kalan + 1));
  return [1, ...xs.map((x) => bul((a) => ustN(k, a)[0], x, false)), 0];
}
function yanSutun(k, Ns) {
  const y = k.hy, u = k.yb - y, g = y - k.yc;
  const ys = Ns < 4 ? [y, y - g * 0.45] : Ns < 8 ? [y, y - Math.min(0.03, g * 0.3), y - g * 0.55] : [y + u * 0.68, y + u * 0.36, y + Math.min(0.012, u * 0.15), y, y - g * 0.045, y - Math.min(0.03, g * 0.16), y - g * 0.29, y - g * 0.46, y - g * 0.64, y - g * 0.82];
  return [1, ...ys.map((q) => bul((a) => yanN(k, a)[1], q, true)), 0];
}
// Kabin (cam evi): t = 0 bel → t = 1 tavan ortası; uçlarda kaput/bagaj eğrisine karışır (β)
function kabinBeta(z) { return Math.min(yumusak(Z_CAM_ON, Z_CAM_ON - 0.10, z), yumusak(Z_CAM_ARKA, Z_CAM_ARKA + 0.022, z)); }
function kabinN(k, ycl, ag, beta, t) {
  const u = ustN(k, t);
  if (beta <= 0) return u;
  const h = Math.max(0.001, ycl - k.yb), sa = Math.sin(ag), ca = Math.cos(ag);
  const c = bez([k.xb, k.yb], [k.xb - sa * 0.96 * h, k.yb + ca * 0.96 * h], [k.xb * 0.70, ycl], [0, ycl], t);
  return [u[0] + (c[0] - u[0]) * beta, u[1] + (c[1] - u[1]) * beta];
}
const kabinNokta = (z, t) => kabinN(kesit(z), PR.ycl(z), PR.ag(z), kabinBeta(z), t);

// Yan yüzeyde (x > 0) verilen z ve y için nokta (alt + omuz bandı; y tekdüze artar)
function yanNokta(z, y) {
  const k = kesit(z);
  let f, lo = 0, hi = 1;
  if (y <= k.yc) f = (a) => altN(k, a); else f = (a) => yanN(k, a);
  for (let i = 0; i < 22; i++) { const m = (lo + hi) * 0.5; if (f(m)[1] < y) lo = m; else hi = m; }
  return f((lo + hi) * 0.5)[0];
}
// Kaput/bagaj üstünde verilen z ve x için y (x tekdüze azalır)
function ustNokta(z, x) {
  const k = kesit(z);
  let lo = 0, hi = 1;
  for (let i = 0; i < 22; i++) { const m = (lo + hi) * 0.5; if (ustN(k, m)[0] > x) lo = m; else hi = m; }
  return ustN(k, (lo + hi) * 0.5)[1];
}

// ---------------------------------------------------------------------------------------------
// Tekerlek (merkez orijinde, eksen X, jant yüzü +X): 265/65 R17 arazi lastiği (bloklu omuz), altı çatal kollu iki tonlu alaşım
// jant, fren diski ve kaliper. L: 2 ayrıntılı, 1 telefon, 0 sade (trafik)
// ---------------------------------------------------------------------------------------------
function tekerYigini(L) {
  const y = new Yigin();
  const seg = [10, 14, 40][L];
  const torna = (prof, renk, m, segS = seg) => { // prof: [r, x] çiftleri → x ekseni etrafında döndür
    y.ayar(renk, m);
    const g = new THREE.LatheGeometry(prof.map(([r, x]) => new THREE.Vector2(r, -x)), segS);
    g.rotateZ(Math.PI / 2); // eksen Y → X (profil y → -x)
    y.geo(g);
  };
  const W = 0.1325, RJ = 0.224, RD = R_TEKER; // yarı lastik genişliği (265 mm), jant (17"), lastik
  const RT = L === 2 ? RD - 0.009 : RD;       // ayrıntılı lastikte bloklar tabandan 9 mm yükselir
  const lp = L === 2
    ? [[RJ + 0.002, -W * 0.90], [0.244, -W * 0.98], [0.290, -W * 1.03], [0.340, -W * 1.01], [0.366, -W * 0.93], [RT, -W * 0.72], [RT, W * 0.72], [0.366, W * 0.93], [0.340, W * 1.01], [0.290, W * 1.03], [0.244, W * 0.98], [RJ + 0.002, W * 0.90]]
    : [[RJ + 0.002, -W * 0.90], [0.310, -W * 1.03], [0.368, -W * 0.92], [RD, -W * 0.66], [RD, W * 0.66], [0.368, W * 0.92], [0.310, W * 1.03], [RJ + 0.002, W * 0.90]];
  torna(lp.slice().reverse(), LASTIK_R, M.LASTIK); // ters sıra: yanak dışa baksın
  if (L === 2) { // omuz blokları ve orta sıra: arazi deseni
    y.ayar('#131416', M.LASTIK);
    const n = 30, blok = (x, w, d, r0, h, a, bur) => y.geo(new THREE.BoxGeometry(w, h, d), new THREE.Matrix4().makeRotationX(a).multiply(new THREE.Matrix4().makeTranslation(x, r0, 0)).multiply(new THREE.Matrix4().makeRotationY(bur)));
    for (let i = 0; i < n; i++) {
      const a = i / n * Math.PI * 2, b = (i + 0.5) / n * Math.PI * 2;
      blok(W * 0.80, W * 0.40, 0.046, RD - 0.014, 0.022, a, 0.10); blok(-W * 0.80, W * 0.40, 0.046, RD - 0.014, 0.022, b, 0.10);
      blok(W * 0.26, W * 0.42, 0.044, RD - 0.008, 0.016, b, -0.32); blok(-W * 0.26, W * 0.42, 0.044, RD - 0.008, 0.016, a, -0.32);
    }
  }
  // jant dudağı + jant içi (koyu) + arka disk
  torna(L === 2 ? [[RJ - 0.014, W * 0.88], [RJ - 0.001, W * 0.93], [RJ + 0.004, W * 0.86], [RJ - 0.004, W * 0.78]] : [[RJ - 0.014, W * 0.88], [RJ + 0.004, W * 0.88], [RJ - 0.004, W * 0.78]], JANT_YUZ, M.JANT);
  torna([[RJ - 0.006, -W * 0.95], [RJ - 0.006, W * 0.78]], '#1a1b1e', M.JANT_KOYU, [8, 12, 28][L]);
  y.ayar('#141518', M.JANT_KOYU);
  y.geo(new THREE.CircleGeometry(RJ - 0.006, [8, 12, 28][L]).rotateY(Math.PI / 2).translate(-0.02, 0, 0));
  y.ayar('#74777b', M.DISK);
  if (L < 2) y.geo(new THREE.CircleGeometry(0.160, L ? 14 : 8).rotateY(Math.PI / 2).translate(-0.012, 0, 0));
  else {
    y.geo(new THREE.CylinderGeometry(0.160, 0.160, 0.028, 32, 1, false).rotateZ(Math.PI / 2).translate(-0.028, 0, 0));
    y.ayar('#2c2e31', M.DISK);
    y.geo(new THREE.CylinderGeometry(0.088, 0.088, 0.040, 18).rotateZ(Math.PI / 2).translate(-0.014, 0, 0));
  }
  if (L > 0) {
    y.s = 1; y.ayar(KALIPER_R, M.KALIPER);
    if (L === 1) y.kutu(-0.045, 0.004, 0.09, 0.165, -0.13, -0.03); else y.yKutu(-0.020, 0.122, -0.080, 0.056, 0.066, 0.15, 0.02, 2);
    y.s = 0;
  }
  // altı çatal kol: göbekten geniş çıkar, dudakta ikiye ayrılır; gümüş yüz + koyu yanlar, kollar arasında koyu cep
  const x0 = 0.062, x1 = 0.078, x2 = 0.098, d = 0.036;
  for (let i = 0; i < 6; i++) {
    const a0 = (i / 6) * Math.PI * 2;
    for (const yan of (L === 0 ? [0] : [-1, 1])) {
      const parca = (ra, rb, aa, ab, xa, xb, wa, wb) => {
        const ca = Math.cos(aa), sa = Math.sin(aa), cb = Math.cos(ab), sb = Math.sin(ab);
        const pa = [xa, ca * ra, sa * ra], pb = [xb, cb * rb, sb * rb], ta = [-sa, ca], tb = [-sb, cb];
        const q = (p, t, w, s, dx) => [p[0] + dx, p[1] + s * w * t[0], p[2] + s * w * t[1]];
        const A1 = q(pa, ta, wa, 1, 0), A2 = q(pa, ta, wa, -1, 0), A3 = q(pa, ta, wa * 0.8, -1, -d), A4 = q(pa, ta, wa * 0.8, 1, -d);
        const B1 = q(pb, tb, wb, 1, 0), B2 = q(pb, tb, wb, -1, 0), B3 = q(pb, tb, wb * 0.8, -1, -d), B4 = q(pb, tb, wb * 0.8, 1, -d);
        y.ayar(JANT_YUZ, [0.34, 0.55]); y.dortgen(A2, B2, B1, A1); // yüz dışa (+X) bakar
        if (L > 0) { y.ayar(JANT_R, M.JANT_KOYU); y.dortgen(A3, B3, B2, A2); y.dortgen(A1, B1, B4, A4); }
      };
      const aG = a0 + yan * 0.13, aD = a0 + yan * 0.235, am = a0 + yan * 0.165;
      if (L === 2) { parca(0.060, 0.135, aG, am, x0, x1, 0.0135, 0.0135); parca(0.135, RJ - 0.006, am, aD, x1, x2, 0.0135, 0.0155); }
      else parca(0.060, RJ - 0.006, L ? aG : a0, L ? aD : a0, x0, x2, L ? 0.0145 : 0.030, L ? 0.0155 : 0.034);
    }
    if (L === 2) { // çatalın dibindeki koyu köprü
      const ca = Math.cos(a0), sa = Math.sin(a0), t = [-sa, ca], q = (r, w, x) => [x, ca * r + w * t[0], sa * r + w * t[1]];
      y.ayar(JANT_R, M.JANT_KOYU); y.dortgen(q(0.062, -0.010, x0 - 0.004), q(0.128, -0.012, x1 - 0.008), q(0.128, 0.012, x1 - 0.008), q(0.062, 0.010, x0 - 0.004));
    }
  }
  // göbek: koyu kapak (logo yok) + 6 bijon
  y.ayar(JANT_R, M.JANT_KOYU);
  y.geo(new THREE.CylinderGeometry(0.066, 0.072, 0.034, [8, 10, 24][L], 1, L < 2).rotateZ(Math.PI / 2).translate(0.056, 0, 0));
  if (L === 2) {
    y.ayar('#0f1012', M.PARLAK_SIYAH);
    y.geo(new THREE.CylinderGeometry(0.036, 0.038, 0.020, 20).rotateZ(Math.PI / 2).translate(0.080, 0, 0));
    y.ayar(JANT_YUZ, M.KROM);
    for (let i = 0; i < 6; i++) { const a = ((i + 0.5) / 6) * Math.PI * 2; y.geo(new THREE.CylinderGeometry(0.0085, 0.0085, 0.016, 6).rotateZ(Math.PI / 2).translate(0.076, Math.cos(a) * 0.053, Math.sin(a) * 0.053)); }
  }
  return y;
}

// ---------------------------------------------------------------------------------------------
// Ana kurucu
// ---------------------------------------------------------------------------------------------
export function pikapOlustur(sec = {}, bilgi = null) {
  const mobil = !!sec.mobil;
  const sade = sec.ic === false;
  const L = sade ? (mobil ? 0 : 1) : (mobil ? 1 : 2); // ayrıntı düzeyi
  const az = L < 2;
  const renk = sec.renk ?? bilgi?.varsayilanRenk ?? '#a5441b';
  const plakaYazi = sec.plaka ?? bilgi?.varsayilanPlaka ?? '04 PK 004';
  const plakaMalz = typeof sec.plakaMalzemesi === 'function' ? sec.plakaMalzemesi : plakaYedekMalzeme;

  const grup = new THREE.Group();
  grup.rotation.order = 'YXZ';
  grup.name = 'pikap';

  const lamba = lambaMalzemesiKur();
  const uSabit = { value: new THREE.Vector2(1.5, 1.0) }; // gündüz ışığı, ekran (her zaman yanık)
  const boyaM = sade && mobil
    ? new THREE.MeshStandardMaterial({ color: C(renk), metalness: 0.3, roughness: 0.36 })
    : new THREE.MeshPhysicalMaterial({ color: C(renk), metalness: 0.34, roughness: 0.34, clearcoat: 0.9, clearcoatRoughness: 0.05 });
  boyaM.onBeforeCompile = yerYansimasi;
  boyaM.customProgramCacheKey = () => 'agrida-hatch-boya-v1';
  const ayrM = ayrintiMalzemesi(lamba.uL, uSabit);
  const camM = sade ? null : new THREE.MeshPhysicalMaterial({
    vertexColors: true, transparent: true, roughness: 0.02, metalness: 0.0, depthWrite: false, side: THREE.DoubleSide,
  });
  if (camM) {
    camM.userData.outlineParameters = { visible: false };
    camM.onBeforeCompile = yerYansimasi;
    camM.customProgramCacheKey = () => 'agrida-hatch-cam-v1';
  }

  const boya = new Yigin(), ayr = new Yigin(), cam = [], ic = new Yigin();
  ayr.ince = ic.ince = !az;
  if (!sade) icYiginHazirla(ic);
  boya.ayar('#ffffff', [0, 0]);
  // sade sürümde camlar koyu, parlak ve opak (ayrıntı çiziminde; içerisi görünmez)
  const camEkle = (p, n, rgba) => cam.push({ p, n, c: rgba });

  // ============================ 1) GÖVDE LOFT ============================
  const Nt = [3, 4, 11][L], Ns = [3, 4, 11][L], Nl = [3, 4, 14][L];
  const yari = Nt + Ns + Nl, sutun = 2 * yari + 1;
  const satirlar = [];
  const capSay = [3, 6, 12][L];
  // süperelips kapak: q = 0 gövde ucu → q = 1 burun ucu; u0 > 0: eğri tepesinden değil, gövdenin daralma açısına uyan yerinden başlar
  const kapak = (q, us, u0, z0, boy) => {
    const f0 = Math.asin(Math.pow(u0, us / 2)), f = f0 + (Math.PI * 0.5 - f0) * q, k0 = Math.pow(1 - Math.pow(u0, us), 1 / us);
    return { k: kuvvet(Math.cos(f), 2 / us) / k0, z: z0 + boy * (kuvvet(Math.sin(f), 2 / us) - u0) / (1 - u0) };
  };
  for (let i = 0; i < capSay; i++) {
    satirlar.push({ kap: 'on', ...kapak(1 - i / capSay, M_ON, 0.44, Z_ON_KAP, RC_ON) });
  }
  {
    // duraklar (cam tabanı, kabin sonu, kasa başı, kapak içi) tam satıra düşer
    const zs = [], duraklar = [Z_ON_KAP, Z_CAM_ON, Z_CAM_ARKA, Z_KASA, Z_KAPAK, Z_ARKA_KAP], carpan = [3.4, 2.4, 1][L];
    const adim = (zz) => (Math.min(Math.abs(zz - ON_AKS), Math.abs(zz - ARKA_AKS)) < 0.55 ? 0.05 : 0.085) * carpan;
    for (let q = 0; q < duraklar.length - 1; q++) { let z = duraklar[q]; const son = duraklar[q + 1]; zs.push(z); for (z -= adim(z); z > son + adim(z) * 0.5; z -= adim(z)) zs.push(z); }
    zs.push(Z_ARKA_KAP);
    for (const zz of zs) satirlar.push({ kap: null, k: 1, z: zz });
  }
  for (let i = 1; i <= capSay; i++) {
    satirlar.push({ kap: 'arka', ...kapak(i / capSay, M_ARKA, 0.40, Z_ARKA_KAP, -RC_ARKA) });
  }
  const satir = satirlar.length;
  const kOn = kesit(Z_ON_KAP), kArka = kesit(Z_ARKA_KAP);
  const pos = new Float32Array(satir * sutun * 3);
  const itildi = new Int8Array(satir * sutun); // kemer: 0 yok, +1 öne, -1 arkaya, 2 radyal
  const kesitNoktasi = (k, j) => {
    const sol = j <= yari, jj = sol ? j : sutun - 1 - j;
    let p;
    k.us ??= ustSutun(k, Nt); k.ys ??= yanSutun(k, Ns);
    if (jj <= Nt) p = ustN(k, k.us[jj]);
    else if (jj <= Nt + Ns) p = yanN(k, k.ys[jj - Nt]);
    else p = altN(k, 1 - (jj - Nt - Ns) / Nl);
    return [sol ? p[0] : -p[0], p[1]];
  };
  const kemerUygun = (j) => {
    const jj = j <= yari ? j : sutun - 1 - j;
    if (jj < Nt || jj > yari) return false;
    if (jj <= Nt + Ns) return jj > Nt;
    return 1 - (jj - Nt - Ns) / Nl >= 0.19;
  };
  for (let i = 0; i < satir; i++) {
    const s = satirlar[i];
    const k = s.kap === 'on' ? kOn : s.kap === 'arka' ? kArka : kesit(s.z);
    const ym = s.kap === 'on' ? YM_ON : YM_ARKA;
    for (let j = 0; j < sutun; j++) {
      let [x, y] = kesitNoktasi(k, j);
      let z = s.z;
      if (s.kap) { x *= s.k; y = ym + (y - ym) * s.k; }
      else if (kemerUygun(j)) {
        for (const km of KEMER) {
          const dz = z - km.zw, dy = y - R_TEKER;
          if (dz * dz + dy * dy < km.r * km.r) {
            if (dy >= 0) { const Lr = Math.hypot(dz, dy) || 1e-6; z = km.zw + dz / Lr * km.r; y = R_TEKER + dy / Lr * km.r; itildi[i * sutun + j] = 2; }
            else { const sg = dz >= 0 ? 1 : -1; z = km.zw + sg * Math.sqrt(km.r * km.r - dy * dy); itildi[i * sutun + j] = sg; }
          }
        }
      }
      const o = (i * sutun + j) * 3;
      pos[o] = x; pos[o + 1] = y; pos[o + 2] = z;
    }
  }
  // Ön yüz: ızgaranın üstü hafif geriye yatar, tampon altı içeri kaçar (yaklaşma açısı). Arka: kapak neredeyse dik
  {
    const zUc = Z_ON_KAP + RC_ON, zKuy = Z_ARKA_KAP - RC_ARKA;
    for (let q = 0; q < satir * sutun; q++) {
      const y = pos[q * 3 + 1], z = pos[q * 3 + 2];
      if (z > 2.05) pos[q * 3 + 2] = z - yumusak(2.05, zUc, z) * (0.20 * Math.max(0, y - 0.80) + 0.55 * Math.max(0, 0.56 - y));
      else if (z < -2.62) pos[q * 3 + 2] = z + yumusak(-2.62, zKuy, z) * (0.05 * Math.max(0, y - 0.80) + 0.10 * Math.max(0, 0.70 - y));
    }
  }
  const hucreler = [];
  const govdeTris = [];
  for (let i = 0; i < satir - 1; i++) {
    const zm = (satirlar[i].z + satirlar[i + 1].z) * 0.5;
    const govdede = !satirlar[i].kap && !satirlar[i + 1].kap;
    if (govdede && zm < Z_CAM_ARKA && zm > Z_KASA) continue; // kabin ile kasa arasındaki aralık
    const ustuAcik = govdede && ((zm < Z_CAM_ON && zm > Z_CAM_ARKA) || (zm < Z_KASA && zm > Z_KAPAK)); // cam evi ve açık kasa
    for (let j = 0; j < sutun - 1; j++) {
      const ustBant = j < Nt || j >= sutun - 1 - Nt;
      if (ustuAcik && ustBant) continue;
      const vv = [i * sutun + j, i * sutun + j + 1, (i + 1) * sutun + j, (i + 1) * sutun + j + 1];
      const f = vv.map((q) => itildi[q]);
      if (f.includes(1) && f.includes(-1)) continue;
      if (f.every((q) => q !== 0)) continue; // dört köşesi de kemere itilen hücre: jant havuzunun içinde kalır (gövde altı dingilden yüksek)
      if (f.some((q) => q !== 0) && vv.some((q) => itildi[q] === 0 && KEMER.some((km) => Math.hypot(pos[q * 3 + 2] - km.zw, pos[q * 3 + 1] - R_TEKER) < km.r - 0.002))) continue; // karın ile kemer arasında gerilen perde
      hucreler.push([i, j]);
    }
  }
  let ters = false;
  {
    const nTest = izgaraNormal(pos, satir, sutun, hucreler, false);
    const i = Math.floor(satir / 2), j = Nt + Ns;
    if (nTest[(i * sutun + j) * 3] < 0) ters = true;
  }
  const nor = izgaraNormal(pos, satir, sutun, hucreler, ters);
  for (let i = 0; i < satir; i++) {
    const a = i * sutun * 3, b = (i * sutun + sutun - 1) * 3;
    const ny = (nor[a + 1] + nor[b + 1]) * 0.5, nz = (nor[a + 2] + nor[b + 2]) * 0.5, Ln = Math.hypot(ny, nz) || 1;
    nor[a] = nor[b] = 0; nor[a + 1] = nor[b + 1] = ny / Ln; nor[a + 2] = nor[b + 2] = nz / Ln;
  }
  for (const [i, nz] of [[0, 1], [satir - 1, -1]]) for (let j = 0; j < sutun; j++) { const o = (i * sutun + j) * 3; nor[o] = 0; nor[o + 1] = 0; nor[o + 2] = nz; }
  // gövde altı ve tampon altları koyu plastik (boya değil)
  for (const [i, j] of hucreler) {
    const vv = [i * sutun + j, i * sutun + j + 1, (i + 1) * sutun + j, (i + 1) * sutun + j + 1];
    let ym = 0; for (const q of vv) ym += pos[q * 3 + 1]; ym /= 4;
    const s = satirlar[i], zz = s.z;
    const esik = Math.max(PR.ybot(Math.max(Z_ARKA_KAP, Math.min(Z_ON_KAP, zz))) + 0.030, s.kap === 'on' ? 0.500 : 0, s.kap === 'arka' ? 0.600 : 0);
    if (ym < esik) { ayr.ayar('#111214', M.DOKULU); hucreYaz(ayr, pos, nor, sutun, i, j, ters); }
    else hucreYaz(boya, pos, nor, sutun, i, j, ters);
    const v00 = i * sutun + j, v01 = v00 + 1, v10 = v00 + sutun, v11 = v10 + 1;
    govdeTris.push(v00, v10, v11, v00, v11, v01);
  }
  const onYuz = yuzHaritasi(pos, nor, govdeTris, true, Z_ON_KAP - 0.35, Z_ON_KAP);
  const arkaYuz = yuzHaritasi(pos, nor, govdeTris, false, Z_ARKA_KAP + 0.02, Z_ARKA_KAP);
  // Gövde içindeki bir noktadan dışa ışın (Möller–Trumbore, uç üçgenleri): far ve stoplar ön/arka yüzden köşeyi dolaşıp yana
  // kesintisiz sarılır (z izdüşümü köşede kayar ve uzar)
  const isinKur = (filtre) => {
    const T = [];
    for (let t = 0; t < govdeTris.length; t += 3) { const a = govdeTris[t], b = govdeTris[t + 1], c = govdeTris[t + 2]; if (filtre(pos[a * 3 + 2], pos[b * 3 + 2], pos[c * 3 + 2])) T.push(a, b, c); }
    return (o, dr) => {
      let enT = Infinity, en = null;
      for (let i = 0; i < T.length; i += 3) {
        const a = T[i] * 3, b = T[i + 1] * 3, c = T[i + 2] * 3;
        const e1x = pos[b] - pos[a], e1y = pos[b + 1] - pos[a + 1], e1z = pos[b + 2] - pos[a + 2];
        const e2x = pos[c] - pos[a], e2y = pos[c + 1] - pos[a + 1], e2z = pos[c + 2] - pos[a + 2];
        const px = dr[1] * e2z - dr[2] * e2y, py = dr[2] * e2x - dr[0] * e2z, pz = dr[0] * e2y - dr[1] * e2x;
        const det = e1x * px + e1y * py + e1z * pz;
        if (Math.abs(det) < 1e-12) continue;
        const inv = 1 / det, sx = o[0] - pos[a], sy = o[1] - pos[a + 1], sz = o[2] - pos[a + 2];
        const u = (sx * px + sy * py + sz * pz) * inv; if (u < -1e-6 || u > 1 + 1e-6) continue;
        const qx = sy * e1z - sz * e1y, qy = sz * e1x - sx * e1z, qz = sx * e1y - sy * e1x;
        const v = (dr[0] * qx + dr[1] * qy + dr[2] * qz) * inv; if (v < -1e-6 || u + v > 1 + 1e-6) continue;
        const t = (e2x * qx + e2y * qy + e2z * qz) * inv;
        if (t > 1e-5 && t < enT) { enT = t; en = [a, b, c, u, v]; }
      }
      if (!en) return null;
      const [a, b, c, u, v] = en, w0 = 1 - u - v;
      let n = [0, 1, 2].map((k) => w0 * nor[a + k] + u * nor[b + k] + v * nor[c + k]);
      const Ln = Math.hypot(...n) || 1; n = n.map((q) => q / Ln);
      return { p: [o[0] + dr[0] * enT, o[1] + dr[1] * enT, o[2] + dr[2] * enT], n };
    };
  };
  const onIsin = isinKur((a, b, c) => Math.max(a, b, c) > 1.60);
  const arkaIsin = isinKur((a, b, c) => Math.min(a, b, c) < -2.05);
  // (φ, y) → yüzey noktası: merkez (cx, y, cz), yatay yön (sin φ, 0, ±cos φ); s: yan (+1 sol, -1 sağ)
  const PAY = [0.009, 0.005, 0][L], PAY_UST = [0.006, 0.006, 0][L]; // kaba örgüde yamalar gövde köşelerinin altında kalmasın
  const isinNokta = (isin, cx, cz, yon, fi, y, s, ofs = 0) => {
    if (ofs > 0) ofs += PAY + (ofs > 0.005 ? PAY_UST : 0);
    const r = isin([s * cx, y, cz], [s * Math.sin(fi), 0, yon * Math.cos(fi)]);
    if (!r) return null;
    return { p: [r.p[0] + r.n[0] * ofs, r.p[1] + r.n[1] * ofs, r.p[2] + r.n[2] * ofs], n: r.n };
  };
  // (φ, v) ızgarası: φ0..φ1 boyunca, her φ'de y alt(φ)..üst(φ); yüz dışa bakar
  const isinYama = (y, isin, cx, cz, yon, s, f0, f1, alt, ust, v0, v1, nu, nv, ofs, renkY, m, kanal = K.YOK, camR = null) => {
    const P = [];
    for (let iv = 0; iv <= nv; iv++) {
      const row = [];
      for (let iu = 0; iu <= nu; iu++) { const fi = f0 + (f1 - f0) * iu / nu, vv = v0 + (v1 - v0) * iv / nv; row.push(isinNokta(isin, cx, cz, yon, fi, alt(fi) + (ust(fi) - alt(fi)) * vv, s, ofs)); }
      P.push(row);
    }
    // sarım: (φ artan, v artan) çapraz çarpımı normalle aynı yönde mi?
    const sira = (a, b, c) => { const ux = b.p[0] - a.p[0], uy = b.p[1] - a.p[1], uz = b.p[2] - a.p[2], vx = c.p[0] - a.p[0], vy = c.p[1] - a.p[1], vz = c.p[2] - a.p[2]; return (uy * vz - uz * vy) * a.n[0] + (uz * vx - ux * vz) * a.n[1] + (ux * vy - uy * vx) * a.n[2] > 0; };
    if (!camR) y.ayar(renkY, m, kanal);
    for (let iv = 0; iv < nv; iv++) for (let iu = 0; iu < nu; iu++) {
      const a = P[iv][iu], b = P[iv][iu + 1], c = P[iv + 1][iu + 1], d = P[iv + 1][iu];
      if (!a || !b || !c || !d) continue;
      const q = sira(a, b, c) ? [a, b, c, a, c, d] : [a, c, b, a, d, c];
      if (camR) { for (const k of q) camEkle(k.p, k.n, camR); continue; }
      y.ucgen(q[0].p, q[1].p, q[2].p, q[0].n, q[1].n, q[2].n); y.ucgen(q[3].p, q[4].p, q[5].p, q[3].n, q[4].n, q[5].n);
    }
  };
  // (φ, y) yolu boyunca yüzeyde şerit
  const isinSerit = (y, isin, cx, cz, yon, s, yol, gen, ofs, kal = 0) => {
    const P = [], N = [];
    for (const [fi, yy] of yol) { const r = isinNokta(isin, cx, cz, yon, fi, yy, s); if (r) { P.push(r.p); N.push(r.n); } }
    y.serit(P, N, gen, ofs + PAY + PAY_UST, kal);
  };

  // Yan yüzey örnekleyici (x > 0; normal sonlu farklarla)
  const yanYuzey = (z, y, sag = false) => {
    const e = 0.01;
    const x0 = yanNokta(z, y), xz = yanNokta(z + e, y), xy = yanNokta(z, y + e);
    const t1 = [xz - x0, 0, e], t2 = [xy - x0, e, 0];
    let n = [t1[1] * t2[2] - t1[2] * t2[1], t1[2] * t2[0] - t1[0] * t2[2], t1[0] * t2[1] - t1[1] * t2[0]];
    if (n[0] < 0) n = n.map((q) => -q);
    const Ln = Math.hypot(...n); n = n.map((q) => q / Ln);
    return sag ? { p: [-x0, y, z], n: [-n[0], n[1], n[2]] } : { p: [x0, y, z], n };
  };
  const ustYuzey = (z, x) => {
    const e = 0.01, y0 = ustNokta(z, Math.abs(x)), yz = ustNokta(z + e, Math.abs(x)), yx = ustNokta(z, Math.abs(x) + e);
    const sx = Math.sign(x) || 1;
    let n = [-(yx - y0) / e * sx, 1, -(yz - y0) / e];
    const Ln = Math.hypot(...n); n = n.map((q) => q / Ln);
    return { p: [x, y0, z], n };
  };
  const seritYan = (y, noktaFn, adet, gen, ofset, kal = 0) => {
    for (const sag of [false, true]) {
      const P = [], N = [];
      for (let i = 0; i <= adet; i++) { const r = noktaFn(i / adet, sag); P.push(r.p); N.push(r.n); }
      y.serit(P, N, gen, ofset, kal);
    }
  };
  const yolYan = (y, yol, adetCarpan, gen, ofset, kal = 0, yanlar = [false, true]) => { // yol: [[z, y], ...]
    for (const sag of yanlar) {
      const P = [], N = [];
      for (let q = 0; q < yol.length - 1; q++) {
        const [za, ya] = yol[q], [zb, yb] = yol[q + 1];
        const n = Math.max(1, Math.round(Math.hypot(zb - za, yb - ya) / 0.04 * adetCarpan));
        for (let u = (q === 0 ? 0 : 1); u <= n; u++) { const r = yanYuzey(za + (zb - za) * u / n, ya + (yb - ya) * u / n, sag); P.push(r.p); N.push(r.n); }
      }
      y.serit(P, N, gen, ofset, kal);
    }
  };

  // Jant kemeri astarı (koyu, tekerleğe bakan yarım boru; dış kenar gövde yüzeyinin hemen içinde)
  for (const km of KEMER) {
    const n = [8, 14, 32][L];
    for (const s of [1, -1]) {
      const P = [];
      for (let i = 0; i <= n; i++) {
        const a = -1.92 + (i / n) * 3.84;
        const z = km.zw + Math.sin(a) * (km.r + 0.0005), y = R_TEKER + Math.cos(a) * (km.r + 0.0005);
        if (y < PR.ybot(z) - 0.01) { P.push(null); continue; }
        const xd = Math.max(km.xi + 0.02, yanNokta(z, Math.max(y, PR.ybot(z) + 0.005)) - 0.001);
        P.push({ z, y, xd, nz: -Math.sin(a), ny: -Math.cos(a) });
      }
      ayr.ayar('#0e0f10', M.DOKULU);
      for (let i = 0; i < n; i++) {
        const a = P[i], b = P[i + 1];
        if (!a || !b) continue;
        const n0 = [0, a.ny, a.nz], n1 = [0, b.ny, b.nz];
        const A0 = [s * km.xi, a.y, a.z], A1 = [s * a.xd, a.y, a.z], B0 = [s * km.xi, b.y, b.z], B1 = [s * b.xd, b.y, b.z];
        if (s > 0) { ayr.ucgen(A0, A1, B1, n0, n0, n1); ayr.ucgen(A0, B1, B0, n0, n1, n1); }
        else { ayr.ucgen(A0, B1, A1, n0, n1, n0); ayr.ucgen(A0, B0, B1, n0, n1, n1); }
      }
    }
  }
  // Bölmeler (gövde kesitine uyar; iki yüzlü): torpido önü, kabinin arka sacı, kasanın ön sacı. Kabin ile kasa arasındaki
  // aralıktan içerisi görünmez
  {
    const bolme = (z, y0, renk, malz, bombe) => {
      const k = kesit(z), ys = k.yb - 0.01, n = [3, 5, 10][L], alt = Math.max(y0, PR.ybot(z) + 0.012), Y = [], X = [];
      for (let i = 0; i <= n; i++) { const y = alt + (ys - alt) * (i / n) ** 1.8; Y.push(y); X.push(Math.min(k.xb + 0.05, yanNokta(z, y) - 0.012)); } // alt köşede sık
      ayr.ayar(renk, malz);
      const iki = (a, b, c, d) => { ayr.dortgen(a, b, c, d, [0, 0, 1]); ayr.dortgen(a, d, c, b, [0, 0, -1]); };
      for (let i = 0; i < n; i++) iki([-X[i], Y[i], z], [X[i], Y[i], z], [X[i + 1], Y[i + 1], z], [-X[i + 1], Y[i + 1], z]);
      if (!bombe) return;
      const m = [6, 10, 24][L], xk = k.xb - 0.004, ust = (x) => ustNokta(z, Math.abs(x)) - (az ? 0.003 : 0.0015);
      for (let i = 0; i < m; i++) { const a = -xk + 2 * xk * i / m, c = -xk + 2 * xk * (i + 1) / m; iki([a, ys - 0.002, z], [c, ys - 0.002, z], [c, ust(c), z], [a, ust(a), z]); }
    };
    bolme(Z_CAM_ON + 0.02, 0.40, '#08090a', M.SIYAH, false);
    bolme(Z_CAM_ARKA + 0.001, 0.40, '#141518', M.DOKULU, true);
    bolme(Z_KASA - 0.001, 0.40, '#141518', M.DOKULU, true);
  }
  // Jant havuzu iç duvarı
  for (const km of KEMER) {
    const n = [6, 12, 26][L];
    for (const s of [1, -1]) {
      const O = [s * km.xi, 0.2, km.zw];
      ayr.ayar('#0a0b0c', M.DOKULU);
      for (let i = 0; i < n; i++) {
        const a0 = -1.92 + (i / n) * 3.84, a1 = -1.92 + ((i + 1) / n) * 3.84;
        const P0 = [s * km.xi, R_TEKER + Math.cos(a0) * km.r, km.zw + Math.sin(a0) * km.r];
        const P1 = [s * km.xi, R_TEKER + Math.cos(a1) * km.r, km.zw + Math.sin(a1) * km.r];
        if (s > 0) ayr.ucgen(O, P0, P1, [1, 0, 0]); else ayr.ucgen(O, P1, P0, [-1, 0, 0]);
      }
    }
  }

  // ============================ 2) KABİN (CAM EVİ) ============================
  {
    const zs = [];
    const adim = [0.2, 0.14, 0.045][L];
    for (let z = Z_CAM_ON; z > Z_CAM_ARKA + 1e-6; z -= adim) zs.push(z);
    zs.push(Z_CAM_ARKA);
    const isaretler = [Z_CAM_UST, Z_ARKA_CAM_UST];
    for (const b of BOLMELER) isaretler.push(b.z + b.w / 2, b.z - b.w / 2);
    for (const tam of isaretler) {
      let en = 1; for (let i = 1; i < zs.length - 1; i++) if (Math.abs(zs[i] - tam) < Math.abs(zs[en] - tam)) en = i;
      if (Math.abs(zs[en] - tam) < adim * 0.3) zs[en] = tam; else zs.push(tam);
    }
    for (const e of [[-0.97], [-0.955, -0.990], [-0.880, -0.918, -0.936, -0.955, -0.973, -0.990, -1.006]][L]) if (zs.every((q) => Math.abs(q - e) > 0.006)) zs.push(e); // dik arka yüz sık örülür
    zs.sort((a, b) => b - a);
    // bantlar: 0 bel fitili (siyah), 1 yan cam, 2 siyah cam çerçevesi, 3 boya (direk/ray), 4 üst (ön cam / tavan / arka cam)
    const BS = [[1, 1, 1, 1, 3], [1, 2, 1, 2, 4], [1, 6, 1, 3, 9]][L];
    const yh = BS.reduce((a, b) => a + b, 0), ks = 2 * yh + 1;
    const R = zs.length;
    const kp = new Float32Array(R * ks * 3);
    const bantSinir = [];
    for (let i = 0; i < R; i++) {
      const z = zs[i], k = kesit(z), ycl = PR.ycl(z), ag = PR.ag(z), beta = kabinBeta(z);
      const f = (t) => kabinN(k, ycl, ag, beta, t);
      const tY = (yh0) => { let lo = 0, hi = 1; if (f(1)[1] <= yh0) return 1; for (let q = 0; q < 24; q++) { const m = (lo + hi) / 2; if (f(m)[1] < yh0) lo = m; else hi = m; } return (lo + hi) / 2; };
      const tX = (xh) => { let lo = 0, hi = 1; if (f(0)[0] <= xh) return 0; for (let q = 0; q < 24; q++) { const m = (lo + hi) / 2; if (f(m)[0] > xh) lo = m; else hi = m; } return (lo + hi) / 2; };
      const xt3 = PR.xt3(z);
      const yA = f(tX(xt3 + 0.068 - 0.024 * yumusak(-0.05, 0.55, z)))[1]; // ön direk incelir: kabinden görüş açılır
      const yTav = ycl - 0.078;
      const yC = k.yb + (z - Z_C) * EGIM_C;
      const yW = yumusakMin(yumusakMin(yA, yTav, 0.018), yC, 0.022);
      const y1 = k.yb + 0.017;
      const t1 = tY(y1), t2 = tY(Math.max(yW, y1)), t2c = tY(Math.max(yW + 0.013, y1));
      const t3 = Math.max(t2c, tX(xt3));
      const sinir = [0, t1, t2, t2c, t3, 1];
      bantSinir.push(sinir);
      const tler = [];
      for (let b = 0; b < 5; b++) for (let q = 0; q < BS[b]; q++) tler.push(sinir[b] + (sinir[b + 1] - sinir[b]) * (q / BS[b]));
      tler.push(1);
      for (let j = 0; j < ks; j++) {
        const sol = j <= yh, jj = sol ? j : ks - 1 - j;
        const p = f(tler[jj]);
        const o = (i * ks + j) * 3;
        kp[o] = sol ? p[0] : -p[0]; kp[o + 1] = p[1]; kp[o + 2] = z;
      }
    }
    const bantOf = (j) => { const jj = j < yh ? j : ks - 2 - j; let s = 0; for (let b = 0; b < 5; b++) { if (jj < s + BS[b]) return b; s += BS[b]; } return 4; };
    const ustIlk = BS[0] + BS[1] + BS[2] + BS[3]; // üst bandın ilk sütunu (sol)
    const kh = [];
    for (let i = 0; i < R - 1; i++) for (let j = 0; j < ks - 1; j++) kh.push([i, j]);
    let kters = false;
    {
      const nT = izgaraNormal(kp, R, ks, kh, false);
      const i = Math.floor(R / 2), j = 3;
      if (nT[(i * ks + j) * 3] < 0) kters = true;
    }
    const kn = izgaraNormal(kp, R, ks, kh, kters);
    for (let i = 0; i < R; i++) {
      const a = (i * ks + yh) * 3; kn[a] = 0; const Ln = Math.hypot(kn[a + 1], kn[a + 2]) || 1; kn[a + 1] /= Ln; kn[a + 2] /= Ln;
    }
    const CAM_ON = [0.06, 0.075, 0.085, 0.24], CAM_YAN = [0.045, 0.055, 0.06, 0.38], CAM_KOYU = [0.025, 0.03, 0.035, 0.62];
    const CAM_ARKA = [0.03, 0.035, 0.04, 0.58], FRIT = [0.012, 0.012, 0.014, 0.94];
    const camHucre = (i, j, rgba) => {
      const v = [i * ks + j, i * ks + j + 1, (i + 1) * ks + j, (i + 1) * ks + j + 1];
      const P = v.map((q) => [kp[q * 3], kp[q * 3 + 1], kp[q * 3 + 2]]), N = v.map((q) => [kn[q * 3], kn[q * 3 + 1], kn[q * 3 + 2]]);
      const tri = kters ? [[0, 3, 2], [0, 1, 3]] : [[0, 2, 3], [0, 3, 1]];
      if (sade) { // opak koyu cam (ayrıntı çizimi)
        ayr.ayar(rgba[3] > 0.5 ? '#0c0f12' : '#1a232b', M.LENS);
        for (const t of tri) ayr.ucgen(P[t[0]], P[t[1]], P[t[2]], N[t[0]], N[t[1]], N[t[2]]);
        return;
      }
      for (const t of tri) for (const q of t) camEkle(P[q], N[q], rgba);
    };
    const turH = [];
    for (const [i, j] of kh) {
      const b = bantOf(j), zm = (zs[i] + zs[i + 1]) * 0.5;
      const sinA = bantSinir[i], sinB = bantSinir[i + 1];
      const bosMu = (bb) => (sinA[bb + 1] - sinA[bb]) < 1e-5 && (sinB[bb + 1] - sinB[bb]) < 1e-5;
      if (bosMu(b)) continue;
      const jj = j < yh ? j : ks - 2 - j;
      let tur = 'boya';
      const camli = (sinA[2] - sinA[1]) > 0.004 || (sinB[2] - sinB[1]) > 0.004; // yan camın bulunduğu kuşak: krom yalnız orada
      if (b === 0) tur = camli ? 'bel' : 'boya';
      else if (b === 2) tur = camli ? 'cerceve' : 'boya';
      else if (b === 1) {
        if (BOLMELER.some((q) => zm < q.z + q.w / 2 && zm > q.z - q.w / 2)) tur = 'koyu';
        else tur = zm > BOLMELER[0].z ? 'cam_yan' : 'cam_yan_arka';
      } else if (b === 4) {
        if (zm > Z_CAM_UST) tur = 'cam_on';
        else if (zm > Z_ARKA_CAM_UST || (L === 2 && zm < -1.004)) tur = 'boya';
        else tur = 'cam_arka';
      }
      if (tur === 'cam_on' || tur === 'cam_arka') {
        // siyah seramik kenar (frit): camın kenar sütunu ve uç sıraları
        const on = tur === 'cam_on';
        const kenar = (!on && jj === ustIlk) || (on ? (zs[i] > Z_CAM_ON - 0.05 || zs[i + 1] < Z_CAM_UST + 0.035) : (zs[i] > Z_ARKA_CAM_UST - 0.01 || zs[i + 1] < Z_CAM_ARKA + 0.020));
        camHucre(i, j, L === 2 && kenar ? FRIT : on ? CAM_ON : CAM_ARKA);
      } else if (tur === 'cam_yan') camHucre(i, j, CAM_YAN);
      else if (tur === 'cam_yan_arka') camHucre(i, j, CAM_KOYU);
      else if (tur === 'boya') hucreYaz(boya, kp, kn, ks, i, j, kters);
      else if (tur === 'bel') { ayr.ayar('#101114', M.SIYAH); hucreYaz(ayr, kp, kn, ks, i, j, kters, 0.0015); }
      else if (tur === 'cerceve') { ayr.ayar('#0d0e10', M.SIYAH); hucreYaz(ayr, kp, kn, ks, i, j, kters, 0.0012); }
      else { ayr.ayar('#0b0c0e', M.PARLAK_SIYAH); hucreYaz(ayr, kp, kn, ks, i, j, kters, 0.001); }
      turH[i * ks + j] = tur;
      // iç döşeme (direk, ray ve tavan içeriden; camlar hariç)
      if (!tur.startsWith('cam') && !sade) { if (b === 0) ic.ayar('#17181a', M.DOKULU); else ic.ayar(b === 4 ? TAVAN_R : DIREK_R, M.KUMAS); hucreYaz(ic, kp, kn, ks, i, j, kters, -0.012, true); }
    }
    if (!sade) camDudagi(ic, kp, kn, ks, R, (i, j) => turH[i * ks + j]?.startsWith('cam'));
    // ön cam tabanı kaporta ızgarası (koyu) + silecekler
    {
      const P = [], N = [];
      const n = [6, 10, 24][L];
      for (let q = 0; q <= n; q++) { const x = -0.77 + 1.54 * q / n; const r = ustYuzey(Z_CAM_ON + 0.035, x); P.push(r.p); N.push(r.n); }
      ayr.ayar('#0d0e10', M.DOKULU);
      ayr.serit(P, N, 0.07, 0.0025);
      if (L > 0) {
        ayr.ayar('#141517', M.SIYAH);
        for (const [x0, x1] of [[0.62, -0.05], [-0.09, -0.70]]) {
          const a = ustYuzey(Z_CAM_ON + 0.02, x0), b = ustYuzey(Z_CAM_ON + 0.035, x1);
          ayr.boru([a.p[0], a.p[1] + 0.012, a.p[2] - 0.01], [b.p[0], b.p[1] + 0.02, b.p[2] - 0.035], 0.006, 5);
        }
      }
    }
    // tavan: üçüncü stop (arka camın üstünde siper gibi), köpekbalığı anteni, iki uzunlamasına oluk
    {
      const f = (z, x) => { const k = kesit(z), yc_ = PR.ycl(z), ag = PR.ag(z), bt = kabinBeta(z), F = (t) => kabinN(k, yc_, ag, bt, t); const t = bul((q) => F(q)[0], Math.abs(x), false), p = F(t); return [Math.sign(x) * p[0], p[1], z]; };
      if (L > 0) {
        const zs3 = Z_ARKA_CAM_UST + 0.010, y3 = PR.ycl(zs3) - 0.006;
        ayr.ayar('#0c0d0f', M.PARLAK_SIYAH); ayr.yKutu(0, y3, zs3 - 0.022, 0.36, 0.030, 0.060, 0.010, az ? 1 : 2);
        ayr.ayar('#ff2228', M.LED, K.STOP); ayr.dortgen([0.150, y3 - 0.007, zs3 - 0.0535], [-0.150, y3 - 0.007, zs3 - 0.0535], [-0.150, y3 + 0.006, zs3 - 0.0535], [0.150, y3 + 0.006, zs3 - 0.0535], [0, 0, -1]);
        const zO = -0.50, bo = 0.155, na = az ? 5 : 12, ne = az ? 4 : 10, F = [];
        for (let i = 0; i <= na; i++) { const u = i / na, z = zO - bo * u, hy = 0.054 * Math.pow(Math.sin(Math.min(1, u * 1.18) * Math.PI * 0.5), 1.7) * (1 - yumusak(0.86, 1, u)), en = 0.030 * Math.pow(Math.sin(Math.min(1, u * 1.5) * Math.PI * 0.5), 0.7) * (1 - 0.5 * yumusak(0.7, 1, u)); F.push(Array.from({ length: ne + 1 }, (_, j) => { const v = -1 + 2 * j / ne; return [v * en, PR.ycl(z) - 0.004 + (hy + 0.004) * Math.pow(1 - Math.abs(v), 0.62), z]; })); }
        for (let i = 0; i < na; i++) for (let j = 0; j < ne; j++) boya.dortgen(F[i][j], F[i][j + 1], F[i + 1][j + 1], F[i + 1][j]);
      }
      if (L === 2) { // tavan olukları: koyu ince fitil
        ayr.ayar('#0e0f11', M.SIYAH);
        for (const s of [1, -1]) { const P = [], N = []; for (let q = 0; q <= 22; q++) { const z = 0.20 - 1.02 * q / 22, a = f(z, s * 0.555), b = f(z, s * 0.535), dx = a[0] - b[0], dy = a[1] - b[1], Ln = Math.hypot(dx, dy); P.push(a); N.push([-dy / Ln * s * Math.sign(dx * s), Math.abs(dx) / Ln, 0]); } ayr.serit(P, N, 0.012, 0.0012); }
      }
    }
  }

  // ============================ 3) YAN AYRINTILAR ============================
  // Kapı birleşim çizgileri, kollar, yakıt kapağı, eşik plastiği, dodikler, basamak borusu, paçalıklar
  {
    ayr.ayar('#07080a', M.SIYAH);
    const g = 0.0052, c = [0.5, 0.7, 1][L], ybAt = (z) => PR.yb(z) - 0.004, yAlt = 0.545;
    if (L > 0) {
      yolYan(ayr, [[0.985, ybAt(0.985)], [1.015, 0.86], [1.030, 0.70], [1.020, yAlt]], c, g, 0.0012);     // ön kapı ön kenarı
      yolYan(ayr, [[-0.05, ybAt(-0.05)], [-0.045, yAlt]], c, g, 0.0012);                                    // ön / arka kapı arası
      yolYan(ayr, [[-0.925, ybAt(-0.925)], [-0.940, 0.90], [-0.935, 0.72], [-0.900, yAlt]], c, g, 0.0012); // arka kapı arka kenarı
      yolYan(ayr, [[1.020, yAlt], [-0.900, yAlt]], c, g, 0.0012);                                           // kapı altları
      yolYan(ayr, [[2.055, 0.80], [2.000, 0.72]], c, g, 0.0012);                                            // ön tampon / çamurluk
    }
    // kapı kolları: omuz hattının üstünde, gövde renginde çekme kolu + koyu oyuk
    for (const [za, zb] of [[0.225, 0.040], [-0.640, -0.825]]) {
      const yk = HAT_Y((za + zb) / 2) + 0.044, nk = L === 2 ? 8 : 2;
      ayr.ayar('#08090a', M.SIYAH);
      seritYan(ayr, (u, sag) => yanYuzey(za + (zb - za) * u, yk, sag), nk, 0.046, 0.0012);
      ayr.ayar('#141519', M.SIYAH);
      seritYan(ayr, (u, sag) => yanYuzey(za + 0.004 + (zb - za - 0.008) * u, yk + 0.004, sag), nk, 0.028, 0.003, az ? 0 : 0.016);
    }
    if (L === 2) { // yakıt kapağı (sol, kasanın önü)
      const zc = -2.18, yc = 0.985, P = [], N = [];
      for (let q = 0; q <= 28; q++) { const a = (q / 28) * Math.PI * 2, e = (v) => Math.pow(Math.abs(v), 0.35) * Math.sign(v), r = yanYuzey(zc + e(Math.cos(a)) * 0.075, yc + e(Math.sin(a)) * 0.066, false); P.push(r.p); N.push(r.n); }
      ayr.serit(P, N, 0.0042, 0.0012);
    }
    // eşik plastiği
    ayr.ayar(DODIK, M.DOKULU);
    seritYan(ayr, (u, sag) => yanYuzey(1.06 - 2.03 * u, 0.500, sag), [3, 6, 20][L], 0.085, 0.003, az ? 0 : 0.010);
    // dodikler: jant kemerini çevreleyen kalın siyah plastik; yüzü dışa kabarık, dış kenarında ince basamak
    for (const km of KEMER) {
      const yol = (rr, a0, n) => { const Y = []; for (let q = 0; q <= n; q++) { const a = -a0 + 2 * a0 * q / n, z = km.zw + Math.sin(a) * rr, yy = R_TEKER + Math.cos(a) * rr; if (yy > PR.ybot(z) + 0.035) Y.push([z, yy]); } return Y; };
      ayr.ayar(DODIK, M.DOKULU);
      yolYan(ayr, yol(km.r + (az ? 0.012 : 0.030), 1.66, [8, 14, 30][L]), 0.5, az ? 0.100 : 0.070, 0.004, az ? 0.012 : 0.026);
      if (L === 2) { yolYan(ayr, yol(km.r + 0.069, 1.62, 30), 0.5, 0.012, 0.003, 0.012); ayr.ayar('#2b2d31', M.PLASTIK); for (let q = 0; q < 7; q++) { const a = -1.35 + 2.7 * q / 6, r = yanYuzey(km.zw + Math.sin(a) * (km.r + 0.032), R_TEKER + Math.cos(a) * (km.r + 0.032)); for (const s of [1, -1]) ayr.geo(new THREE.CylinderGeometry(0.0062, 0.0075, 0.004, 8), new THREE.Matrix4().compose(new THREE.Vector3(s * (r.p[0] + r.n[0] * 0.031), r.p[1] + r.n[1] * 0.031, r.p[2] + r.n[2] * 0.031), new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(s * r.n[0], r.n[1], r.n[2])), new THREE.Vector3(1, 1, 1))); } } // bağlantı vidaları
    }
    // dodiğin iç dudağı: kemerin kenarını tekerleğe bakan siyah bantla örter
    ayr.ayar('#101114', M.DOKULU);
    for (const km of KEMER) for (const s of [1, -1]) {
      const n = [8, 14, 32][L], H = [];
      for (let q = 0; q <= n; q++) { const a = -1.66 + 3.32 * q / n, z = km.zw + Math.sin(a) * (km.r - (az ? 0.024 : 0.007)), y = R_TEKER + Math.cos(a) * (km.r - (az ? 0.024 : 0.007)), y2 = R_TEKER + Math.cos(a) * (km.r + 0.02), z2 = km.zw + Math.sin(a) * (km.r + 0.02), x = yanNokta(z2, Math.max(y2, PR.ybot(z2) + 0.02)); H.push(y2 < PR.ybot(z2) + 0.03 ? null : { a: [s * (x - 0.13), y, z], b: [s * (x + 0.026), y, z], n: [0, -Math.cos(a), -Math.sin(a)] }); }
      for (let q = 0; q < n; q++) { const A = H[q], B = H[q + 1]; if (!A || !B) continue; if (s > 0) { ayr.ucgen(A.a, A.b, B.b, A.n, A.n, B.n); ayr.ucgen(A.a, B.b, B.a, A.n, B.n, B.n); } else { ayr.ucgen(A.a, B.b, A.b, A.n, B.n, A.n); ayr.ucgen(A.a, B.a, B.b, A.n, B.n, B.n); } }
    }
    // yan basamak: yassı siyah boru, üstünde iki kaymaz ped, üç ayak; önde ve arkada paçalık
    for (const s of [1, -1]) {
      const xB = 0.905, yB = 0.375, nb = [6, 8, 18][L], kes = [[1.055, 0.55, -0.03], [1.035, 0.9, -0.008], [0.99, 1, 0], [-0.90, 1, 0], [-0.945, 0.9, -0.008], [-0.965, 0.55, -0.03]];
      const H = kes.map(([z, k, dx]) => Array.from({ length: nb }, (_, i) => { const f = i / nb * Math.PI * 2; return { p: [s * (xB + dx) + Math.cos(f) * 0.056 * k, yB + Math.sin(f) * 0.030 * k, z], n: [Math.cos(f) * 0.6, Math.sin(f), 0] }; }));
      ayr.ayar('#15161a', M.SATEN);
      for (let r = 0; r < H.length - 1; r++) for (let i = 0; i < nb; i++) { const a = H[r][i], b = H[r][(i + 1) % nb], c_ = H[r + 1][(i + 1) % nb], d = H[r + 1][i]; ayr.ucgen(a.p, c_.p, b.p, a.n, c_.n, b.n); ayr.ucgen(a.p, d.p, c_.p, a.n, d.n, c_.n); }
      for (const [h, yon] of [[H[0], 1], [H[H.length - 1], -1]]) for (let i = 1; i < nb - 1; i++) { if (yon > 0) ayr.ucgen(h[0].p, h[i].p, h[i + 1].p, [0, 0, 1]); else ayr.ucgen(h[0].p, h[i + 1].p, h[i].p, [0, 0, -1]); }
      if (L > 0) {
        ayr.ayar('#26282c', M.LASTIK); for (const [z0, z1] of [[0.86, 0.24], [-0.22, -0.80]]) ayr.kutu(s * (xB - 0.040), s * (xB + 0.040), yB + 0.024, yB + 0.034, z1, z0);
        ayr.ayar('#0d0e10', M.SIYAH); for (const z of [0.80, 0.02, -0.76]) ayr.boru([s * (xB - 0.03), yB - 0.004, z], [s * 0.70, 0.440, z], 0.017, az ? 4 : 8);
      }
      ayr.ayar('#101114', M.LASTIK);
      for (const [z, yU] of [[ON_AKS - 0.470, 0.46], [ARKA_AKS - 0.485, 0.50]]) { const x0 = s * 0.665, x1 = s * 0.915; ayr.kutu(Math.min(x0, x1), Math.max(x0, x1), 0.215, yU, z - 0.007, z + 0.007); }
    }
  }
  // Kaput birleşim çizgileri (çamurluk tepesi boyunca), yıkama memeleri
  if (L > 0) {
    ayr.ayar('#08090a', M.SIYAH);
    for (const s of [1, -1]) {
      const n = [0, 8, 24][L], P = [], N = [];
      for (let q = 0; q <= n; q++) { const z = Z_CAM_ON + 0.05 + (2.32 - Z_CAM_ON - 0.05) * (q / n), r = ustYuzey(z, (kesit(z).xb - 0.030) * s); P.push(r.p); N.push(r.n); }
      ayr.serit(P, N, 0.005, 0.0012);
      if (L === 2) { const r = ustYuzey(Z_CAM_ON + 0.13, 0.30 * s); ayr.ayar('#101113', M.PARLAK_SIYAH); ayr.yKutu(r.p[0], r.p[1] + 0.003, r.p[2], 0.022, 0.010, 0.026, 0.004, 1); ayr.ayar('#08090a', M.SIYAH); }
    }
  }
  // Yan aynalar (arac-ic-kur.js): büyük siyah kabuk, sürücüye ayarlı cam, sinyal şeridi; kabinde gerçek görüntü verir
  const yanAynalar = [];
  for (const s of [1, -1]) {
    const zC = aynaZ(GOZ, kesit(0.7).xb + 0.120), zA = zC + 0.12, k = kesit(zA), bx = k.xb, by = k.yb;
    ayr.ayar('#0d0e10', M.PLASTIK); ayr.yKutu(s * (bx + 0.004), by + 0.018, zA + 0.01, 0.030, 0.040, 0.12, 0.010, 2);
    yanAynalar.push(yanAynaKur({ boya, ayr, s, c: [s * (bx + 0.120), by + 0.112, zC], kok: [s * (bx + 0.010), by + 0.026, zA + 0.01], goz: GOZ, w: 0.186, h: 0.150, az, kabuk: ['#0d0e10', M.PLASTIK], kose: 0.42, derin: 0.098 }));
  }

  // ============================ 4) ÖN YÜZ (ızgara, farlar, tampon, koruma plakası) ============================
  const yuzeyIzgara = (y, yuz, x0, x1, ya, yb_, nu, nv, ofset, sinirFn = null) => {
    ofset += PAY;
    const P = [];
    for (let iv = 0; iv <= nv; iv++) {
      const yy = ya + (yb_ - ya) * iv / nv;
      const row = [];
      const [xa, xb] = sinirFn ? sinirFn(yy) : [x0, x1];
      for (let iu = 0; iu <= nu; iu++) { const xx = xa + (xb - xa) * iu / nu; const r = yuz.nokta(xx, yy); row.push({ p: [r.p[0] + r.n[0] * ofset, r.p[1] + r.n[1] * ofset, r.p[2] + r.n[2] * ofset], n: r.n }); }
      P.push(row);
    }
    const onMu = yuz === onYuz;
    for (let iv = 0; iv < nv; iv++) for (let iu = 0; iu < nu; iu++) {
      const a = P[iv][iu], b = P[iv][iu + 1], c = P[iv + 1][iu + 1], d = P[iv + 1][iu];
      if (onMu) { y.ucgen(a.p, b.p, c.p, a.n, b.n, c.n); y.ucgen(a.p, c.p, d.p, a.n, c.n, d.n); }
      else { y.ucgen(a.p, c.p, b.p, a.n, c.n, b.n); y.ucgen(a.p, d.p, c.p, a.n, d.n, c.n); }
    }
    return P;
  };
  const yuzSerit = (y, yuz, noktalar, gen, ofset, kal = 0) => {
    const P = [], N = [];
    for (const [x, yy] of noktalar) { const r = yuz.nokta(x, yy); P.push(r.p); N.push(r.n); }
    y.serit(P, N, gen, ofset + PAY + PAY_UST, kal);
  };
  // yüz üstünde dörtgen yamayı (x0..x1 × y0..y1) şeffaf kapakla ört
  const yuzCam = (yuz, sinirFn, ya, yb_, nu, nv, ofset, rgba) => {
    if (sade) return;
    for (let iv = 0; iv < nv; iv++) for (let iu = 0; iu < nu; iu++) {
      const q = [[iu, iv], [iu + 1, iv], [iu + 1, iv + 1], [iu, iv + 1]].map(([a, b]) => {
        const yy = ya + (yb_ - ya) * b / nv, [xa, xb] = sinirFn(yy), xx = xa + (xb - xa) * a / nu, r = yuz.nokta(xx, yy);
        return { p: [r.p[0] + r.n[0] * ofset, r.p[1] + r.n[1] * ofset, r.p[2] + r.n[2] * ofset], n: r.n };
      });
      const sira = yuz === onYuz ? [0, 1, 2, 0, 2, 3] : [0, 2, 1, 0, 3, 2];
      for (const t of sira) camEkle(q[t].p, q[t].n, rgba);
    }
  };
  const aynala = (r, s) => ({ p: [s * r.p[0], r.p[1], r.p[2]], n: [s * r.n[0], r.n[1], r.n[2]] });
  // Işın merkezi (gövde içinde): φ = 0 ileri, φ = π/2 yana; ön yüzden köşeyi dolaşıp çamurluk yanına kesintisiz
  const OC = { cx: 0.26, cz: 1.62 };
  const onN = (fi, yy, s, ofs = 0) => isinNokta(onIsin, OC.cx, OC.cz, 1, fi, yy, s, ofs);
  const onYama = (s, f0, f1, alt, ust, v0, v1, nu, nv, ofs, renkY, m, kanal = K.YOK, camR = null) => isinYama(ayr, onIsin, OC.cx, OC.cz, 1, s, f0, f1, alt, ust, v0, v1, nu, nv, ofs, renkY, m, kanal, camR);
  const onSerit = (y, s, yol, gen, ofs, kal = 0) => isinSerit(y, onIsin, OC.cx, OC.cz, 1, s, yol, gen, ofs, kal);
  const yuzYol = (yuz, noktalar) => { const P = [], N = []; for (const [x, yy] of noktalar) { const r = yuz.nokta(x, yy); P.push(r.p); N.push(r.n); } return [P, N]; };
  const isinYol = (s, yol) => { const P = [], N = []; for (const [fi, yy] of yol) { const r = onN(fi, yy, s); if (r) { P.push(r.p); N.push(r.n); } } return [P, N]; };
  const fiX = (x, yy) => { let lo = 0, hi = 1.3; for (let q = 0; q < 24; q++) { const m = (lo + hi) / 2, h = onN(m, yy, 1); if (h && h.p[0] < x) lo = m; else hi = m; } return (lo + hi) / 2; };
  const karis = (a, b, t) => a + (b - a) * t;
  // eni baştan sona g0 → g1 değişen kabartma şerit
  const incelenSerit = (y, P, N, g0, g1, ofs, kal) => {
    const n = P.length; if (n < 2) return; const A = [], B = [], C_ = [], D = [];
    for (let i = 0; i < n; i++) {
      const p = P[i], nn = N[i], a = P[Math.max(0, i - 1)], b = P[Math.min(n - 1, i + 1)], tx = b[0] - a[0], ty = b[1] - a[1], tz = b[2] - a[2];
      let sx = ty * nn[2] - tz * nn[1], sy = tz * nn[0] - tx * nn[2], sz = tx * nn[1] - ty * nn[0]; const Ls = Math.hypot(sx, sy, sz) || 1; sx /= Ls; sy /= Ls; sz /= Ls;
      const h = karis(g0, g1, i / (n - 1)) / 2, w = (yan, o) => [p[0] + yan * sx * h + nn[0] * o, p[1] + yan * sy * h + nn[1] * o, p[2] + yan * sz * h + nn[2] * o];
      A.push(w(1, ofs + kal)); B.push(w(-1, ofs + kal)); C_.push(w(1, 0)); D.push(w(-1, 0));
    }
    for (let i = 0; i < n - 1; i++) {
      const q = [[A[i], B[i], B[i + 1], A[i + 1]]]; if (kal > 0) q.push([C_[i], A[i], A[i + 1], C_[i + 1]], [B[i], D[i], D[i + 1], B[i + 1]]);
      q.forEach(([a, b, c, d_], j) => { // sarım: üst yüz normale, yanlar şeritten dışa
        const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2], G = [uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx];
        const R = j === 0 ? N[i] : [0, 1, 2].map((e) => (j === 1 ? 1 : -1) * (A[i][e] - B[i][e])), ok = G[0] * R[0] + G[1] * R[1] + G[2] * R[2] > 0;
        if (j === 0) { if (ok) { y.ucgen(a, b, c, N[i], N[i], N[i + 1]); y.ucgen(a, c, d_, N[i], N[i + 1], N[i + 1]); } else { y.ucgen(a, c, b, N[i], N[i + 1], N[i]); y.ucgen(a, d_, c, N[i], N[i + 1], N[i + 1]); } }
        else if (ok) y.dortgen(a, b, c, d_); else y.dortgen(a, d_, c, b);
      });
    }
  };
  // Kaput–ön yüz birleşim çizgisi
  if (L > 0) {
    const n = [0, 8, 20][L], orta = [];
    for (let q = 0; q <= n; q++) orta.push([-0.67 + 1.34 * q / n, 1.050]);
    const [Po, No] = yuzYol(onYuz, orta);
    ayr.ayar('#07080a', M.SIYAH); ayr.serit(Po, No, 0.005, 0.0015);
  }
  // Izgara: altıgen; en geniş yeri farların altında, tabana doğru daralır
  const gy0 = 0.800, gy1 = 1.034, gyM = 0.935;
  const gX = (yy) => (yy > gyM ? karis(0.560, 0.520, (yy - gyM) / (gy1 - gyM)) : karis(0.430, 0.560, (yy - gy0) / (gyM - gy0)));
  // Farlar: ızgaranın üst köşesinden başlayıp çamurluğa sarılan ince LED far; iki mercek, üstte gündüz ışığı çizgisi, dış uçta sinyal
  const farNoktalari = [];
  const yuzQ = (n) => { const u = new THREE.Vector3(0, 1, 0).cross(n).normalize(); return new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(u, n.clone().cross(u), n)); }; // +Z → n, üstü yukarıda
  const F0 = fiX(0.572, 0.975), F1 = 1.235;
  const fO = (fi) => Math.min(1, Math.max(0, (fi - F0) / (F1 - F0)));
  const fUst = (fi) => 1.032 + 0.006 * fO(fi) - 0.030 * yumusak(0.70, 1, fO(fi));
  const fAlt = (fi) => 0.922 + 0.016 * fO(fi) + 0.020 * yumusak(0.75, 1, fO(fi));
  const fY = (fi, v) => karis(fAlt(fi), fUst(fi), v), fF = (o) => karis(F0, F1, o);
  {
    const nu = [5, 14, 30][L], nv = [1, 4, 8][L];
    for (const s of [1, -1]) {
      onYama(s, F0, F1, fAlt, fUst, 0, 1, nu, nv, 0.0045, '#0b0d0f', M.PARLAK_SIYAH);
      let pr = null;
      for (const [o, r0] of [[0.155, 0.0250], [0.400, 0.0250]]) {
        const h = onN(fF(o), fY(fF(o), 0.42), s);
        if (!h) continue;
        pr ??= h;
        const p = new THREE.Vector3(...h.p), n = new THREE.Vector3(...h.n), nk = az ? 8 : 24;
        const mt = new THREE.Matrix4().compose(p.clone().addScaledVector(n, 0.0062 + PAY + PAY_UST + (az ? 0.003 : 0)), yuzQ(n), new THREE.Vector3(1, 1, 1));
        if (L === 2) { // kare krom yuva, içinde yuvarlak mercek
          ayr.ayar('#c9ced4', M.REFLEKTOR); ayr.geo(new THREE.RingGeometry(r0 * 1.04, r0 * 1.62, 4, 1, Math.PI / 4), mt);
          ayr.ayar('#0a0b0d', M.PARLAK_SIYAH); ayr.geo(new THREE.CircleGeometry(r0 * 1.04, nk).translate(0, 0, 0.0006), mt);
        }
        ayr.ayar('#e8f0fa', M.LENS, K.FAR); ayr.geo(new THREE.CircleGeometry(L === 2 ? r0 * 0.86 : r0, nk).translate(0, 0, 0.0018), mt);
      }
      // gündüz ışığı: üst kenar boyunca, iç uçta aşağı kıvrılır
      const nL = [3, 8, 26][L], yol = [0.16, 0.34, 0.52, 0.70].filter((_, i) => !az || i % 2 === 0).map((v) => [fF(0.024), fY(fF(0.024), v)]);
      for (let q = 0; q <= nL; q++) { const o = 0.028 + (0.95 - 0.028) * q / nL; yol.push([fF(o), fY(fF(o), 0.86)]); }
      ayr.ayar('#f2f7ff', M.LED, K.GUNDUZ); onSerit(ayr, s, yol, 0.0105, 0.0068, 0.001);
      onYama(s, fF(0.60), fF(0.94), fAlt, fUst, 0.22, 0.52, az ? 2 : 8, 1, 0.0066, '#ff9a24', M.LED, s > 0 ? K.SOL : K.SAG); // sinyal
      if (L === 2) onYama(s, F0, F1, fAlt, fUst, 0, 1, 26, 6, 0.012, null, null, K.YOK, [0.80, 0.86, 0.92, 0.05]);           // şeffaf kapak
      if (pr) farNoktalari.push({ x: pr.p[0], y: pr.p[1], z: pr.p[2] + 0.02 });
    }
  }
  // Izgara dolgusu: petek yerine kalın yatay bıçaklar, arkada dikey ızgara telleri; çevresi kalın saten çerçeve
  {
    ayr.ayar('#060708', M.DOKULU);
    yuzeyIzgara(ayr, onYuz, 0, 0, gy0, gy1, [5, 16, 28][L], [2, 6, 10][L], 0.0035, (yy) => [-gX(yy), gX(yy)]);
    const n = [3, 10, 30][L], cita = (yy, gen, ofs, kal, icte = 0.012) => { const h = gX(yy) - icte, pts = []; for (let q = 0; q <= n; q++) pts.push([-h + 2 * h * q / n, yy]); yuzSerit(ayr, onYuz, pts, gen, ofs, kal); };
    if (L === 2) { ayr.ayar('#131417', M.SIYAH); for (let q = -17; q <= 17; q++) { const x = q * 0.031, y0 = Math.abs(x) < 0.42 ? gy0 + 0.004 : gy0 + 0.004 + (Math.abs(x) - 0.42) / 0.13 * (gyM - gy0), P = []; for (let e = 0; e <= 4; e++) P.push([x, karis(y0, gy1 - 0.004, e / 4)]); if (Math.abs(x) < 0.53) yuzSerit(ayr, onYuz, P, 0.005, 0.0036, 0.004); } }
    ayr.ayar('#1a1c20', M.PARLAK_SIYAH);
    for (const yy of L === 0 ? [0.88, 0.97] : [0.858, 0.986]) cita(yy, 0.026, 0.0045, az ? 0.004 : 0.016);
    ayr.ayar(SATEN, M.SATEN); cita(0.922, 0.032, 0.0045, az ? 0.006 : 0.022, 0.006);                                    // ortadaki kalın saten bıçak (yazı yok)
    // çerçeve: altı kenar
    const kose = [[0.520, gy1], [0.560, gyM], [0.430, gy0], [-0.430, gy0], [-0.560, gyM], [-0.520, gy1], [0.520, gy1]], yol = [];
    for (let q = 0; q < kose.length - 1; q++) { const e = Math.max(1, Math.round(Math.hypot(kose[q + 1][0] - kose[q][0], kose[q + 1][1] - kose[q][1]) / [0.5, 0.12, 0.04][L])); for (let u = 0; u < e; u++) yol.push([karis(kose[q][0], kose[q + 1][0], u / e), karis(kose[q][1], kose[q + 1][1], u / e)]); }
    yol.push(kose[0]); ayr.ayar('#24262b', M.SATEN); yuzSerit(ayr, onYuz, yol, 0.030, 0.0045, az ? 0.006 : 0.020);
  }
  // Alt hava girişi, altında saten koruma plakası, iki çeki halkası
  {
    const yA = 0.548, yB = 0.628, sinir = (yy) => { const h = 0.500 + (yy - yA) * 0.55; return [-h, h]; }, n = [3, 8, 24][L];
    ayr.ayar('#060707', M.DOKULU); yuzeyIzgara(ayr, onYuz, 0, 0, yA, yB, [4, 14, 24][L], [1, 3, 5][L], 0.0035, sinir);
    if (L > 0) { ayr.ayar('#1b1d21', M.PARLAK_SIYAH); for (const yy of L === 2 ? [0.567, 0.588, 0.609] : [0.588]) { const h = sinir(yy)[1] - 0.014, pts = []; for (let q = 0; q <= n; q++) pts.push([-h + 2 * h * q / n, yy]); yuzSerit(ayr, onYuz, pts, 0.0065, 0.004, az ? 0 : 0.008); } }
    ayr.ayar(SATEN, M.SATEN);
    { const P = [], N = []; for (let q = 0; q <= n; q++) { const x = -0.44 + 0.88 * q / n, r = onYuz.nokta(x, 0.522); P.push(r.p); N.push(r.n); } ayr.serit(P, N, 0.046, 0.005 + PAY + PAY_UST, az ? 0.006 : 0.016); }
    if (L > 0) { const zK = onYuz.z(0, 0.53); for (const [x0, x1] of [[-0.40, 0.40]]) ayr.yKutu(0, 0, 0, x1 - x0, 0.115, 0.016, 0.006, az ? 1 : 2, new THREE.Matrix4().makeRotationX(0.62).setPosition(0, 0.462, zK - 0.055)); // koruma plakası: tampon altından geriye eğik iner
      if (L === 2) { ayr.ayar('#17181b', M.SIYAH); for (const x of [-0.26, -0.13, 0, 0.13, 0.26]) ayr.yKutu(0, 0, 0.0085, 0.030, 0.070, 0.004, 0.0015, 1, new THREE.Matrix4().makeRotationX(0.62).setPosition(x, 0.462, zK - 0.055)); } }
    if (L === 2) for (const s of [1, -1]) { const r = onYuz.nokta(s * 0.52, 0.520); ayr.ayar('#b4532a', M.PLASTIK); ayr.geo(new THREE.TorusGeometry(0.024, 0.0075, 8, 20).rotateY(Math.PI / 2 - s * 0.25).translate(r.p[0], r.p[1] - 0.004, r.p[2] + 0.018)); }
  }
  // Tampon köşeleri: siyah plastik kaplama, içinde dikey yuvada yuvarlak sis farı
  {
    const G0 = fiX(0.640, 0.66), G1 = 1.01, gO = (fi) => (fi - G0) / (G1 - G0);
    const gUst = (fi) => 0.775 - 0.030 * gO(fi), gAlt = (fi) => 0.560 + 0.030 * gO(fi);
    for (const s of [1, -1]) {
      onYama(s, G0, G1, gAlt, gUst, 0, 1, [4, 14, 24][L], [1, 5, 10][L], 0.0045, DODIK, M.DOKULU);
      if (L === 0) continue;
      const cevre = []; for (let q = 0; q <= 10; q++) cevre.push([karis(G0, G1, q / 10), gUst(karis(G0, G1, q / 10))]);
      ayr.ayar('#24262b', M.SATEN); onSerit(ayr, s, cevre, 0.012, 0.0055, az ? 0 : 0.010);
      const fi = karis(G0, G1, 0.36), h = onN(fi, 0.668, s);
      if (h) {
        const p = new THREE.Vector3(...h.p), nn = new THREE.Vector3(...h.n), mt = new THREE.Matrix4().compose(p.addScaledVector(nn, 0.0062 + PAY + PAY_UST + (az ? 0.003 : 0)), new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), nn), new THREE.Vector3(1, 1, 1)), nk = az ? 10 : 26;
        if (L === 2) { ayr.ayar('#0b0c0e', M.PARLAK_SIYAH); ayr.geo(new THREE.CylinderGeometry(0.050, 0.056, 0.010, nk).rotateX(Math.PI / 2).translate(0, 0, 0.003), mt); ayr.ayar(SATEN, M.SATEN); ayr.geo(new THREE.TorusGeometry(0.042, 0.0045, 6, nk).translate(0, 0, 0.0085), mt); }
        ayr.ayar('#dfe7ee', M.LENS, K.GUNDUZ); ayr.geo(new THREE.CircleGeometry(0.036, nk).translate(0, 0, L === 2 ? 0.0086 : 0.002), mt);
      }
    }
  }

  // ============================ 5) ARKA YÜZ (dikey stoplar, kasa kapağı, çelik tampon) ============================
  const stopNoktalari = [];
  const Z_TAMPON = -2.852; // çelik tamponun arka yüzü
  {
    // Stoplar: kasanın köşesinde dikey, arkadan yana sarılır; üstte C biçimli stop, ortada sinyal, altta geri vites
    const AC = { cx: 0.62, cz: -2.45 };
    const arN = (fi, yy, s, ofs = 0) => isinNokta(arkaIsin, AC.cx, AC.cz, -1, fi, yy, s, ofs);
    const arFi = (x, yy) => { let lo = -0.4, hi = 1.3; for (let q = 0; q < 26; q++) { const m = (lo + hi) / 2, h = arN(m, yy, 1); if (h && h.p[0] < x) lo = m; else hi = m; } return (lo + hi) / 2; };
    const S0 = arFi(0.752, 1.0), S1 = 1.36, sUst = () => 1.176, sAlt = () => 0.842;
    const arYama = (s, f0, f1, v0, v1, nu, nv, ofs, renkY, m, kanal = K.YOK, camR = null) => isinYama(ayr, arkaIsin, AC.cx, AC.cz, -1, s, f0, f1, sAlt, sUst, v0, v1, nu, nv, ofs, renkY, m, kanal, camR);
    const arSerit = (s, yol, gen, ofs, kal = 0) => isinSerit(ayr, arkaIsin, AC.cx, AC.cz, -1, s, yol, gen, ofs, kal);
    const fS = (o) => karis(S0, S1, o), vY = (v) => karis(0.842, 1.176, v);
    for (const s of [1, -1]) {
      const nu = [8, 18, 20][L], nv = [2, 6, 12][L];
      arYama(s, S0, S1, 0, 1, nu, nv, 0.0045, '#3a060b', M.LENS, K.STOP);
      ayr.ayar('#ff2228', M.LED, K.STOP);
      const dik = (o, v0, v1, n = 8) => { const r = []; for (let q = 0; q <= n; q++) r.push([fS(o), vY(karis(v0, v1, q / n))]); return r; }, yat = (v, o0, o1, n = 14) => { const r = []; for (let q = 0; q <= n; q++) r.push([fS(karis(o0, o1, q / n)), vY(v)]); return r; };
      const e = 14;
      arSerit(s, yat(0.93, 0.08, 0.90, e), 0.012, 0.0068, 0.001); arSerit(s, dik(0.10, 0.55, 0.93, e), 0.012, 0.0068, 0.001); arSerit(s, yat(0.56, 0.08, 0.90, e), 0.012, 0.0068, 0.001);
      if (L === 2) { arSerit(s, yat(0.815, 0.24, 0.84), 0.007, 0.0066, 0.001); arSerit(s, yat(0.675, 0.24, 0.84), 0.007, 0.0066, 0.001); }
      arYama(s, fS(0.08), fS(0.90), 0.32, 0.47, 14, 1, 0.0066, '#ff9a24', M.LED, s > 0 ? K.SOL : K.SAG); // sinyal
      arYama(s, fS(0.08), fS(0.90), 0.08, 0.24, 14, 1, 0.0066, '#f2f2ee', M.LED, K.GERI);                 // geri vites
      if (L === 2) { arYama(s, S0, S1, 0, 1, 16, 10, 0.012, null, null, K.YOK, [0.6, 0.3, 0.32, 0.10]); ayr.ayar('#0c0d0f', M.SIYAH); arSerit(s, [...yat(0, 0, 1), ...dik(1, 0, 1), ...yat(1, 1, 0), ...dik(0, 1, 0)], 0.007, 0.0050, 0.003); }
      const h = arN(fS(0.45), vY(0.75), s);
      stopNoktalari.push(h ? { x: h.p[0], y: h.p[1], z: h.p[2] - 0.02 } : { x: s * 0.80, y: 1.09, z: Z_ARKA_KAP - 0.08 });
    }
    // kasa kapağı: yan ve alt birleşim, bastırılmış yamuk çerçeve, kol
    const xK = 0.728;
    ayr.ayar('#07080a', M.SIYAH);
    for (const s of [1, -1]) { const P = [], n = [2, 6, 14][L]; for (let q = 0; q <= n; q++) P.push([s * xK, karis(0.640, 1.215, q / n)]); yuzSerit(ayr, arkaYuz, P, 0.007, 0.0015); }
    { const P = [], n = [3, 8, 18][L]; for (let q = 0; q <= n; q++) P.push([-xK + 2 * xK * q / n, 0.640]); yuzSerit(ayr, arkaYuz, P, 0.007, 0.0015); }
    if (L > 0) {
      boya.ayar('#ffffff', [0, 0]);
      const kose = [[-0.62, 1.020], [0.62, 1.020], [0.56, 0.735], [-0.56, 0.735], [-0.62, 1.020]], yol = [], e = az ? 4 : 12;
      for (let q = 0; q < kose.length - 1; q++) for (let u = 0; u < e; u++) yol.push([karis(kose[q][0], kose[q + 1][0], u / e), karis(kose[q][1], kose[q + 1][1], u / e)]);
      yol.push(kose[0]); yuzSerit(boya, arkaYuz, yol, 0.020, 0.0010, az ? 0.002 : 0.007);
      ayr.ayar('#0b0c0d', M.DOKULU); yuzeyIzgara(ayr, arkaYuz, -0.155, 0.155, 1.082, 1.158, az ? 2 : 8, 2, 0.0025);
      ayr.ayar('#1b1d21', M.SATEN); yuzSerit(ayr, arkaYuz, [[-0.125, 1.128], [-0.06, 1.130], [0, 1.130], [0.06, 1.130], [0.125, 1.128]], 0.030, 0.004, az ? 0.004 : 0.016);
      if (L === 2) { const r = arkaYuz.nokta(0, 1.094); ayr.ayar('#050506', M.LENS); ayr.geo(new THREE.SphereGeometry(0.010, 12, 8).translate(r.p[0], r.p[1], r.p[2] - 0.004)); }
    }
    // kapağın üst dudağı: siyah plastik
    ayr.ayar(DODIK, M.DOKULU); ayr.yKutu(0, 1.238, (Z_KAPAK + Z_ARKA_KAP) / 2 - 0.012, 2 * xK - 0.02, 0.018, 0.072, 0.006, az ? 1 : 2);
    // çelik tampon: orta kiriş (plaka yuvası), iki yan parça basamaklı, üstlerinde kaymaz ped; altında çeki demiri
    const y0 = 0.548, h = 0.168;
    ayr.ayar('#2c2e33', M.SATEN);
    ayr.yKutu(0, y0, Z_TAMPON + 0.085, 0.70, h, 0.170, 0.018, az ? 1 : 3);
    for (const s of [1, -1]) {
      ayr.ayar('#2c2e33', M.SATEN);
      ayr.yKutu(s * 0.605, y0 + 0.004, Z_TAMPON + 0.090, 0.530, h + 0.010, 0.190, 0.040, az ? 1 : 4);
      ayr.ayar('#131417', M.LASTIK); ayr.kutu(s > 0 ? 0.37 : -0.83, s > 0 ? 0.83 : -0.37, y0 + h / 2 + 0.006, y0 + h / 2 + 0.013, Z_TAMPON + 0.022, Z_TAMPON + 0.150);
      if (L === 2) { ayr.ayar('#1d1f22', M.LASTIK); for (let q = 0; q < 6; q++) ayr.kutu(s > 0 ? 0.38 : -0.82, s > 0 ? 0.82 : -0.38, y0 + h / 2 + 0.013, y0 + h / 2 + 0.017, Z_TAMPON + 0.032 + q * 0.020, Z_TAMPON + 0.040 + q * 0.020); }
      ayr.ayar('#7a0c11', M.LENS); ayr.kutu(s > 0 ? 0.56 : -0.70, s > 0 ? 0.70 : -0.56, y0 - 0.030, y0 - 0.010, Z_TAMPON - 0.008, Z_TAMPON + 0.01); // reflektör
      ayr.ayar('#101114', M.SIYAH); ayr.kutu(s * 0.42 - 0.03, s * 0.42 + 0.03, y0 - 0.06, y0 + 0.03, Z_TAMPON + 0.15, -2.45); // tamponu şasiye bağlayan kol
    }
    if (L > 0) {
      ayr.ayar('#101114', M.SIYAH); ayr.kutu(-0.035, 0.035, y0 - h / 2 - 0.062, y0 - h / 2 - 0.004, Z_TAMPON + 0.02, Z_TAMPON + 0.30);
      if (L === 2) { ayr.ayar('#040405', M.SIYAH); ayr.kutu(-0.025, 0.025, y0 - h / 2 - 0.054, y0 - h / 2 - 0.012, Z_TAMPON + 0.017, Z_TAMPON + 0.0215); }
      ayr.ayar('#8c9094', M.ALU); ayr.boru([-0.60, 0.395, -2.30], [-0.62, 0.385, -2.66], 0.030, az ? 7 : 16); ayr.ayar('#050505', M.SIYAH); ayr.geo(new THREE.CircleGeometry(0.025, az ? 7 : 16).rotateY(Math.PI).translate(-0.62, 0.385, -2.6625)); // egzoz
    }
  }

  // ============================ 5b) KASA (içi boş): taban, yan duvarlar, davlumbazlar, ön sac, kapağın içi, küpeşte, takla demiri ============================
  {
    const zs = [], n = [3, 5, 16][L]; for (let q = 0; q <= n; q++) zs.push(Z_KASA + (Z_KAPAK - Z_KASA) * q / n);
    const icX = (z) => kesit(z).xb - KASA_DUVAR, xT = Math.min(...zs.map(icX)), zOn = Z_KASA - 0.045, zAr = Z_KAPAK + 0.002;
    // küpeşte kapağı: dış dudak + üst + iç dudak (siyah plastik)
    ayr.ayar(DODIK, M.DOKULU);
    for (const s of [1, -1]) for (let q = 0; q < n; q++) {
      const g = (z) => { const k = kesit(z), x = k.xb, y = k.yb; return [[x + 0.0035, y - 0.026], [x + 0.0035, y + 0.006], [x - 0.006, y + 0.016], [x - KASA_DUVAR - 0.004, y + 0.016], [x - KASA_DUVAR - 0.012, y + 0.008], [x - KASA_DUVAR - 0.012, y - 0.030]].map(([a, b]) => [s * a, b, z]); };
      const A = g(zs[q]), B = g(zs[q + 1]), no = [[1, 0, 0], [0.7, 0.7, 0], [0, 1, 0], [-0.7, 0.7, 0], [-1, 0, 0]];
      for (let r = 0; r < 5; r++) { const nn = [s * no[r][0], no[r][1], 0]; if (s > 0) ayr.dortgen(A[r], B[r], B[r + 1], A[r + 1], nn); else ayr.dortgen(A[r], A[r + 1], B[r + 1], B[r], nn); }
    }
    // iç duvarlar (koyu kasa astarı; iki yatay kaburga)
    ayr.ayar(KASA_R, M.DOKULU);
    for (const s of [1, -1]) for (let q = 0; q < n; q++) {
      const g = (z) => { const x = icX(z), y = PR.yb(z) - 0.004; return (L === 2 ? [[x, y], [x, 1.090], [x - 0.012, 1.075], [x - 0.012, 1.050], [x, 1.035], [x, 0.930], [x - 0.012, 0.915], [x - 0.012, 0.890], [x, 0.875], [x, Y_KASA]] : [[x, y], [x, Y_KASA]]).map(([a, b]) => [s * a, b, z]); };
      const A = g(zs[q]), B = g(zs[q + 1]);
      for (let r = 0; r < A.length - 1; r++) if (s > 0) ayr.dortgen(A[r], B[r], B[r + 1], A[r + 1]); else ayr.dortgen(A[r], A[r + 1], B[r + 1], B[r]);
    }
    // taban: uzunlamasına oluklu
    ayr.dortgen([-0.80, Y_KASA, Z_KASA], [0.80, Y_KASA, Z_KASA], [0.80, Y_KASA, zAr], [-0.80, Y_KASA, zAr], [0, 1, 0]);
    if (L > 0) { ayr.ayar('#222327', M.DOKULU); const k = az ? 5 : 9; for (let q = 0; q < k; q++) { const x = -0.50 + 1.0 * q / (k - 1), w = az ? 0.045 : 0.034; ayr.kutu(x - w, x + w, Y_KASA, Y_KASA + 0.012, zAr + 0.02, zOn - 0.02); } }
    // davlumbaz kutuları (jant kemerinin tepesini örter)
    ayr.ayar(KASA_R, M.DOKULU);
    for (const s of [1, -1]) ayr.yKutu(s * 0.695, Y_KASA + 0.045, ARKA_AKS, 0.27, 0.205, 1.00, 0.055, az ? 2 : 4);
    // ön sac ve kapağın iç yüzü
    { const yU = PR.yb(Z_KASA) + 0.014, xs = xT + 0.02; ayr.ayar(KASA_R, M.DOKULU);
      ayr.dortgen([xs, Y_KASA, zOn], [-xs, Y_KASA, zOn], [-xs, yU, zOn], [xs, yU, zOn], [0, 0, -1]);
      ayr.ayar(DODIK, M.DOKULU); ayr.kutu(-xs - 0.06, xs + 0.06, yU - 0.03, yU + 0.004, zOn - 0.006, Z_KASA - 0.002);
      if (L === 2) { ayr.ayar('#222327', M.DOKULU); for (let q = -3; q <= 3; q++) ayr.kutu(q * 0.2 - 0.04, q * 0.2 + 0.04, Y_KASA + 0.05, yU - 0.06, zOn - 0.010, zOn); }
      const yK = 1.232, xk = xT + 0.03; ayr.ayar(KASA_R, M.DOKULU); ayr.dortgen([-xk, Y_KASA, zAr], [xk, Y_KASA, zAr], [xk, yK, zAr], [-xk, yK, zAr], [0, 0, 1]);
      if (L === 2) { ayr.ayar('#222327', M.DOKULU); ayr.kutu(-0.62, 0.62, 0.86, 1.10, zAr, zAr + 0.008); }
    }
    if (L === 2) { ayr.ayar(SATEN, M.KROM); for (const s of [1, -1]) for (const z of [-1.30, -2.40]) { const x = s * (icX(z) - 0.012); ayr.geo(new THREE.TorusGeometry(0.022, 0.005, 6, 16).rotateY(Math.PI / 2).translate(x, 0.985, z)); ayr.kutu(x - 0.004, x + 0.012 * s + (s > 0 ? 0 : 0.004), 1.000, 1.022, z - 0.018, z + 0.018); } } // bağlama halkaları
    // takla demiri: kalın siyah boru; iki dik, üst kiriş ve kasaya inen arka payandalar
    if (L > 0) {
      ayr.ayar('#111215', M.SATEN);
      const T = (nok, r, kapali = false) => ayr.geo(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(nok.map((q) => new THREE.Vector3(...q)), kapali, 'catmullrom', 0.35), az ? 14 : 44, r, az ? 6 : 12, kapali));
      const xr = icX(-1.2) + 0.030, yr = PR.yb(-1.2) + 0.012;
      T([[xr, yr, -1.215], [xr - 0.010, 1.40, -1.200], [xr - 0.055, 1.60, -1.180], [xr - 0.105, 1.690, -1.170], [xr - 0.21, 1.720, -1.166], [0, 1.732, -1.164], [-xr + 0.21, 1.720, -1.166], [-xr + 0.105, 1.690, -1.170], [-xr + 0.055, 1.60, -1.180], [-xr + 0.010, 1.40, -1.200], [-xr, yr, -1.215]], 0.034);
      for (const s of [1, -1]) {
        T([[s * (xr - 0.030), 1.565, -1.195], [s * (xr - 0.012), 1.50, -1.36], [s * xr, 1.36, -1.66], [s * xr, yr, -1.90]], 0.026);
        ayr.ayar('#1a1b1f', M.PLASTIK); for (const z of [-1.215, -1.90]) ayr.yKutu(s * xr, yr + 0.010, z, 0.085, 0.024, 0.130, 0.008, az ? 1 : 2); ayr.ayar('#111215', M.SATEN);
      }
    }
  }

  // ============================ 6) PLAKALAR ============================
  const plakaYerleri = [];
  {
    const yOn = 0.700, yAr = 0.548; // arka plaka çelik tamponun ortasındaki yuvada
    const zOn = Math.max(onYuz.z(0, yOn), onYuz.z(0.25, yOn + 0.055), onYuz.z(0.25, yOn - 0.055)) + 0.010;
    plakaYerleri.push({ x: 0, y: yOn, z: zOn, arka: false });
    const zAr = Z_TAMPON - 0.006;
    plakaYerleri.push({ x: 0, y: yAr, z: zAr, arka: true });
    ayr.ayar('#0b0c0d', M.SIYAH);
    for (const pl of plakaYerleri) {
      const dz = pl.arka ? -1 : 1;
      ayr.kutu(-0.265, 0.265, pl.y - 0.062, pl.y + 0.062, Math.min(pl.z - dz * 0.05, pl.z - dz * 0.002), Math.max(pl.z - dz * 0.05, pl.z - dz * 0.002));
    }
    ayr.ayar('#fff6e0', M.LED, K.PLAKA);
    ayr.kutu(-0.09, 0.09, yAr + 0.060, yAr + 0.066, zAr - 0.004, zAr + 0.01);
    if (sade) { // sade: plaka yazısız beyaz levha (ek çizim yok)
      ayr.ayar('#eeece4', M.PLASTIK);
      for (const pl of plakaYerleri) { const dz = pl.arka ? -1 : 1; ayr.kutu(-0.25, 0.25, pl.y - 0.055, pl.y + 0.055, Math.min(pl.z, pl.z + dz * 0.004), Math.max(pl.z, pl.z + dz * 0.004)); }
    }
  }
  const plakaGeo = sade ? null : (() => {
    const P = [], N = [], U = [];
    for (const { x, y, z, arka } of plakaYerleri) {
      const hw = 0.25, hh = 0.055;
      const a = arka ? [x + hw, y - hh, z] : [x - hw, y - hh, z], b = arka ? [x - hw, y - hh, z] : [x + hw, y - hh, z];
      const c = arka ? [x - hw, y + hh, z] : [x + hw, y + hh, z], d = arka ? [x + hw, y + hh, z] : [x - hw, y + hh, z];
      P.push(...a, ...b, ...c, ...a, ...c, ...d);
      for (let i = 0; i < 6; i++) N.push(0, 0, arka ? -1 : 1);
      U.push(0, 0, 1, 0, 1, 1, 0, 0, 1, 1, 0, 1);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2));
    g.computeBoundingSphere();
    return g;
  })();

  // ============================ 7) İÇ MEKÂN ============================
  // modern kokpit (arac-kokpit.js) + yalnız sürücü/direksiyon (arac-ic.js) + arka kapı döşemeleri, arka sıra, kabinin arka duvarı
  const yTaban = 0.590;
  const korunan = new Set();
  // cam evi yüzeyinde y yüksekliğindeki x (belin üstü) ve kabin iç duvarı (belin altında gövde yanı, üstünde cam)
  const camX = (z, y) => {
    const k = kesit(z), ycl = PR.ycl(z), ag = PR.ag(z), beta = kabinBeta(z);
    if (kabinN(k, ycl, ag, beta, 1)[1] <= y) return 0.3;
    let lo = 0, hi = 1;
    for (let q = 0; q < 22; q++) { const m = (lo + hi) / 2; if (kabinN(k, ycl, ag, beta, m)[1] < y) lo = m; else hi = m; }
    return kabinN(k, ycl, ag, beta, (lo + hi) / 2)[0];
  };
  const duvarX = (z, y) => {
    const zz = Math.max(Z_CAM_ARKA + 0.05, Math.min(Z_CAM_ON - 0.01, z)), k = kesit(zz);
    return y <= k.yb - 0.004 ? Math.min(k.xb + 0.01, yanNokta(zz, Math.max(y, k.ybot + 0.03)) - kabar(zz, y)) - 0.04 : camX(zz, y) - 0.03;
  };
  const FIRCA = ['#8f9399', [0.36, 0.85], MALZ.METAL], KUM = [M.KUMAS, MALZ.ALCANTARA];
  const icm = icMekanKur({
    sec, sade, mobil, az, grup, korunan, ic, ayr, ayrM, lamba, uSabit, ad: 'pikap', yanAynalar,
    cfg: {
      goz: GOZ, yTaban, zCamAlt: Z_CAM_ON, surucuAlcalt: 0.05,
      camTabanY: (x) => { const zc = Z_CAM_ON + 0.012, k = kesit(zc); return ustNokta(zc, Math.min(Math.abs(x), k.xb - 0.004)); },
      duvarX, yBel: (z) => PR.yb(Math.max(Z_CAM_ARKA, Math.min(Z_CAM_ON, z))), zKapiArka: BOLMELER[0].z - BOLMELER[0].w / 2,
      zZeminArka: -0.97, yTavan: PR.ycl(Z_CAM_UST - 0.12) - 0.03, zOnCamUst: Z_CAM_UST, onCamY: (z) => PR.ycl(Math.max(Z_CAM_UST, Math.min(Z_CAM_ON, z))) - 0.012,
      direksiyonR: 0.188, direksiyonIleri: 0.58, direksiyonAsagi: 0.360, kolonEgim: 0.40, maxKmh: 200, maxRpm: 5000, torpidoAsagi: 0.185,
      tema: {
        vurgu: '#c9ccd0', ortam: '#ffd9b0', dikis: DIKIS, koltukYan: KUMAS_R, koltukOrta: KUMAS_ORTA, koltukOrtaMalz: KUM, tavan: TAVAN_R, torpido: TORP, torpidoDeri: false,
        kumas: KUMAS_R, kapiPanelMalz: M.KUMAS, kolcak: '#1d1e20', sus: FIRCA, konsolUst: ['#17181a', M.PLASTIK, MALZ.DUZ], duzTaban: false, surusKipi: '4H', ekranVurgu: '#e08a4a', izgaraCerceve: '#9a9ea3', hali: HALI_R,
      },
    },
    arka: () => {
      arkaBolumKur(ic, { kesit, zB: BOLMELER[0].z - BOLMELER[0].w / 2, z1: -0.935, yT: yTaban, hv: null, camArka: -0.970, camX, hwSirt: 0.64, ayna: [Z_CAM_ON - 0.03, 0.74], bagajY: yTaban + 0.01, rafYok: true },
        { ana: TORP, panel: KUMAS_R, panelMalz: KUM, sus: FIRCA, ortam: '#ffd9b0', alt: PLASTIK_R, kolcak: '#1d1e20', deri: false, hali: HALI_R }, az);
      arkaSiraKur(ic, { y: yTaban + 0.05, z: -0.845, hw: 0.62, hwSirt: 0.64, sirtBoy: 0.58, oturakBoy: 0.44, egim: -0.12, az, renk: KUMAS_R, orta: KUMAS_ORTA, ortaMalz: KUM, dikis: DIKIS });
      // kabinin arka duvarı: sırtlığın arkasından arka camın dibine, iki yanda gövdeye kadar
      const z = Z_CAM_ARKA + 0.012, X = kesit(z).xb - 0.006, yU = PR.yb(z) + 0.075;
      ic.ayar('#1f2022', M.KUMAS); ic.dortgen([-X, yTaban - 0.02, z], [X, yTaban - 0.02, z], [X, PR.yb(z), z], [-X, PR.yb(z), z], [0, 0, 1]);
      ic.dortgen([-X + 0.03, PR.yb(z) - 0.004, z + 0.006], [X - 0.03, PR.yb(z) - 0.004, z + 0.006], [X - 0.06, yU - 0.03, z + 0.012], [-X + 0.06, yU - 0.03, z + 0.012], [0, 0, 1]);
    },
  });
  const icSon = icm;

  // ============================ 8) TEKERLEKLER ============================
  const yerler = [[IZ_ON, ON_AKS], [-IZ_ON, ON_AKS], [IZ_ARKA, ARKA_AKS], [-IZ_ARKA, ARKA_AKS]];
  const onlar = [], tekerler = [];
  let tekerOfsetAyarla = () => {};
  let tekerM = null;
  if (sade) {
    // sade: dört teker ayrıntı çiziminde (dönmez; trafik araçları uzaktan görülür)
    const ty = tekerYigini(L);
    yerler.forEach(([x, z], i) => {
      const m = new THREE.Matrix4().makeTranslation(x, R_TEKER, z);
      if (i % 2) m.multiply(new THREE.Matrix4().makeRotationY(Math.PI));
      ayr.ekle(ty, m);
    });
  } else {
    const uTek = { value: [new THREE.Vector4(0, 0, 1, 1), new THREE.Vector4(0, 0, 1, -1), new THREE.Vector4(0, 0, 1, 1), new THREE.Vector4(0, 0, 1, -1)] };
    tekerM = tekerMalzemesi(uTek);
    const tekerIM = new THREE.InstancedMesh(tekerYigini(L).geometri({ sabit: true }), tekerM, 4);
    tekerIM.name = 'pikap_tekerler';
    const _m = new THREE.Matrix4();
    yerler.forEach(([x, z], i) => { tekerIM.setMatrixAt(i, _m.makeTranslation(x, R_TEKER, z)); });
    tekerIM.instanceMatrix.needsUpdate = true;
    tekerIM.computeBoundingBox(); tekerIM.computeBoundingSphere();
    tekerIM.frustumCulled = false;
    tekerIM.castShadow = !mobil; tekerIM.receiveShadow = true;
    grup.add(tekerIM);
    // Dönme vekilleri (oyun döngüsü rotation.x / rotation.y yazar; gölgelendirici her çizimde okur)
    const vekilGeo = new THREE.BufferGeometry();
    const vekil = () => { const m = new THREE.Mesh(vekilGeo, tekerM); m.visible = false; m.userData.yaricap = R_TEKER; return m; };
    for (const [x, z] of yerler.slice(0, 2)) {
      const mil = new THREE.Group(); mil.position.set(x, R_TEKER, z); grup.add(mil);
      const v = vekil(); mil.add(v); onlar.push(mil); tekerler.push(v);
    }
    { const v = vekil(); v.position.set(0, R_TEKER, ARKA_AKS); grup.add(v); tekerler.push(v); }
    tekerIM.onBeforeRender = () => {
      const [a, b] = onlar, [sa, sb, sr] = tekerler;
      const u = uTek.value;
      u[0].x = a.rotation.y; u[0].y = sa.rotation.x;
      u[1].x = b.rotation.y; u[1].y = -sb.rotation.x;
      u[2].x = 0; u[2].y = sr.rotation.x;
      u[3].x = 0; u[3].y = -sr.rotation.x;
    };
    tekerOfsetAyarla = (dy) => {
      yerler.forEach(([x, z], i) => tekerIM.setMatrixAt(i, _m.makeTranslation(x, R_TEKER + (dy[i] || 0), z)));
      tekerIM.instanceMatrix.needsUpdate = true;
    };
  }

  // ============================ 9) ÇİZİMLER ============================
  const boyaMesh = new THREE.Mesh(boya.geometri(), boyaM);
  boyaMesh.name = 'pikap_boya'; boyaMesh.castShadow = true; boyaMesh.receiveShadow = true;
  const birlesik = new Yigin();
  birlesik.ekle(ayr);
  if (sade) birlesik.ekle(ic);
  const ayrMesh = new THREE.Mesh(birlesik.geometri(), ayrM);
  ayrMesh.name = 'pikap_ayrinti'; ayrMesh.castShadow = !mobil; ayrMesh.receiveShadow = true;
  grup.add(boyaMesh, ayrMesh);
  icm.bitir([boya.P, ayr.P]);
  let plakaMesh = null;
  const ortamListe = [[boyaM, 1.0], [ayrM, 1.0]];
  if (icm.malzeme) ortamListe.push([icm.malzeme, 1.0]);
  if (!sade) {
    const camGeo = (() => {
      const P = new Float32Array(cam.length * 3), N = new Float32Array(cam.length * 3), Cc = new Float32Array(cam.length * 4);
      cam.forEach((v, i) => { P.set(v.p, i * 3); N.set(v.n, i * 3); Cc.set(v.c, i * 4); });
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.BufferAttribute(P, 3));
      g.setAttribute('normal', new THREE.BufferAttribute(N, 3));
      g.setAttribute('color', new THREE.BufferAttribute(Cc, 4));
      g.computeBoundingSphere();
      return g;
    })();
    const camMesh = new THREE.Mesh(camGeo, camM);
    camMesh.name = 'pikap_cam'; camMesh.renderOrder = 2; camMesh.castShadow = false; camMesh.receiveShadow = false;
    plakaMesh = new THREE.Mesh(plakaGeo, plakaMalz(plakaYazi));
    plakaMesh.name = 'pikap_plaka'; plakaMesh.castShadow = false;
    grup.add(camMesh, plakaMesh);
    ortamListe.push([camM, 2.2], [tekerM, 1.0]);
  }
  ortamBagla(boyaMesh, ortamListe);

  const farlar = (gece) => lamba.guncelle({ far: gece ? 1 : 0, ic: !!gece });
  lamba.guncelle({});

  return {
    grup,
    tekerler,
    onlar,
    // teker teması (teker-temas.js): dört teker tek InstancedMesh olduğu için yükseklikleri örnek matrislerinden
    tekerNoktalari: sade ? undefined : yerler.map(([x, z]) => [x, z]),
    tekerYaricap: R_TEKER,
    tekerOfsetAyarla: sade ? undefined : tekerOfsetAyarla,
    direksiyon: icSon.direksiyon,
    ibreler: icSon.ibreler,
    kabinGoz: icSon.kabinGoz,
    icGorunum: icSon.icGorunum,
    kollariGuncelle: icSon.kollariGuncelle,
    aynalar: icm.aynalar,
    farNoktalari,
    stopNoktalari,
    surusAyar: { ...(bilgi?.surusAyar ?? PIKAP_SURUS), tekerYaricap: R_TEKER, aks: ON_AKS - ARKA_AKS },
    renkAyarla(css) { if (css) boyaM.color.copy(C(css)); },
    plakaAyarla(yazi) {
      if (!plakaMesh) return;
      const temiz = String(yazi ?? plakaYazi).toUpperCase().trim().slice(0, 12) || plakaYazi;
      plakaMesh.material = plakaMalz(temiz);
    },
    lambalar(durum) { lamba.guncelle(durum); },
    farlar,
  };
}