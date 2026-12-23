// Makam Sedan (2020'ler, 4 kapılı büyük aile / makam otomobili): markasız, özgün tasarım. Örnek alınan sınıf: bugünün orta-üst
// sedanları (uzun kaput ve ayrı bagaj, kapı kollarının altından geçip fardan stopa uzanan keskin omuz hattı, geniş krom yatay
// çıtalı ızgara, ızgaranın tabanından farların altına kıvrılan krom kanat, iki projektörlü LED farlar, krom cam çerçevesi,
// parlak siyah aynalar ve açılır cam tavan, 18" ince kollu iki tonlu jantlar, köşeyi dolaşan yatay LED stoplar, bagaj dudağı,
// tamponda krom egzoz çerçeveleri). Logo, amblem, yazı yok.
// Gövde altyapısı arac-suv.js ile aynı (kesitlerden loft, oyulmuş jant kemerleri, cam evi bölgeleri, ışınla yüzeye sarılan
// farlar ve stoplar). Ek: omuz hattı ve kaput sırtı kesite işlenir, sütunlar hattın tam üstüne düşer (keskin kırık).
// Ölçüler: boy ~4,91, en 1,83, yükseklik 1,46, dingil 2,81, iz 1,58, 235/45 R18, yerden 16 cm.
// İç: arac-kokpit.js (kestane deri koltuklar, fırçalı alüminyum, soluk beyaz ortam ışığı, açık tavan döşemesi) + arka sıra, bagaj.
// Çizim: boya, ayrıntı, cam, tekerlek, plaka, iç, aynalar, direksiyon + sürücü. Sade (trafik): 2 çizim.
// Sözleşme (araclar-modeller.js ile aynı): makamOlustur({ mobil, renk, plaka, ic, plakaMalzemesi }, bilgi?) → suvOlustur ile aynı.
// Yerel eksenler: +Z ileri, +X sol (sürücü), +Y yukarı; lastiklerin altı tam y = 0.
import * as THREE from './lib/three.module.js';
import { C, lambaMalzemesiKur, MALZ } from './arac-ic.js';
import {
  egri, kuvvet, yumusak, yumusakMin, bez, M, K, Yigin, yerYansimasi, ayrintiMalzemesi, tekerMalzemesi, ortamBagla,
  plakaYedekMalzeme, izgaraNormal, hucreYaz, yuzHaritasi,
} from './arac-ortak.js';
import { icMekanKur, icYiginHazirla, yanAynaKur, arkaBolumKur, camDudagi, aynaZ } from './arac-ic-kur.js';

// 1.520 kg, ~175 PS, önden çekiş: 0-100 ~8 sn, 210 km/sa; rahat, uzun yolda sakin süspansiyon
export const MAKAM_SURUS = { maxHiz: 58, ivme: 10.2, fren: 18, donus: 0.97, agirlik: 1520, yerdenYukseklik: 0.16, tekerYaricap: 0.335, aks: 2.805 };

// ---------------------------------------------------------------------------------------------
// Ölçüler (m)
// ---------------------------------------------------------------------------------------------
const ON_AKS = 1.42, ARKA_AKS = -1.385, R_TEKER = 0.335;
const IZ_ON = 0.790, IZ_ARKA = 0.786;
const KEMER = [{ zw: ON_AKS, r: 0.378, xi: 0.57 }, { zw: ARKA_AKS, r: 0.378, xi: 0.60 }];
const Z_ON_KAP = 2.20, RC_ON = 0.15, M_ON = 3.4, YM_ON = 0.56;      // burun → uç z ≈ 2.35
const Z_ARKA_KAP = -2.46, RC_ARKA = 0.10, M_ARKA = 4.0, YM_ARKA = 0.68; // kuyruk → uç z ≈ -2.56
const Z_CAM_ON = 0.88, Z_CAM_ARKA = -1.90;                          // ön cam tabanı, arka cam tabanı
const Z_CAM_UST = -0.02, Z_ARKA_CAM_UST = -1.26;                    // ön cam üstü, arka cam üstü
const TAVAN_CAM = [-0.14, -0.76];                                   // açılır cam tavan (z)
const BOLMELER = [{ z: -0.50, w: 0.085 }, { z: -1.225, w: 0.032 }]; // siyah B direği, arka kapı / kelebek cam ayırıcı
const Z_C = -1.545, EGIM_C = 1.25;                                  // C direği: yan cam üst sınırı arkada alçalır
const GOZ = [0.37, 1.15, -0.36];

// Renkler
const KROM_R = '#dfe2e6', LASTIK_R = '#0f1012', JANT_R = '#1d1f23', JANT_YUZ = '#c4c8cd', KALIPER_R = '#7d8186', SATEN = '#b9bcc0';
const TAVAN_R = '#c6c3bc', DIREK_R = '#b3b0a9', HALI_R = '#1b1917', PLASTIK_R = '#1e1d1c', TORP = '#262525';
const KESTANE = '#6d4229', KESTANE_ORTA = '#5b3521';

// ---------------------------------------------------------------------------------------------
// Gövde profilleri (z → değer; z artan sırada)
// ---------------------------------------------------------------------------------------------
const PR = {
  w: egri([[-2.46, 0.800], [-2.30, 0.846], [-2.05, 0.886], [-1.75, 0.908], [-1.385, 0.917], [-0.90, 0.912], [0.0, 0.908], [0.80, 0.911], [1.42, 0.915], [1.75, 0.900], [1.98, 0.866], [2.12, 0.826], [2.20, 0.792]]),
  yc: egri([[-2.46, 0.690], [-1.90, 0.680], [-1.00, 0.640], [0.0, 0.610], [1.00, 0.595], [1.60, 0.580], [2.20, 0.560]]),
  ybot: egri([[-2.46, 0.270], [-2.20, 0.225], [-1.80, 0.180], [-1.00, 0.162], [1.00, 0.162], [1.80, 0.172], [2.20, 0.200]]),
  ins: egri([[-2.46, 0.120], [-2.20, 0.112], [-1.90, 0.108], [-1.50, 0.092], [-1.00, 0.078], [0.0, 0.074], [0.60, 0.078], [0.88, 0.090], [1.30, 0.104], [1.80, 0.112], [2.20, 0.112]]),
  yb: egri([[-2.46, 0.990], [-2.20, 1.004], [-1.90, 1.004], [-1.50, 0.990], [-1.00, 0.971], [-0.40, 0.952], [0.30, 0.936], [0.88, 0.924], [1.42, 0.884], [1.75, 0.850], [2.00, 0.812], [2.20, 0.768]]),
  al: egri([[-2.46, 0.98], [-2.20, 0.92], [-1.90, 0.70], [-1.65, 0.42], [-1.30, 0.28], [-0.80, 0.22], [0.40, 0.22], [0.72, 0.30], [0.98, 0.50], [1.42, 0.60], [2.20, 0.68]]),
  yt: egri([[-2.46, 1.076], [-2.42, 1.088], [-2.30, 1.084], [-2.05, 1.074], [-1.90, 1.070], [-1.00, 1.040], [0.30, 1.000], [0.88, 0.980], [1.15, 0.957], [1.42, 0.931], [1.75, 0.888], [2.00, 0.842], [2.12, 0.814], [2.20, 0.792]]),
  nl: egri([[-2.46, 6.5], [-1.50, 5.0], [1.50, 5.0], [2.20, 7.5]]),
  lu: egri([[-2.46, 0.10], [-1.90, 0.12], [0.70, 0.16], [1.05, 0.08], [2.20, 0.05]]),
  yk: egri([[-2.46, 0.36], [0.70, 0.42], [1.05, 0.32], [2.20, 0.28]]),
  // kabin
  ycl: egri([[-1.90, 1.070], [-1.80, 1.122], [-1.65, 1.203], [-1.45, 1.302], [-1.30, 1.363], [-1.15, 1.401], [-0.90, 1.437], [-0.50, 1.460], [-0.28, 1.458], [-0.12, 1.443], [0.0, 1.415], [0.15, 1.355], [0.35, 1.259], [0.55, 1.157], [0.74, 1.057], [0.88, 0.980]]),
  ag: egri([[-1.90, 0.62], [-1.65, 0.44], [-1.30, 0.32], [-0.80, 0.26], [0.0, 0.25], [0.50, 0.28], [0.88, 0.36]]),
  xt3: egri([[-1.90, 0.640], [-1.65, 0.600], [-1.30, 0.552], [-0.60, 0.560], [-0.10, 0.590], [0.30, 0.665], [0.88, 0.755]]),
};
// Omuz hattı: yanda kapı kollarının altından geçen keskin kırık (üstü dışa çıkar, hemen altı içe çöker)
const HAT_Y = egri([[-2.46, 0.900], [-1.40, 0.878], [0.0, 0.850], [0.90, 0.829], [1.42, 0.811], [1.80, 0.783], [2.20, 0.742]]);
const hatGuc = (z) => yumusak(2.20, 1.90, z) * (0.5 + 0.5 * yumusak(-2.40, -2.0, z));
const HAT_DIS = 0.0065, HAT_IC = 0.0070;
// Kaput sırtı: ön camın dibinden ızgaranın köşesine yaklaşan iki kırık, arası hafif yüksek
const SIRT_X = egri([[0.88, 0.600], [1.42, 0.560], [2.20, 0.505]]);
const sirtGuc = (z) => yumusak(0.92, 1.18, z) * yumusak(2.24, 2.02, z);

function kesit(z) {
  const w = PR.w(z), ins = PR.ins(z);
  return {
    z, w, yc: PR.yc(z), ybot: PR.ybot(z), xb: w - ins, yb: PR.yb(z), al: PR.al(z), yt: PR.yt(z), nl: PR.nl(z), lu: PR.lu(z), yk: PR.yk(z),
    hy: HAT_Y(z), hg: hatGuc(z), sx: SIRT_X(z), sg: sirtGuc(z), eg: yumusak(1.02, 0.78, z) * yumusak(-0.98, -0.76, z),
  };
}
// Alt süperelips: a = 0 alt orta → a = 1 en geniş nokta (dik teğet); kapı altında yumuşak bir dışa kırık
function altN(k, a) {
  const th = (1 - a) * Math.PI * 0.5, p = 2 / k.nl, y = k.yc - (k.yc - k.ybot) * kuvvet(Math.sin(th), p);
  return [k.w * kuvvet(Math.sin(a * Math.PI * 0.5), p) + (k.eg > 0 ? 0.009 * k.eg * yumusak(0.43, 0.34, y) * yumusak(0.24, 0.30, y) : 0), y];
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
  p[0] += hat(k, p[1]);
  return p;
}
// Üst (kaput / bagaj): a = 0 bel çizgisi (aynı teğet) → a = 1 orta (yatay)
function ustN(k, a) {
  const sa = Math.sin(k.al), ca = Math.cos(k.al), L = k.xb * k.lu;
  const p = bez([k.xb, k.yb], [k.xb - sa * L, k.yb + ca * L], [k.xb * 0.52, k.yt], [0, k.yt], a);
  if (k.sg > 0) p[1] += 0.011 * k.sg * yumusak(k.sx + 0.026, k.sx - 0.026, p[0]);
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
function kabinBeta(z) { return Math.min(yumusak(Z_CAM_ON, Z_CAM_ON - 0.10, z), yumusak(Z_CAM_ARKA, Z_CAM_ARKA + 0.10, z)); }
function kabinN(k, ycl, ag, beta, t) {
  const u = ustN(k, t);
  if (beta <= 0) return u;
  const h = Math.max(0.001, ycl - k.yb), sa = Math.sin(ag), ca = Math.cos(ag);
  const c = bez([k.xb, k.yb], [k.xb - sa * 0.92 * h, k.yb + ca * 0.92 * h], [k.xb * 0.62, ycl], [0, ycl], t);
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
// Tekerlek (merkez orijinde, eksen X, jant yüzü +X): 235/45 R18 lastik, on ince çift kollu iki tonlu alaşım jant, delikli
// fren diski ve gri kaliper. L: 2 ayrıntılı, 1 telefon, 0 sade (trafik)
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
  const W = 0.1175; // yarı lastik genişliği (235 mm)
  const RJ = 0.236; // jant yarıçapı (18")
  const RD = R_TEKER;
  const lp = L === 2
    ? [[RJ + 0.002, -W * 0.92], [0.252, -W * 0.99], [0.288, -W * 1.03], [0.316, -W * 0.98], [0.329, -W * 0.85], [RD, -W * 0.45], [RD, W * 0.45], [0.329, W * 0.85], [0.316, W * 0.98], [0.288, W * 1.03], [0.252, W * 0.99], [RJ + 0.002, W * 0.92]]
    : [[RJ + 0.002, -W * 0.92], [0.288, -W * 1.03], [RD, -W * 0.6], [RD, W * 0.6], [0.288, W * 1.03], [RJ + 0.002, W * 0.92]];
  // profil ters sırada döndürülür: torna x eksenini çevirdiği için düz sırada lastik içten dışa dönük çiziliyor (yanak
  // arka yüz sayılıp atılıyor, lastiğin içi görünüyordu)
  torna(lp.slice().reverse(), LASTIK_R, M.LASTIK);
  // jant dudağı (işlenmiş parlak) + jant içi (koyu) + arka disk
  torna(L === 2 ? [[RJ - 0.012, W * 0.92], [RJ - 0.001, W * 0.96], [RJ + 0.004, W * 0.88], [RJ - 0.004, W * 0.80]] : [[RJ - 0.012, W * 0.92], [RJ + 0.004, W * 0.9], [RJ - 0.004, W * 0.8]], JANT_YUZ, M.JANT);
  torna([[RJ - 0.006, -W * 0.95], [RJ - 0.006, W * 0.80]], '#1e2024', M.JANT_KOYU, [8, 12, 28][L]);
  y.ayar('#17181b', M.JANT_KOYU);
  y.geo(new THREE.CircleGeometry(RJ - 0.006, [8, 12, 28][L]).rotateY(Math.PI / 2).translate(-0.01, 0, 0));
  // fren diski (döner; delikli) + kaliper (sabit, gri, arkada üstte)
  y.ayar('#74777b', M.DISK);
  if (L < 2) y.geo(new THREE.CircleGeometry(0.165, L ? 14 : 8).rotateY(Math.PI / 2).translate(-0.02, 0, 0));
  else {
    y.geo(new THREE.CylinderGeometry(0.165, 0.165, 0.026, 32, 1, false).rotateZ(Math.PI / 2).translate(-0.034, 0, 0));
    y.ayar('#2c2e31', M.DISK);
    y.geo(new THREE.CylinderGeometry(0.085, 0.085, 0.036, 18).rotateZ(Math.PI / 2).translate(-0.02, 0, 0));
    y.ayar('#202124', M.SIYAH);
    for (let i = 0; i < 24; i++) {
      const a = (i / 24) * Math.PI * 2, rr = 0.112 + (i % 3) * 0.018;
      y.geo(new THREE.CircleGeometry(0.0042, 6).rotateY(Math.PI / 2).translate(-0.0215, Math.cos(a) * rr, Math.sin(a) * rr));
    }
  }
  if (L > 0) {
    y.s = 1;
    y.ayar(KALIPER_R, M.KALIPER);
    if (L === 1) y.kutu(-0.05, 0.0, 0.10, 0.175, -0.13, -0.03);
    else {
      y.yKutu(-0.025, 0.128, -0.082, 0.054, 0.066, 0.15, 0.02, 2);
    }
    y.s = 0;
  }
  // on çift ince kol (dar V), çanak: göbekte içte, dudakta dışta; işlenmiş gümüş yüz + koyu antrasit yanlar
  const kolSay = L === 2 ? 10 : 7;
  const x0 = 0.058, x1 = 0.068, x2 = 0.087, d = 0.030;
  for (let i = 0; i < kolSay; i++) {
    const a0 = (i / kolSay) * Math.PI * 2;
    for (const yan of (L === 0 ? [0] : [-1, 1])) {
      const aGobek = a0 + yan * 0.075, aDudak = a0 + yan * 0.118;
      const parca = (ra, rb, aa, ab, xa, xb, wa, wb) => {
        const ca = Math.cos(aa), sa = Math.sin(aa), cb = Math.cos(ab), sb = Math.sin(ab);
        const pa = [xa, ca * ra, sa * ra], pb = [xb, cb * rb, sb * rb];
        const ta = [-sa, ca], tb = [-sb, cb];
        const q = (p, t, w, s, dx) => [p[0] + dx, p[1] + s * w * t[0], p[2] + s * w * t[1]];
        const A1 = q(pa, ta, wa, 1, 0), A2 = q(pa, ta, wa, -1, 0), A3 = q(pa, ta, wa * 0.8, -1, -d), A4 = q(pa, ta, wa * 0.8, 1, -d);
        const B1 = q(pb, tb, wb, 1, 0), B2 = q(pb, tb, wb, -1, 0), B3 = q(pb, tb, wb * 0.8, -1, -d), B4 = q(pb, tb, wb * 0.8, 1, -d);
        y.ayar(JANT_YUZ, [0.32, 0.55]);
        y.dortgen(A2, B2, B1, A1); // yüz dışa (+X) bakar
        if (L > 0) {
          y.ayar(JANT_R, M.JANT_KOYU);
          y.dortgen(A3, B3, B2, A2);
          y.dortgen(A1, B1, B4, A4);
        }
      };
      const g = L === 0 ? 0.022 : L === 1 ? 0.0100 : 0.0088;
      const am = (aGobek + aDudak) / 2;
      if (L === 2) { parca(0.058, 0.16, aGobek, am, x0, x1, g, g * 0.95); parca(0.16, RJ - 0.004, am, aDudak, x1, x2, g * 0.95, g * 0.85); }
      else parca(0.058, RJ - 0.004, aGobek, aDudak, x0, x2, g, g * 0.9);
    }
  }
  // göbek: koyu kapak (logo yok, ince gümüş halka) + 5 bijon
  y.ayar(JANT_R, M.JANT_KOYU);
  y.geo(new THREE.CylinderGeometry(0.062, 0.066, 0.026, [8, 10, 24][L], 1, L < 2).rotateZ(Math.PI / 2).translate(0.054, 0, 0));
  if (L === 2) {
    y.ayar('#101113', M.PARLAK_SIYAH);
    y.geo(new THREE.CylinderGeometry(0.03, 0.03, 0.01, 20).rotateZ(Math.PI / 2).translate(0.069, 0, 0));
    y.ayar(JANT_YUZ, M.KROM);
    y.geo(new THREE.TorusGeometry(0.03, 0.0018, 4, 20).rotateY(Math.PI / 2).translate(0.0745, 0, 0));
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2 + 0.63;
      y.geo(new THREE.CylinderGeometry(0.0075, 0.0075, 0.012, 6).rotateZ(Math.PI / 2).translate(0.066, Math.cos(a) * 0.046, Math.sin(a) * 0.046));
    }
  }
  return y;
}

// ---------------------------------------------------------------------------------------------
// Ana kurucu
// ---------------------------------------------------------------------------------------------
export function makamOlustur(sec = {}, bilgi = null) {
  const mobil = !!sec.mobil;
  const sade = sec.ic === false;
  const L = sade ? (mobil ? 0 : 1) : (mobil ? 1 : 2); // ayrıntı düzeyi
  const az = L < 2;
  const renk = sec.renk ?? bilgi?.varsayilanRenk ?? '#0f3322';
  const plakaYazi = sec.plaka ?? bilgi?.varsayilanPlaka ?? '04 MS 004';
  const plakaMalz = typeof sec.plakaMalzemesi === 'function' ? sec.plakaMalzemesi : plakaYedekMalzeme;

  const grup = new THREE.Group();
  grup.rotation.order = 'YXZ';
  grup.name = 'makam';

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
    satirlar.push({ kap: 'on', ...kapak(1 - i / capSay, M_ON, 0.46, Z_ON_KAP, RC_ON) });
  }
  {
    const zs = [];
    let z = Z_ON_KAP;
    const carpan = [3.4, 2.4, 1][L];
    const adim = (zz) => {
      const yak = Math.min(Math.abs(zz - ON_AKS), Math.abs(zz - ARKA_AKS));
      return (yak < 0.48 ? 0.05 : 0.085) * carpan;
    };
    while (z > Z_ARKA_KAP + 1e-6) { zs.push(z); z -= adim(z); }
    zs.push(Z_ARKA_KAP);
    for (const tam of [Z_CAM_ON, Z_CAM_ARKA]) {
      let en = 0; for (let i = 1; i < zs.length; i++) if (Math.abs(zs[i] - tam) < Math.abs(zs[en] - tam)) en = i;
      zs[en] = tam;
    }
    for (const zz of zs) satirlar.push({ kap: null, k: 1, z: zz });
  }
  for (let i = 1; i <= capSay; i++) {
    satirlar.push({ kap: 'arka', ...kapak(i / capSay, M_ARKA, 0.37, Z_ARKA_KAP, -RC_ARKA) });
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
  // Ön yüz: üst kısım (far, ızgara, kaput kenarı) geriye yatar, tampon öne çıkar, dudak içe döner. Arka: bagaj yüzü öne yatar, tampon taşar
  {
    const zUc = Z_ON_KAP + RC_ON, zKuy = Z_ARKA_KAP - RC_ARKA;
    for (let q = 0; q < satir * sutun; q++) {
      const y = pos[q * 3 + 1], z = pos[q * 3 + 2];
      if (z > 1.95) pos[q * 3 + 2] = z - yumusak(1.95, zUc, z) * (0.26 * Math.max(0, y - 0.60) + 0.30 * Math.max(0, 0.32 - y));
      else if (z < -2.20) pos[q * 3 + 2] = z + yumusak(-2.20, zKuy, z) * (0.13 * Math.max(0, y - 0.68) + 0.30 * Math.max(0, 0.34 - y) - 0.014 * yumusak(0.705, 0.660, y) * yumusak(0.36, 0.50, y));
    }
  }
  const hucreler = [];
  const govdeTris = [];
  for (let i = 0; i < satir - 1; i++) {
    const zm = (satirlar[i].z + satirlar[i + 1].z) * 0.5;
    const kabinde = !satirlar[i].kap && !satirlar[i + 1].kap && zm < Z_CAM_ON && zm > Z_CAM_ARKA;
    for (let j = 0; j < sutun - 1; j++) {
      const ustBant = j < Nt || j >= sutun - 1 - Nt;
      if (kabinde && ustBant) continue;
      const vv = [i * sutun + j, i * sutun + j + 1, (i + 1) * sutun + j, (i + 1) * sutun + j + 1];
      const f = vv.map((q) => itildi[q]);
      if (f.includes(1) && f.includes(-1)) continue;
      if (f.every((q) => q !== 0)) {
        let en = 0;
        for (let a = 0; a < 4; a++) for (let b = a + 1; b < 4; b++) en = Math.max(en, Math.hypot(pos[vv[a] * 3 + 1] - pos[vv[b] * 3 + 1], pos[vv[a] * 3 + 2] - pos[vv[b] * 3 + 2]));
        if (en > 0.09 * (L === 2 ? 1 : 2.2)) continue;
      }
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
    const esik = Math.max(PR.ybot(Math.max(Z_ARKA_KAP, Math.min(Z_ON_KAP, zz))) + 0.022, s.kap === 'on' ? 0.236 : 0, s.kap === 'arka' ? 0.312 : zz < -2.2 ? 0.27 : 0);
    if (ym < esik) { ayr.ayar('#111214', M.DOKULU); hucreYaz(ayr, pos, nor, sutun, i, j, ters); }
    else hucreYaz(boya, pos, nor, sutun, i, j, ters);
    const v00 = i * sutun + j, v01 = v00 + 1, v10 = v00 + sutun, v11 = v10 + 1;
    govdeTris.push(v00, v10, v11, v00, v11, v01);
  }
  const onYuz = yuzHaritasi(pos, nor, govdeTris, true, Z_ON_KAP - 0.35, Z_ON_KAP);
  const arkaYuz = yuzHaritasi(pos, nor, govdeTris, false, Z_ARKA_KAP + 0.30, Z_ARKA_KAP);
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
  const onIsin = isinKur((a, b, c) => Math.max(a, b, c) > 1.50);
  const arkaIsin = isinKur((a, b, c) => Math.min(a, b, c) < -1.80);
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
  // Ön ve arka bölme (gövde boşluğundan kabin içi görünmesin): torpido önü ve bagaj kapağı iç yüzü.
  // Gövde kesitine uyar: altta köşesi eşikten sarkmaz, üstte bombeli bagaj kapağıyla arasında yarık kalmaz.
  {
    const bolme = (z, y0, renk, malz, bombe) => {
      const k = kesit(z), ys = k.yb - 0.01, n = [3, 5, 10][L], alt = Math.max(y0, PR.ybot(z) + 0.012), Y = [], X = [];
      for (let i = 0; i <= n; i++) { const y = alt + (ys - alt) * (i / n) ** 1.8; Y.push(y); X.push(Math.min(k.xb + 0.02, yanNokta(z, y) - 0.014)); } // alt köşede sık
      ayr.ayar(renk, malz);
      for (let i = 0; i < n; i++) ayr.dortgen([-X[i], Y[i], z], [X[i], Y[i], z], [X[i + 1], Y[i + 1], z], [-X[i + 1], Y[i + 1], z], [0, 0, 1]);
      if (!bombe) return;
      const m = [6, 10, 24][L], xk = k.xb - 0.004, ust = (x) => ustNokta(z, Math.abs(x)) - (az ? 0.003 : 0.0015);
      for (let i = 0; i < m; i++) { const a = -xk + 2 * xk * i / m, c = -xk + 2 * xk * (i + 1) / m; ayr.dortgen([a, ys - 0.002, z], [c, ys - 0.002, z], [c, ust(c), z], [a, ust(a), z], [0, 0, 1]); }
    };
    bolme(Z_CAM_ON + 0.02, 0.17, '#08090a', M.SIYAH, false);
    bolme(Z_CAM_ARKA - 0.025, 0.20, '#2a2c2f', M.PLASTIK, true);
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
    const isaretler = [Z_CAM_UST, Z_ARKA_CAM_UST, ...TAVAN_CAM];
    for (const b of BOLMELER) isaretler.push(b.z + b.w / 2, b.z - b.w / 2);
    for (const tam of isaretler) {
      let en = 1; for (let i = 1; i < zs.length - 1; i++) if (Math.abs(zs[i] - tam) < Math.abs(zs[en] - tam)) en = i;
      if (Math.abs(zs[en] - tam) < adim * 0.3) zs[en] = tam; else zs.push(tam);
    }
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
        else if (zm > Z_ARKA_CAM_UST) tur = zm < TAVAN_CAM[0] && zm > TAVAN_CAM[1] && jj >= ustIlk + [1, 1, 2][L] ? 'tavan_cam' : 'boya';
        else tur = 'cam_arka';
      }
      if (tur === 'cam_on' || tur === 'cam_arka') {
        // siyah seramik kenar (frit): camın kenar sütunu ve uç sıraları
        const on = tur === 'cam_on';
        const kenar = (!on && jj === ustIlk) || (on ? (zs[i] > Z_CAM_ON - 0.05 || zs[i + 1] < Z_CAM_UST + 0.035) : (zs[i] > Z_ARKA_CAM_UST - 0.03 || zs[i + 1] < Z_CAM_ARKA + 0.04));
        camHucre(i, j, L === 2 && kenar ? FRIT : on ? CAM_ON : CAM_ARKA);
      } else if (tur === 'cam_yan') camHucre(i, j, CAM_YAN);
      else if (tur === 'cam_yan_arka') camHucre(i, j, CAM_KOYU);
      else if (tur === 'boya') hucreYaz(boya, kp, kn, ks, i, j, kters);
      else if (tur === 'tavan_cam') { ayr.ayar('#07080a', M.LENS); hucreYaz(ayr, kp, kn, ks, i, j, kters, 0.0015); } // açılır cam tavan (koyu)
      else if (tur === 'bel') { ayr.ayar(KROM_R, M.KROM); hucreYaz(ayr, kp, kn, ks, i, j, kters, 0.0015); }
      else if (tur === 'cerceve') { ayr.ayar(KROM_R, M.KROM); hucreYaz(ayr, kp, kn, ks, i, j, kters, 0.0012); }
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
      for (let q = 0; q <= n; q++) { const x = -0.74 + 1.48 * q / n; const r = ustYuzey(Z_CAM_ON + 0.035, x); P.push(r.p); N.push(r.n); }
      ayr.ayar('#0d0e10', M.DOKULU);
      ayr.serit(P, N, 0.07, 0.0025);
      if (L > 0) {
        ayr.ayar('#141517', M.SIYAH);
        for (const [x0, x1] of [[0.58, -0.04], [-0.08, -0.66]]) {
          const a = ustYuzey(Z_CAM_ON + 0.02, x0), b = ustYuzey(Z_CAM_ON + 0.035, x1);
          ayr.boru([a.p[0], a.p[1] + 0.012, a.p[2] - 0.01], [b.p[0], b.p[1] + 0.02, b.p[2] - 0.035], 0.006, 5);
        }
      }
    }
    // cam tavanın çevre fitili, üçüncü stop (arka camın üstünde), köpekbalığı anteni
    {
      const f = (z, x) => { const k = kesit(z), yc_ = PR.ycl(z), ag = PR.ag(z), bt = kabinBeta(z), F = (t) => kabinN(k, yc_, ag, bt, t); const t = bul((q) => F(q)[0], Math.abs(x), false), p = F(t); return [Math.sign(x) * p[0], p[1], z]; };
      const nz = (z) => { const e = 0.02, L_ = Math.hypot(PR.ycl(z + e) - PR.ycl(z - e), 2 * e); return [0, 2 * e / L_, -(PR.ycl(z + e) - PR.ycl(z - e)) / L_]; };
      if (L > 0) {
        const n = [0, 4, 12][L], z3 = Z_ARKA_CAM_UST - 0.045, P = [], N = [];
        for (let q = 0; q <= n; q++) { P.push(f(z3, -0.13 + 0.26 * q / n || 1e-5)); N.push(nz(z3)); }
        ayr.ayar('#0b0c0d', M.PARLAK_SIYAH); ayr.serit(P, N, 0.026, 0.002, az ? 0 : 0.004);
        ayr.ayar('#ff2228', M.LED, K.STOP); ayr.serit(P, N, 0.009, 0.0072);
        // köpekbalığı yüzgeci: gövde renginde; önde ince ve alçak, arkaya doğru yükselir, arkası dik iner
        const zO = -1.03, bo = 0.165, na = az ? 5 : 12, ne = az ? 4 : 10, F = [];
        for (let i = 0; i <= na; i++) { const u = i / na, z = zO - bo * u, hy = 0.056 * Math.pow(Math.sin(Math.min(1, u * 1.18) * Math.PI * 0.5), 1.7) * (1 - yumusak(0.86, 1, u)), en = 0.030 * Math.pow(Math.sin(Math.min(1, u * 1.5) * Math.PI * 0.5), 0.7) * (1 - 0.5 * yumusak(0.7, 1, u)); F.push(Array.from({ length: ne + 1 }, (_, j) => { const v = -1 + 2 * j / ne; return [v * en, PR.ycl(z) - 0.004 + (hy + 0.004) * Math.pow(1 - Math.abs(v), 0.62), z]; })); }
        for (let i = 0; i < na; i++) for (let j = 0; j < ne; j++) boya.dortgen(F[i][j], F[i][j + 1], F[i + 1][j + 1], F[i + 1][j]);
      }
    }
  }

  // ============================ 3) YAN AYRINTILAR ============================
  // Kapı birleşim çizgileri (ön kapı, B direği altı, arka kapı + kemer çevresi, eşik), tampon birleşimleri, kollar, yakıt kapağı
  {
    ayr.ayar('#07080a', M.SIYAH);
    const g = 0.0042, c = [0.5, 0.7, 1][L];
    const ybAt = (z) => PR.yb(z) - 0.004;
    if (L > 0) {
      const yAlt = 0.232;
      yolYan(ayr, [[0.80, ybAt(0.80)], [0.835, 0.62], [0.865, 0.36], [0.865, yAlt]], c, g, 0.0012); // ön kapı ön kenarı
      yolYan(ayr, [[-0.50, ybAt(-0.50)], [-0.49, yAlt]], c, g, 0.0012);                            // ön / arka kapı arası
      const yay = [[-1.27, ybAt(-1.27)], [-1.275, 0.80]];
      for (let q = 1; q <= 10; q++) { const f = 0.25 + (1.72 - 0.25) * q / 10; yay.push([ARKA_AKS + 0.43 * Math.sin(f), R_TEKER + 0.43 * Math.cos(f)]); }
      yay.push([-0.952, yAlt]);
      yolYan(ayr, yay, c, g, 0.0012);                                                              // arka kapı arka kenarı, kemer çevresi
      yolYan(ayr, [[0.865, yAlt], [-0.952, yAlt]], c, g, 0.0012);                                  // kapı altları
      yolYan(ayr, [[1.86, 0.672], [1.76, 0.60]], c, g, 0.0012);                                    // ön tampon / çamurluk
      yolYan(ayr, [[-1.745, 0.565], [-1.80, 0.625], [-2.02, 0.668], [-2.34, 0.674]], c, g, 0.0012); // arka tampon / çamurluk
    }
    // kapı kolları: omuz hattının hemen üstünde, gövde renginde çekme kolu + koyu oyuk + ince krom çizgi
    for (const [za, zb] of [[-0.215, -0.375], [-1.015, -1.165]]) {
      const yk = HAT_Y((za + zb) / 2) + 0.030, nk = L === 2 ? 8 : 2;
      ayr.ayar('#08090a', M.SIYAH);
      seritYan(ayr, (u, sag) => yanYuzey(za + (zb - za) * u, yk, sag), nk, 0.034, 0.0012);
      seritYan(boya, (u, sag) => yanYuzey(za + 0.004 + (zb - za - 0.008) * u, yk + 0.003, sag), nk, 0.023, 0.003, az ? 0 : 0.015);
      if (L === 2) { ayr.ayar(KROM_R, M.KROM); seritYan(ayr, (u, sag) => yanYuzey(za + 0.006 + (zb - za - 0.012) * u, yk + 0.003, sag), nk, 0.004, 0.0172, 0.001); }
    }
    // yakıt kapağı (sağ arka çamurluk)
    if (L === 2) {
      const zc = -1.86, yc = 0.785, rr = 0.062;
      const P = [], N = [];
      for (let q = 0; q <= 28; q++) {
        const a = (q / 28) * Math.PI * 2, ca = Math.cos(a), sa = Math.sin(a);
        const e = Math.pow(Math.abs(ca), 0.4) * Math.sign(ca), f = Math.pow(Math.abs(sa), 0.4) * Math.sign(sa);
        const sY = yanYuzey(zc + e * rr, yc + f * rr * 0.92, true); P.push(sY.p); N.push(sY.n);
      }
      ayr.serit(P, N, 0.0035, 0.0012);
    }
    // marşpiyel: kapı altında ince krom çizgi, altında koyu eşik
    ayr.ayar('#131416', M.DOKULU);
    seritYan(ayr, (u, sag) => yanYuzey(0.96 - 1.86 * u, 0.212, sag), [3, 6, 20][L], 0.030, 0.002, az ? 0 : 0.003);
  }
  // Kaput birleşim çizgileri (çamurluk tepesi boyunca) + bagaj kapağının üst kenarları
  if (L > 0) {
    ayr.ayar('#08090a', M.SIYAH);
    for (const s of [1, -1]) {
      const n = [0, 8, 24][L];
      for (const [z0, z1, ic_] of [[Z_CAM_ON + 0.05, 2.17, 0.030], [Z_CAM_ARKA - 0.035, -2.44, 0.036]]) {
        const P = [], N = [];
        for (let q = 0; q <= n; q++) { const z = z0 + (z1 - z0) * (q / n), r = ustYuzey(z, (kesit(z).xb - ic_) * s); P.push(r.p); N.push(r.n); }
        ayr.serit(P, N, 0.004, 0.0012);
      }
    }
    { const P = [], N = [], n = [0, 6, 16][L], zb = Z_CAM_ARKA - 0.035, xk = kesit(zb).xb - 0.036; for (let q = 0; q <= n; q++) { const r = ustYuzey(zb, -xk + 2 * xk * q / n); P.push(r.p); N.push(r.n); } ayr.serit(P, N, 0.005, 0.0012); } // bagaj kapağı / arka cam
    if (L === 2) for (const s of [1, -1]) { // yıkama memeleri
      const r = ustYuzey(Z_CAM_ON + 0.12, 0.28 * s);
      ayr.ayar('#101113', M.PARLAK_SIYAH);
      ayr.yKutu(r.p[0], r.p[1] + 0.003, r.p[2], 0.022, 0.010, 0.026, 0.004, 1);
    }
  }
  // Yan aynalar (arac-ic-kur.js): parlak siyah kabuk, sürücüye ayarlı cam, sinyal şeridi; kabinde gerçek görüntü verir
  const yanAynalar = [];
  for (const s of [1, -1]) {
    const zC = aynaZ(GOZ, kesit(0.5).xb + 0.103), zA = zC + 0.12, k = kesit(zA), bx = k.xb, by = k.yb;
    ayr.ayar('#0d0e10', M.PARLAK_SIYAH); ayr.yKutu(s * (bx + 0.004), by + 0.016, zA + 0.01, 0.028, 0.034, 0.11, 0.010, 2);
    yanAynalar.push(yanAynaKur({ boya, ayr, s, c: [s * (bx + 0.103), by + 0.080, zC], kok: [s * (bx + 0.010), by + 0.022, zA + 0.01], goz: GOZ, w: 0.176, h: 0.102, az, kabuk: ['#0b0c0e', M.PARLAK_SIYAH] }));
  }

  // ============================ 4) ÖN YÜZ (farlar, ızgaralar, sis farları) ============================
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
  const OC = { cx: 0.22, cz: 1.50 };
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
  // Kaput–ön yüz birleşim çizgisi: ızgaranın ve farların hemen üstünde, köşeden kaput kenarına döner
  if (L > 0) {
    const n = [0, 8, 20][L], orta = [];
    for (let q = 0; q <= n; q++) orta.push([-0.60 + 1.20 * q / n, 0.7845]);
    const [Po, No] = yuzYol(onYuz, orta);
    ayr.ayar('#07080a', M.SIYAH);
    ayr.serit(Po, No, 0.0045, 0.0015);
  }
  // Izgara ölçüleri: üstte geniş, altta dar yamuk; farlar ızgaranın yanına bitişir
  const gy0 = 0.592, gy1 = 0.772, gxUst = 0.590, gxAlt = 0.500;
  const gX = (yy) => karis(gxAlt, gxUst, (yy - gy0) / (gy1 - gy0));
  // Farlar: ızgaranın kenarından başlayıp köşeyi dolaşan LED farlar; koyu iç gövde, iki yuvarlak projektör ve krom yuvaları,
  // alt kenarda kalın, iç uçta yukarı kıvrılan gündüz ışığı, dış uçta sinyal, şeffaf kapak
  const farNoktalari = [];
  const F0 = fiX(gxUst + 0.012, 0.735), F1 = 1.255;
  const fO = (fi) => Math.min(1, Math.max(0, (fi - F0) / (F1 - F0)));
  const fUst = (fi) => 0.7735 + 0.010 * Math.sin(Math.min(1, fO(fi) * 1.25) * Math.PI * 0.5) - 0.012 * yumusak(0.80, 1, fO(fi));
  const fAlt = (fi) => 0.6540 + 0.054 * Math.pow(fO(fi), 1.35) + 0.026 * yumusak(0.90, 1, fO(fi));
  const fY = (fi, v) => karis(fAlt(fi), fUst(fi), v), fF = (o) => karis(F0, F1, o);
  {
    const nu = [5, 14, 30][L], nv = [1, 4, 8][L];
    for (const s of [1, -1]) {
      onYama(s, F0, F1, fAlt, fUst, 0, 1, nu, nv, 0.0045, '#0b0d0f', M.PARLAK_SIYAH);
      if (L > 0) {
        onYama(s, fF(0.05), fF(0.66), fAlt, fUst, 0.34, 0.86, az ? 3 : 14, az ? 1 : 3, 0.0054, '#3a3f46', M.REFLEKTOR);          // krom yuva
        onYama(s, fF(0.275), fF(0.335), fAlt, fUst, 0.30, 0.90, 1, 2, 0.0062, '#101215', M.PARLAK_SIYAH);               // iki modülün arası
      }
      let pr = null;
      for (const [o, r0] of [[0.165, 0.0235], [0.470, 0.0235]]) {
        const h = onN(fF(o), fY(fF(o), 0.60), s);
        if (!h) continue;
        pr ??= h;
        const p = new THREE.Vector3(...h.p), n = new THREE.Vector3(...h.n);
        const mt = new THREE.Matrix4().compose(p.clone().addScaledVector(n, 0.0066 + PAY + PAY_UST + (az ? 0.003 : 0)), new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), n), new THREE.Vector3(1, 1, 1));
        const nk = az ? 8 : 24;
        if (L === 2) { ayr.ayar('#d3d8dd', M.REFLEKTOR); ayr.geo(new THREE.RingGeometry(r0, r0 + 0.0045, nk).translate(0, 0, 0.0010), mt); ayr.ayar('#0a0b0d', M.PARLAK_SIYAH); ayr.geo(new THREE.CircleGeometry(r0, nk).translate(0, 0, 0.0006), mt); }
        ayr.ayar('#e8f0fa', M.LENS, K.FAR);
        ayr.geo(new THREE.CircleGeometry(L === 2 ? r0 * 0.80 : r0, nk).translate(0, 0, 0.0018), mt);
      }
      // gündüz ışığı: iç uçta yukarıdan iner, alt kenar boyunca dış uca kadar uzanır
      const nL = [3, 8, 26][L], yol = [0.90, 0.76, 0.62, 0.48, 0.34, 0.20].filter((_, i) => !az || i % 2 === 0 || i === 5).map((v) => [fF(0.022), fY(fF(0.022), v)]);
      for (let q = 1; q <= nL; q++) { const o = 0.028 + (0.93 - 0.028) * q / nL; yol.push([fF(o), fY(fF(o), 0.135 + 0.08 * yumusak(0.6, 1, o))]); }
      ayr.ayar('#f2f7ff', M.LED, K.GUNDUZ);
      onSerit(ayr, s, yol, 0.0095, 0.0068, 0.001);
      onYama(s, fF(0.70), fF(0.93), fAlt, fUst, 0.46, 0.68, az ? 2 : 8, 1, 0.0066, '#ff9a24', M.LED, s > 0 ? K.SOL : K.SAG); // sinyal
      if (L === 2) onYama(s, F0, F1, fAlt, fUst, 0, 1, 26, 6, 0.013, null, null, K.YOK, [0.80, 0.86, 0.92, 0.05]);           // şeffaf kapak
      if (pr) farNoktalari.push({ x: pr.p[0], y: pr.p[1], z: pr.p[2] + 0.02 });
    }
  }
  // Izgara: koyu zemin, yatay krom çıtalar; tabandaki kalın krom çıta farların altından köşeye kadar kanat gibi uzanır (amblem yok)
  {
    ayr.ayar('#060708', M.DOKULU);
    yuzeyIzgara(ayr, onYuz, 0, 0, gy0, gy1, [5, 16, 28][L], [2, 5, 8][L], 0.0035, (yy) => [-gX(yy), gX(yy)]);
    const n = [3, 10, 30][L], cita = (yy, gen, ofs, kal, icte = 0.004) => { const h = gX(yy) - icte, pts = []; for (let q = 0; q <= n; q++) pts.push([-h + 2 * h * q / n, yy]); yuzSerit(ayr, onYuz, pts, gen, ofs, kal); };
    ayr.ayar(KROM_R, M.KROM);
    for (const yy of L === 2 ? [0.629, 0.664, 0.699, 0.734] : L === 1 ? [0.64, 0.685, 0.73] : [0.66, 0.715]) cita(yy, az ? 0.010 : 0.0085, 0.0045, az ? 0 : 0.009);
    if (L === 2) { ayr.ayar('#1c1e22', M.PARLAK_SIYAH); for (const yy of [0.6115, 0.6465, 0.6815, 0.7165, 0.7515]) cita(yy, 0.004, 0.0035, 0.004); }
    ayr.ayar(KROM_R, M.KROM);
    cita(gy1 - 0.004, 0.013, 0.0045, az ? 0 : 0.010, -0.002);                                                              // üst çıta
    const kanatO = [0, 0.10, 0.22, 0.36, 0.50, 0.64, 0.78, 0.90, 1.0];
    const taban = []; for (let q = 0; q <= n; q++) taban.push([-gxAlt + 2 * gxAlt * q / n, gy0 - 0.002]);
    yuzSerit(ayr, onYuz, taban, 0.024, 0.0045, az ? 0 : 0.012);                                                             // taban çıtası
    const fA = fiX(gxAlt - 0.004, gy0);
    for (const s of [1, -1]) {
      const yol = [[fA, gy0 - 0.002]];
      const f1 = fF(0.055); yol.push([karis(fA, f1, 0.35), karis(gy0 - 0.002, fAlt(f1) - 0.013, 0.30)], [karis(fA, f1, 0.70), karis(gy0 - 0.002, fAlt(f1) - 0.013, 0.72)]);
      for (const o of az ? kanatO.filter((_, i) => i % 2 === 0) : kanatO) { const fi = fF(0.055 + 0.90 * o); yol.push([fi, fAlt(fi) - 0.013]); }
      // kanat dışa doğru düzgün incelir
      const P = [], N = []; for (let q = 0; q < yol.length - 1; q++) for (let u = 0; u < (az ? 1 : 3); u++) { const e = az ? 1 : 3, h = onN(karis(yol[q][0], yol[q + 1][0], u / e), karis(yol[q][1], yol[q + 1][1], u / e), s); if (h) { P.push(h.p); N.push(h.n); } }
      { const h = onN(...yol[yol.length - 1], s); if (h) { P.push(h.p); N.push(h.n); } }
      incelenSerit(ayr, P, N, 0.024, 0.009, 0.0045 + PAY + PAY_UST, az ? 0.004 : 0.010);
      // ızgaranın yan kromu
      if (L > 0) { const P = []; for (let q = 0; q <= 6; q++) { const yy = karis(gy0 + 0.008, gy1 - 0.004, q / 6); P.push([s * (gX(yy) + 0.001), yy]); } yuzSerit(ayr, onYuz, P, 0.009, 0.0045, az ? 0 : 0.008); }
    }
  }
  // Alt hava girişi: ortada geniş koyu bant, içinde ince yatay çıtalar; altta saten dudak
  {
    const yA = 0.285, yB = 0.418, sinir = (yy) => { const h = 0.560 - (yy - yA) * 0.42; return [-h, h]; };
    ayr.ayar('#060707', M.DOKULU);
    yuzeyIzgara(ayr, onYuz, 0, 0, yA, yB, [4, 14, 24][L], [1, 4, 6][L], 0.0035, sinir);
    const n = [3, 8, 24][L];
    if (L > 0) {
      ayr.ayar('#1b1d21', M.PARLAK_SIYAH);
      for (const yy of L === 2 ? [0.306, 0.328, 0.350, 0.372, 0.394] : [0.32, 0.365]) { const h = sinir(yy)[1] - 0.012, pts = []; for (let q = 0; q <= n; q++) pts.push([-h + 2 * h * q / n, yy]); yuzSerit(ayr, onYuz, pts, 0.0055, 0.004, az ? 0 : 0.006); }
    }
    if (L === 2) { // çevre dudağı
      const kose = [[-sinir(yB)[1], yB], [sinir(yB)[1], yB], [sinir(yA)[1], yA], [-sinir(yA)[1], yA], [-sinir(yB)[1], yB]], yol = [];
      for (let q = 0; q < kose.length - 1; q++) for (let u = 0; u < 12; u++) yol.push([karis(kose[q][0], kose[q + 1][0], u / 12), karis(kose[q][1], kose[q + 1][1], u / 12)]);
      yol.push(kose[0]); ayr.ayar('#0d0e10', M.PARLAK_SIYAH); yuzSerit(ayr, onYuz, yol, 0.008, 0.005, 0.004);
    }
    ayr.ayar(SATEN, M.SATEN);
    { const pts = []; for (let q = 0; q <= n; q++) pts.push([-0.53 + 1.06 * q / n, 0.268]); yuzSerit(ayr, onYuz, pts, 0.011, 0.0045, az ? 0 : 0.005); }
  }
  // Tampon köşeleri: içeriden dışa daralan koyu yuva, içinde üç yatay çıta, altında krom çizgi
  {
    const G0 = fiX(0.600, 0.40), G1 = 1.10, gO = (fi) => (fi - G0) / (G1 - G0);
    const gUst = (fi) => 0.470 - 0.020 * gO(fi), gAlt = (fi) => 0.312 + 0.070 * Math.pow(Math.max(0, gO(fi)), 1.3);
    for (const s of [1, -1]) {
      onYama(s, G0, G1, gAlt, gUst, 0, 1, [4, 14, 24][L], [1, 4, 8][L], 0.0045, '#060707', M.DOKULU);
      if (L === 0) continue;
      const nB = [0, 6, 20][L], cizgi = (v, f0 = 0.02, f1 = 0.96) => { const r = []; for (let q = 0; q <= nB; q++) { const fi = karis(G0, G1, karis(f0, f1, q / nB)); r.push([fi, karis(gAlt(fi), gUst(fi), v)]); } return r; };
      ayr.ayar('#1b1d21', M.PARLAK_SIYAH);
      for (const v of L === 2 ? [0.26, 0.50, 0.74] : [0.5]) onSerit(ayr, s, cizgi(v), 0.007, 0.0060, az ? 0 : 0.007);
      ayr.ayar('#0d0e10', M.PARLAK_SIYAH);
      onSerit(ayr, s, cizgi(1, 0, 1), 0.007, 0.0055, az ? 0 : 0.005);
      ayr.ayar(KROM_R, M.KROM);
      onSerit(ayr, s, cizgi(0, 0, 0.98), 0.0085, 0.0055, az ? 0 : 0.006);
    }
  }

  // ============================ 5) ARKA YÜZ (stoplar, bagaj kapağı, tampon, egzoz) ============================
  const stopNoktalari = [];
  {
    // Stoplar: yatay, arka yüzden köşeyi dolaşıp yana sarılan; koyu kırmızı gövde, iç içe iki C biçimli LED çizgi, altta sinyal ve
    // geri vites, şeffaf kapak. Bagaj kapağı çizgisi stopu ikiye böler.
    const AC = { cx: 0.30, cz: -1.95 };
    const arN = (fi, yy, s, ofs = 0) => isinNokta(arkaIsin, AC.cx, AC.cz, -1, fi, yy, s, ofs);
    const arFi = (x, yy) => { let lo = 0, hi = 1.3; for (let q = 0; q < 24; q++) { const m = (lo + hi) / 2, h = arN(m, yy, 1); if (h && h.p[0] < x) lo = m; else hi = m; } return (lo + hi) / 2; };
    const S0 = arFi(0.385, 0.87), S1 = 1.17, sO = (fi) => Math.min(1, Math.max(0, (fi - S0) / (S1 - S0)));
    const sUst = (fi) => 0.930 + 0.012 * sO(fi) - 0.016 * yumusak(0.88, 1, sO(fi));
    const sAlt = (fi) => 0.806 + 0.030 * sO(fi) * sO(fi) + 0.034 * yumusak(0.80, 1, sO(fi));
    const arYama = (s, f0, f1, alt, ust, v0, v1, nu, nv, ofs, renkY, m, kanal = K.YOK, camR = null) => isinYama(ayr, arkaIsin, AC.cx, AC.cz, -1, s, f0, f1, alt, ust, v0, v1, nu, nv, ofs, renkY, m, kanal, camR);
    const arSerit = (s, yol, gen, ofs, kal = 0) => isinSerit(ayr, arkaIsin, AC.cx, AC.cz, -1, s, yol, gen, ofs, kal);
    const fS = (o) => karis(S0, S1, o), vY = (fi, v) => karis(sAlt(fi), sUst(fi), v);
    const fBol = arFi(0.640, 0.87); // bagaj kapağı / çamurluk ayrımı
    for (const s of [1, -1]) {
      const nu = [5, 14, 28][L], nv = [1, 4, 7][L], nC = [3, 9, 16][L];
      arYama(s, S0, S1, sAlt, sUst, 0, 1, nu, nv, 0.0045, '#3a060b', M.LENS, K.STOP);
      const hat_ = (o0, o1, v) => { const r = []; for (let q = 0; q <= nC; q++) { const fi = fS(karis(o0, o1, q / nC)); r.push([fi, vY(fi, v)]); } return r; };
      ayr.ayar('#ff2228', M.LED, K.STOP);
      const oB = (fBol - S0) / (S1 - S0);
      for (const [o0, o1, v0, v1] of L === 2 ? [[0.035, oB - 0.03, 0.40, 0.88], [oB + 0.03, 0.93, 0.40, 0.88], [oB + 0.09, 0.86, 0.54, 0.74]] : [[0.035, 0.93, 0.42, 0.86]]) {
        arSerit(s, hat_(o0, o1, v1), 0.0070, 0.0068, 0.001); arSerit(s, hat_(o0, o1, v0), 0.0070, 0.0068, 0.001);
        arSerit(s, [[fS(o0), vY(fS(o0), v0)], [fS(o0), vY(fS(o0), (v0 + v1) / 2)], [fS(o0), vY(fS(o0), v1)]], 0.0070, 0.0068, 0.001);
      }
      arYama(s, fS(oB + 0.03), fS(0.84), sAlt, sUst, 0.10, 0.26, az ? 2 : 6, 1, 0.0066, '#ff9a24', M.LED, s > 0 ? K.SOL : K.SAG); // sinyal
      arYama(s, fS(0.05), fS(oB - 0.04), sAlt, sUst, 0.10, 0.26, az ? 1 : 4, 1, 0.0066, '#f2f2ee', M.LED, K.GERI);                 // geri vites
      if (L === 2) arYama(s, S0, S1, sAlt, sUst, 0, 1, 24, 5, 0.013, null, null, K.YOK, [0.6, 0.3, 0.32, 0.10]);                  // şeffaf kapak
      const h = arN(fS(0.5), vY(fS(0.5), 0.5), s);
      stopNoktalari.push(h ? { x: h.p[0], y: h.p[1], z: h.p[2] - 0.02 } : { x: s * 0.68, y: 0.87, z: Z_ARKA_KAP - 0.08 });
      if (L > 0) { // bagaj kapağının yan çizgisi: bagaj üstünden stopun içinden tampona
        ayr.ayar('#07080a', M.SIYAH);
        const yol = []; for (let q = 0; q <= 12; q++) { const yy = karis(0.985, 0.690, q / 12), x = 0.640 + 0.055 * yumusak(0.93, 0.985, yy) - 0.05 * yumusak(0.80, 0.69, yy); yol.push([arFi(x, yy), yy]); }
        arSerit(s, yol, 0.0045, 0.0080);
      }
    }
    if (L > 0) {
      ayr.ayar('#07080a', M.SIYAH);
      const cizgi = (h, yy, n = 16) => { const p = []; for (let q = 0; q <= n; q++) p.push([-h + 2 * h * q / n, yy]); return p; };
      yuzSerit(ayr, arkaYuz, cizgi(0.70, 0.676), 0.0045, 0.0015);          // bagaj kapağı / tampon
      ayr.ayar(KROM_R, M.KROM);
      yuzSerit(ayr, arkaYuz, cizgi(0.372, 0.812, az ? 6 : 18), 0.013, 0.004, az ? 0 : 0.008); // iki stop arasında ince krom çıta
      ayr.ayar('#0a0b0c', M.DOKULU);
      yuzeyIzgara(ayr, arkaYuz, -0.285, 0.285, 0.685, 0.800, az ? 4 : 12, 2, 0.0022); // plaka yuvası
    }
    // arka tampon: ince reflektörler, koyu alt panel, egzozları birleştiren saten çıta, krom egzoz çerçeveleri
    const dfx = (yy) => { const h = 0.705 - Math.abs(yy - 0.350) * 0.45; return [-h, h]; };
    ayr.ayar('#0e0f11', M.DOKULU);
    yuzeyIzgara(ayr, arkaYuz, 0, 0, 0.312, 0.412, [4, 8, 26][L], [1, 2, 4][L], 0.0025, dfx);
    ayr.ayar(SATEN, M.SATEN);
    { const p = [], n = [3, 8, 20][L]; for (let q = 0; q <= n; q++) p.push([-0.47 + 0.94 * q / n, 0.388]); yuzSerit(ayr, arkaYuz, p, 0.012, 0.004, az ? 0 : 0.006); }
    for (const s of [1, -1]) {
      ayr.ayar('#7a0c11', M.LENS);
      yuzSerit(ayr, arkaYuz, [[s * 0.52, 0.462], [s * 0.60, 0.463], [s * 0.68, 0.465]], 0.013, 0.003, az ? 0 : 0.003);
      // egzoz çerçevesi: yamuk krom halka, içi siyah (susturucu gizli)
      const X0 = 0.475, X1 = 0.660, Y0 = 0.340, Y1 = 0.398, ek = [[X0, Y0 + 0.004], [X1 - 0.022, Y0 + 0.004], [X1, Y0 + 0.030], [X1 - 0.004, Y1], [X0 + 0.010, Y1], [X0, Y0 + 0.004]], yol = [];
      for (let q = 0; q < ek.length - 1; q++) for (let u = 0; u < 4; u++) yol.push([s * karis(ek[q][0], ek[q + 1][0], u / 4), karis(ek[q][1], ek[q + 1][1], u / 4)]);
      yol.push([s * ek[0][0], ek[0][1]]);
      ayr.ayar('#040404', M.SIYAH);
      yuzeyIzgara(ayr, arkaYuz, 0, 0, Y0 + 0.004, Y1, az ? 1 : 4, 1, 0.0045, () => (s > 0 ? [X0, X1 - 0.004] : [-X1 + 0.004, -X0]));
      ayr.ayar(KROM_R, M.KROM);
      yuzSerit(ayr, arkaYuz, yol, 0.0115, 0.0045, az ? 0 : 0.014);
    }
  }

  // ============================ 6) PLAKALAR ============================
  const plakaYerleri = [];
  {
    const yOn = 0.508, yAr = 0.738;
    const zOn = Math.max(onYuz.z(0, yOn), onYuz.z(0.25, yOn + 0.055), onYuz.z(0.25, yOn - 0.055)) + 0.010;
    plakaYerleri.push({ x: 0, y: yOn, z: zOn, arka: false });
    const zAr = Math.min(arkaYuz.z(0, yAr), arkaYuz.z(0.25, yAr + 0.055), arkaYuz.z(0.25, yAr - 0.055)) - 0.010;
    plakaYerleri.push({ x: 0, y: yAr, z: zAr, arka: true });
    ayr.ayar('#0b0c0d', M.SIYAH);
    for (const pl of plakaYerleri) {
      const dz = pl.arka ? -1 : 1;
      ayr.kutu(-0.265, 0.265, pl.y - 0.062, pl.y + 0.062, Math.min(pl.z - dz * 0.05, pl.z - dz * 0.002), Math.max(pl.z - dz * 0.05, pl.z - dz * 0.002));
    }
    ayr.ayar('#fff6e0', M.LED, K.PLAKA);
    ayr.kutu(-0.09, 0.09, yAr + 0.064, yAr + 0.070, zAr - 0.002, zAr + 0.02);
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
  // modern kokpit (arac-kokpit.js) + yalnız sürücü/direksiyon (arac-ic.js) + arka kapı döşemeleri, arka sıra, bagaj
  const [ex, ey, ez] = GOZ;
  const yTaban = 0.275;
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
    const zz = Math.max(Z_CAM_ARKA + 0.05, Math.min(Z_CAM_ON - 0.01, z)), yb = PR.yb(zz);
    return y <= yb - 0.004 ? yanNokta(zz, Math.max(y, PR.ybot(zz) + 0.03)) - 0.04 : camX(zz, y) - 0.03;
  };
  const FIRCA = ['#a4a8ad', [0.34, 0.85], MALZ.METAL], DELIKLI = [M.DERI, MALZ.DELIKLI_DERI];
  const icm = icMekanKur({
    sec, sade, mobil, az, grup, korunan, ic, ayr, ayrM, lamba, uSabit, ad: 'makam', yanAynalar,
    cfg: {
      goz: GOZ, yTaban, zCamAlt: Z_CAM_ON,
      camTabanY: (x) => { const zc = Z_CAM_ON + 0.012, k = kesit(zc); return ustNokta(zc, Math.min(Math.abs(x), k.xb - 0.004)); },
      duvarX, yBel: (z) => PR.yb(Math.max(Z_CAM_ARKA, Math.min(Z_CAM_ON, z))), zKapiArka: BOLMELER[0].z - BOLMELER[0].w / 2,
      zZeminArka: -1.46, yTavan: PR.ycl(Z_CAM_UST - 0.12) - 0.03, zOnCamUst: Z_CAM_UST, onCamY: (z) => PR.ycl(Math.max(Z_CAM_UST, Math.min(Z_CAM_ON, z))) - 0.012,
      direksiyonR: 0.184, direksiyonIleri: 0.60, direksiyonAsagi: 0.325, kolonEgim: 0.40, maxKmh: 240, maxRpm: 7000, torpidoAsagi: 0.150,
      tema: {
        vurgu: '#dfe2e6', ortam: '#dfe8ff', dikis: '#b98a63', koltukYan: KESTANE, koltukOrta: KESTANE_ORTA, koltukOrtaMalz: DELIKLI, tavan: TAVAN_R, torpido: TORP, torpidoDeri: true,
        kumas: KESTANE, kapiPanelMalz: M.DERI, kolcak: '#201f1f', sus: FIRCA, konsolUst: ['#0a0b0d', M.PARLAK_SIYAH, MALZ.DUZ], duzTaban: false, surusKipi: 'KONFOR', ekranVurgu: '#8fb6dc', izgaraCerceve: '#c9ccd0', hali: HALI_R,
      },
    },
    arka: () => {
      const hv = KEMER[1];
      const rafKesit = (z) => { const k = kesit(z), q = yumusak(-1.62, -1.86, z); return { ...k, xb: k.xb - 0.075 * q, yb: k.yb - 0.022 * q }; }; // raf arka camın dibinde gövdeden taşmasın
      arkaBolumKur(ic, { kesit: rafKesit, zB: BOLMELER[0].z - BOLMELER[0].w / 2, z1: -1.52, yT: yTaban, hv: { on: hv.zw + hv.r + 0.07, arka: hv.zw - hv.r - 0.07, y: R_TEKER + hv.r + 0.03, x: 0.585 }, camArka: Z_CAM_ARKA, camX, zSira: -1.24, hw: 0.58, hwSirt: 0.605, sirtBoy: 0.56, ayna: [Z_CAM_ON - 0.15, 0.50], bagajY: 0.40, rafBel: true },
        { ana: TORP, panel: KESTANE, panelMalz: [M.DERI], sus: FIRCA, ortam: '#dfe8ff', alt: PLASTIK_R, kolcak: '#201f1f', deri: true, koltuk: KESTANE, orta: KESTANE_ORTA, ortaMalz: DELIKLI, dikis: '#b98a63', hali: HALI_R }, az);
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
    tekerIM.name = 'makam_tekerler';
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
  boyaMesh.name = 'makam_boya'; boyaMesh.castShadow = true; boyaMesh.receiveShadow = true;
  const birlesik = new Yigin();
  birlesik.ekle(ayr);
  if (sade) birlesik.ekle(ic);
  const ayrMesh = new THREE.Mesh(birlesik.geometri(), ayrM);
  ayrMesh.name = 'makam_ayrinti'; ayrMesh.castShadow = !mobil; ayrMesh.receiveShadow = true;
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
    camMesh.name = 'makam_cam'; camMesh.renderOrder = 2; camMesh.castShadow = false; camMesh.receiveShadow = false;
    plakaMesh = new THREE.Mesh(plakaGeo, plakaMalz(plakaYazi));
    plakaMesh.name = 'makam_plaka'; plakaMesh.castShadow = false;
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
    surusAyar: { ...(bilgi?.surusAyar ?? MAKAM_SURUS), tekerYaricap: R_TEKER, aks: ON_AKS - ARKA_AKS },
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