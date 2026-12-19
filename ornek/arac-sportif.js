// Sportif hatchback (2020'ler, 5 kapılı "sıcak hatch"): markasız, özgün tasarım. Örnek alınan sınıf: bugünün C segmenti
// sportif hatchback'leri (alçak duruş, 18" jantlar ve kırmızı kaliperler, ince LED farlar ve aralarında ışık çizgisi, ince
// kırmızı ızgara çizgisi, petek desenli büyük alt ızgara, yan hava girişlerinde LED sis lambaları, ön dudak, yan marşpiyel,
// büyük tavan spoyleri, koyu LED stoplar, difüzör ve iki yanda egzoz çıkışı). Logo, amblem ya da tanınır bir model ayrıntısı yok.
// Gövde altyapısı arac-hatchback.js ile aynı yöntem (kesitlerden pürüzsüz loft, oyulmuş jant kemerleri, cam evi bölgeleri,
// ışınla yüzeye sarılan farlar ve stoplar); ölçüler yeni: boy ~4,29, en 1,79, yükseklik 1,45, dingil 2,63, iz 1,55, 225/40 R18.
// İç: arac-kokpit.js (modern kokpit: dijital gösterge ve orta ekran canlı, düz tabanlı spor direksiyon, otomatik vites, spor
// koltuklar, ortam ışığı) + arac-ic.js (yalnız sürücü, eller ve direksiyon dönmesi) + arka sıra, bagaj.
// Çizim: boya, ayrıntı (dış + lamba + iç), cam, tekerlek (4 örnek), plaka, direksiyon, eller, 2 ön kol, kafa = 10; kabinde
// kafa yerine gösterge + orta ekran. Sade (sec.ic === false: trafik, park, galeri): boya + ayrıntı = 2 çizim.
// Sözleşme (araclar-modeller.js ile aynı):
//   sportifOlustur({ mobil, renk, plaka, ic, plakaMalzemesi }, bilgi?) →
//   { grup, tekerler, onlar, tekerNoktalari, tekerYaricap, tekerOfsetAyarla, renkAyarla, plakaAyarla, lambalar(durum),
//     farlar(gece), farNoktalari, stopNoktalari, kabinGoz(v), direksiyon, ibreler, icGorunum, kollariGuncelle, surusAyar }
// Yerel eksenler: +Z ileri, +X sol (sürücü), +Y yukarı; lastiklerin altı tam y = 0.
import * as THREE from './lib/three.module.js';
import { C, aracIciKur, lambaMalzemesiKur, Ag } from './arac-ic.js';
import {
  egri, kuvvet, yumusak, yumusakMin, bez, M, K, Yigin, yerYansimasi, ayrintiMalzemesi, tekerMalzemesi, ortamBagla,
  plakaYedekMalzeme, izgaraNormal, hucreYaz, yuzHaritasi,
} from './arac-ortak.js';
import { kokpitKur } from './arac-kokpit.js';

// 1.430 kg, ~245 PS: 0-100 ~6,3 sn, 250 km/sa; sıkı süspansiyon, keskin direksiyon
export const SPORTIF_SURUS = { maxHiz: 69, ivme: 12.5, fren: 19.5, donus: 1.08, agirlik: 1430, yerdenYukseklik: 0.135, tekerYaricap: 0.32, aks: 2.63 };

// ---------------------------------------------------------------------------------------------
// Ölçüler (m)
// ---------------------------------------------------------------------------------------------
// Hatchback profil noktalarını yeni gövdeye taşıyan z eşlemesi (aks arası 2,48 → 2,63; ön çıkıntı 0,74 → 0,80; arka 0,56 → 0,70)
const ZM = [[-1.88, -2.08], [-1.80, -2.00], [-1.24, -1.30], [1.24, 1.33], [1.98, 2.13], [2.06, 2.21]];
function zm(z) {
  let i = 0; while (i < ZM.length - 2 && z > ZM[i + 1][0]) i++;
  const [a0, b0] = ZM[i], [a1, b1] = ZM[i + 1];
  return b0 + (z - a0) * (b1 - b0) / (a1 - a0);
}
const ON_AKS = 1.33, ARKA_AKS = -1.30, R_TEKER = 0.32;
const IZ_ON = 0.778, IZ_ARKA = 0.772;
const KEMER = [{ zw: ON_AKS, r: 0.366, xi: 0.56 }, { zw: ARKA_AKS, r: 0.362, xi: 0.60 }];
const Z_ON_KAP = zm(1.98) - 0.04, RC_ON = 0.11, M_ON = 3.4, YM_ON = 0.52;  // burun: yuvarlak köşeli, hafif yatık ön yüz → uç z ≈ 2.20
const Z_ARKA_KAP = zm(-1.80), RC_ARKA = 0.08, M_ARKA = 4.0, YM_ARKA = 0.58; // kuyruk → uç z ≈ -2.08
const Z_CAM_ON = zm(0.72), Z_CAM_ARKA = zm(-1.68);                          // ön cam tabanı, arka cam tabanı
const Z_CAM_UST = zm(-0.06), Z_ARKA_CAM_UST = zm(-1.40);                    // ön cam üstü, arka cam üstü
const BOLMELER = [{ z: zm(-0.52), w: 0.075 }, { z: zm(-1.11), w: 0.03 }];  // siyah B direği, arka kapı / kelebek cam ayırıcı
const Z_C = zm(-1.42), EGIM_C = 1.5;                                        // C direği: yan cam üst sınırı (öne yükselen çizgi)
const GOZ = [0.37, 1.135, -0.47];

// Renkler
const KROM_R = '#dfe2e6', SIYAH_R = '#0c0d0f', LASTIK_R = '#0f1012', JANT_R = '#2b2e33', JANT_YUZ = '#c9cdd2', KALIPER_R = '#c11520';
const KIRMIZI = '#d0101c';
const TAVAN_R = '#2a2b2e', DIREK_R = '#2e2f33', HALI_R = '#151618', KUMAS_R = '#2d2e33', KUMAS_DESEN = '#4a1418', PLASTIK_R = '#1d1e21', TORP = '#2a2b2f';

// ---------------------------------------------------------------------------------------------
// Gövde profilleri (z → değer; z artan sırada): hatchback noktaları zm ile taşınır, sportif oranlar uygulanır
// ---------------------------------------------------------------------------------------------
const P = (pts, f = (v) => v) => egri(pts.map(([z, v]) => [zm(z), f(v, z)]));
const kabinBolge = (z) => yumusak(1.2, 0.85, z) * yumusak(-1.70, -1.45, z); // cam evi kuşağı (bel yükselir, tavan alçalır)
const PR = {
  w: P([[-1.80, 0.832], [-1.62, 0.852], [-1.40, 0.864], [-1.24, 0.868], [-0.90, 0.864], [-0.30, 0.860], [0.40, 0.861], [0.90, 0.864], [1.24, 0.866], [1.55, 0.858], [1.75, 0.843], [1.88, 0.818], [1.98, 0.778]], (v) => v * 1.035),
  yc: P([[-1.80, 0.76], [-1.50, 0.73], [-1.0, 0.69], [-0.3, 0.66], [0.5, 0.635], [1.2, 0.60], [1.98, 0.56]], (v) => v - 0.02),
  ybot: P([[-1.80, 0.33], [-1.62, 0.25], [-1.40, 0.185], [-1.0, 0.165], [1.0, 0.162], [1.45, 0.18], [1.70, 0.215], [1.98, 0.262]], (v) => v - 0.03),
  ins: P([[-1.80, 0.17], [-1.65, 0.12], [-1.45, 0.085], [-1.0, 0.07], [-0.3, 0.066], [0.4, 0.07], [0.72, 0.082], [0.95, 0.088], [1.3, 0.092], [1.7, 0.096], [1.98, 0.10]]),
  yb: P([[-1.80, 0.972], [-1.60, 0.985], [-1.30, 0.975], [-0.80, 0.955], [-0.20, 0.934], [0.40, 0.916], [0.72, 0.902], [1.0, 0.878], [1.40, 0.848], [1.70, 0.822], [1.90, 0.798], [1.98, 0.772]], (v, z) => v + 0.016 * kabinBolge(z)),
  al: P([[-1.80, 1.0], [-1.68, 0.85], [-1.55, 0.55], [-1.35, 0.32], [-0.8, 0.22], [0.3, 0.22], [0.6, 0.30], [0.85, 0.50], [1.1, 0.60], [1.6, 0.64], [1.98, 0.70]]),
  yt: P([[-1.80, 0.985], [-1.72, 0.995], [-1.60, 1.0], [-1.0, 1.0], [0.5, 0.965], [0.72, 0.938], [0.95, 0.918], [1.25, 0.89], [1.55, 0.865], [1.80, 0.84], [1.92, 0.822], [1.98, 0.80]]),
  nl: P([[-1.80, 7.0], [-1.5, 5.5], [-1.0, 5.0], [1.0, 5.0], [1.5, 6.5], [1.98, 9.0]]),
  lu: P([[-1.80, 0.16], [0.6, 0.16], [0.95, 0.08], [1.98, 0.06]]),
  yk: P([[-1.80, 0.42], [0.6, 0.42], [0.95, 0.30], [1.98, 0.28]]),
  // kabin
  ycl: P([[-1.68, 0.995], [-1.62, 1.085], [-1.55, 1.19], [-1.48, 1.295], [-1.41, 1.38], [-1.32, 1.428], [-1.15, 1.452], [-0.80, 1.468], [-0.45, 1.468], [-0.20, 1.452], [-0.05, 1.42], [0.10, 1.345], [0.30, 1.222], [0.50, 1.093], [0.72, 0.938]], (v, z) => v - 0.014 * yumusak(-1.62, -1.30, z) * yumusak(0.62, 0.30, z)),
  ag: P([[-1.68, 0.62], [-1.50, 0.42], [-1.30, 0.26], [-0.8, 0.19], [0.0, 0.18], [0.5, 0.22], [0.72, 0.32]]),
  xt3: P([[-1.68, 0.60], [-1.50, 0.595], [-1.30, 0.585], [-0.60, 0.585], [-0.10, 0.60], [0.30, 0.665], [0.72, 0.725]], (v) => v * 1.025),
};

function kesit(z) {
  const w = PR.w(z), ins = PR.ins(z);
  return { z, w, yc: PR.yc(z), ybot: PR.ybot(z), xb: w - ins, yb: PR.yb(z), al: PR.al(z), yt: PR.yt(z), nl: PR.nl(z), lu: PR.lu(z), yk: PR.yk(z) };
}
// Alt süperelips: a = 0 alt orta → a = 1 en geniş nokta (dik teğet)
function altN(k, a) {
  const th = (1 - a) * Math.PI * 0.5, p = 2 / k.nl;
  return [k.w * kuvvet(Math.sin(a * Math.PI * 0.5), p), k.yc - (k.yc - k.ybot) * kuvvet(Math.sin(th), p)];
}
// Yan (omuz): a = 0 en geniş nokta (dik) → a = 1 bel çizgisi (teğet açısı al)
function yanN(k, a) {
  const h = k.yb - k.yc, sa = Math.sin(k.al), ca = Math.cos(k.al), L = Math.hypot(k.w - k.xb, h) * k.yk;
  return bez([k.w, k.yc], [k.w, k.yc + h * 0.45], [k.xb + sa * L, k.yb - ca * L], [k.xb, k.yb], a);
}
// Üst (kaput / bagaj): a = 0 bel çizgisi (aynı teğet) → a = 1 orta (yatay)
function ustN(k, a) {
  const sa = Math.sin(k.al), ca = Math.cos(k.al), L = k.xb * k.lu;
  return bez([k.xb, k.yb], [k.xb - sa * L, k.yb + ca * L], [k.xb * 0.52, k.yt], [0, k.yt], a);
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
// Tekerlek (merkez orijinde, eksen X, jant yüzü +X): 225/40 R18 lastik, 5 çift kollu iki renkli alaşım jant (işlenmiş gümüş
// yüz, koyu antrasit yanlar ve cepler), büyük delikli fren diski ve kırmızı kaliper. L: 2 ayrıntılı, 1 telefon, 0 sade (trafik)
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
  const W = 0.1125; // yarı lastik genişliği (225 mm)
  const RJ = 0.229; // jant yarıçapı (18")
  const RD = R_TEKER;
  const lp = L === 2
    ? [[RJ + 0.002, -W * 0.92], [0.246, -W * 0.99], [0.283, -W * 1.03], [0.306, -W * 0.98], [0.316, -W * 0.85], [RD, -W * 0.45], [RD, W * 0.45], [0.316, W * 0.85], [0.306, W * 0.98], [0.283, W * 1.03], [0.246, W * 0.99], [RJ + 0.002, W * 0.92]]
    : [[RJ + 0.002, -W * 0.92], [0.283, -W * 1.03], [RD, -W * 0.6], [RD, W * 0.6], [0.283, W * 1.03], [RJ + 0.002, W * 0.92]];
  // profil ters sırada döndürülür: torna x eksenini çevirdiği için düz sırada lastik içten dışa dönük çiziliyor (yanak
  // arka yüz sayılıp atılıyor, lastiğin içi görünüyordu)
  torna(lp.slice().reverse(), LASTIK_R, M.LASTIK);
  // jant dudağı (işlenmiş parlak) + jant içi (koyu) + arka disk
  torna(L === 2 ? [[RJ - 0.012, W * 0.92], [RJ - 0.001, W * 0.96], [RJ + 0.004, W * 0.88], [RJ - 0.004, W * 0.80]] : [[RJ - 0.012, W * 0.92], [RJ + 0.004, W * 0.9], [RJ - 0.004, W * 0.8]], JANT_YUZ, M.JANT);
  torna([[RJ - 0.006, -W * 0.95], [RJ - 0.006, W * 0.80]], '#1e2024', M.JANT_KOYU, [8, 12, 28][L]);
  y.ayar('#17181b', M.JANT_KOYU);
  y.geo(new THREE.CircleGeometry(RJ - 0.006, [8, 12, 28][L]).rotateY(Math.PI / 2).translate(-0.01, 0, 0));
  // fren diski (döner; delikli) + kaliper (sabit, kırmızı, arkada üstte)
  y.ayar('#74777b', M.DISK);
  if (L < 2) y.geo(new THREE.CircleGeometry(0.165, L ? 14 : 8).rotateY(Math.PI / 2).translate(-0.02, 0, 0));
  else {
    y.geo(new THREE.CylinderGeometry(0.165, 0.165, 0.024, 32, 1, false).rotateZ(Math.PI / 2).translate(-0.034, 0, 0));
    y.ayar('#2c2e31', M.DISK);
    y.geo(new THREE.CylinderGeometry(0.085, 0.085, 0.036, 18).rotateZ(Math.PI / 2).translate(-0.02, 0, 0));
    y.ayar('#202124', M.SIYAH);
    for (let i = 0; i < 24; i++) {
      const a = (i / 24) * Math.PI * 2, rr = 0.112 + (i % 3) * 0.017;
      y.geo(new THREE.CircleGeometry(0.0042, 6).rotateY(Math.PI / 2).translate(-0.0215, Math.cos(a) * rr, Math.sin(a) * rr));
    }
  }
  if (L > 0) {
    y.s = 1;
    y.ayar(KALIPER_R, M.KALIPER);
    if (L === 1) y.kutu(-0.05, 0.0, 0.10, 0.175, -0.13, -0.03);
    else {
      y.yKutu(-0.025, 0.128, -0.082, 0.056, 0.07, 0.16, 0.02, 2);
      y.ayar('#f1f1f1', M.PLASTIK);
      y.kutu(0.0025, 0.0035, 0.125, 0.135, -0.11, -0.055); // kaliperde açık renk yazı şeridi (marka yok)
    }
    y.s = 0;
  }
  // 5 çift kol (V biçiminde), çanak: göbekte içte, dudakta dışta; işlenmiş gümüş yüz + koyu antrasit yanlar
  const kolSay = 5;
  const x0 = 0.062, x1 = 0.072, x2 = 0.088, d = 0.04;
  for (let i = 0; i < kolSay; i++) {
    const a0 = (i / kolSay) * Math.PI * 2;
    for (const yan of (L === 0 ? [0] : [-1, 1])) {
      const aGobek = a0 + yan * 0.10, aDudak = a0 + yan * 0.135;
      const parca = (ra, rb, aa, ab, xa, xb, wa, wb) => {
        const ca = Math.cos(aa), sa = Math.sin(aa), cb = Math.cos(ab), sb = Math.sin(ab);
        const pa = [xa, ca * ra, sa * ra], pb = [xb, cb * rb, sb * rb];
        const ta = [-sa, ca], tb = [-sb, cb];
        const q = (p, t, w, s, dx) => [p[0] + dx, p[1] + s * w * t[0], p[2] + s * w * t[1]];
        const A1 = q(pa, ta, wa, 1, 0), A2 = q(pa, ta, wa, -1, 0), A3 = q(pa, ta, wa * 0.8, -1, -d), A4 = q(pa, ta, wa * 0.8, 1, -d);
        const B1 = q(pb, tb, wb, 1, 0), B2 = q(pb, tb, wb, -1, 0), B3 = q(pb, tb, wb * 0.8, -1, -d), B4 = q(pb, tb, wb * 0.8, 1, -d);
        y.ayar(L === 0 ? '#8a8f96' : JANT_YUZ, M.JANT);
        y.dortgen(A1, B1, B2, A2);
        if (L > 0) {
          y.ayar(JANT_R, M.JANT_KOYU);
          y.dortgen(A2, B2, B3, A3);
          y.dortgen(A4, B4, B1, A1);
        }
      };
      const g = L === 0 ? 0.034 : 0.024;
      const am = (aGobek + aDudak) / 2;
      if (L === 2) { parca(0.058, 0.15, aGobek, am, x0, x1, g, g * 0.95); parca(0.15, RJ - 0.004, am, aDudak, x1, x2, g * 0.95, g * 0.85); }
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
export function sportifOlustur(sec = {}, bilgi = null) {
  const mobil = !!sec.mobil;
  const sade = sec.ic === false;
  const L = sade ? (mobil ? 0 : 1) : (mobil ? 1 : 2); // ayrıntı düzeyi
  const az = L < 2;
  const renk = sec.renk ?? bilgi?.varsayilanRenk ?? '#e9ebee';
  const plakaYazi = sec.plaka ?? bilgi?.varsayilanPlaka ?? '04 SH 250';
  const plakaMalz = typeof sec.plakaMalzemesi === 'function' ? sec.plakaMalzemesi : plakaYedekMalzeme;

  const grup = new THREE.Group();
  grup.rotation.order = 'YXZ';
  grup.name = 'sportif';

  const lamba = lambaMalzemesiKur();
  const uSabit = { value: new THREE.Vector2(1.5, 1.0) }; // gündüz ışığı, ekran (her zaman yanık)
  const boyaM = sade && mobil
    ? new THREE.MeshStandardMaterial({ color: C(renk), metalness: 0.3, roughness: 0.36 })
    : new THREE.MeshPhysicalMaterial({ color: C(renk), metalness: 0.28, roughness: 0.36, clearcoat: 0.85, clearcoatRoughness: 0.06 });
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
  boya.ayar('#ffffff', [0, 0]);
  // sade sürümde camlar koyu, parlak ve opak (ayrıntı çiziminde; içerisi görünmez)
  const camEkle = (p, n, rgba) => cam.push({ p, n, c: rgba });

  // ============================ 1) GÖVDE LOFT ============================
  const Nt = [3, 4, 9][L], Ns = [3, 4, 8][L], Nl = [3, 4, 13][L];
  const yari = Nt + Ns + Nl, sutun = 2 * yari + 1;
  const satirlar = [];
  const capSay = [3, 4, 11][L];
  for (let i = 0; i < capSay; i++) {
    const f = (1 - i / capSay) * Math.PI * 0.5;
    satirlar.push({ kap: 'on', k: kuvvet(Math.cos(f), 2 / M_ON), z: Z_ON_KAP + RC_ON * kuvvet(Math.sin(f), 2 / M_ON) });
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
    const f = (i / capSay) * Math.PI * 0.5;
    satirlar.push({ kap: 'arka', k: kuvvet(Math.cos(f), 2 / M_ARKA), z: Z_ARKA_KAP - RC_ARKA * kuvvet(Math.sin(f), 2 / M_ARKA) });
  }
  const satir = satirlar.length;
  const kOn = kesit(Z_ON_KAP), kArka = kesit(Z_ARKA_KAP);
  const pos = new Float32Array(satir * sutun * 3);
  const itildi = new Int8Array(satir * sutun); // kemer: 0 yok, +1 öne, -1 arkaya, 2 radyal
  const kesitNoktasi = (k, j) => {
    const sol = j <= yari, jj = sol ? j : sutun - 1 - j;
    let p;
    if (jj <= Nt) p = ustN(k, 1 - jj / Nt);
    else if (jj <= Nt + Ns) p = yanN(k, 1 - (jj - Nt) / Ns);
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
  // Ön yüz eğimi: burunda (z > 1.70) üst kısım (far ve kaput kenarı) geriye, tampon altı hafif içe yatar → tampon öne çıkar
  {
    const zUc = Z_ON_KAP + RC_ON;
    for (let q = 0; q < satir * sutun; q++) {
      const y = pos[q * 3 + 1], z = pos[q * 3 + 2];
      if (z <= zm(1.70)) continue;
      const t = yumusak(zm(1.70), zUc, z);
      pos[q * 3 + 2] = z - t * (0.46 * Math.max(0, y - 0.56) + 0.30 * Math.max(0, 0.34 - y));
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
    const esik = Math.max(PR.ybot(Math.max(Z_ARKA_KAP, Math.min(Z_ON_KAP, zz))) + 0.05, s.kap === 'on' ? 0.30 : 0, s.kap === 'arka' ? 0.36 : 0);
    if (ym < esik) { ayr.ayar('#111214', M.DOKULU); hucreYaz(ayr, pos, nor, sutun, i, j, ters); }
    else hucreYaz(boya, pos, nor, sutun, i, j, ters);
    const v00 = i * sutun + j, v01 = v00 + 1, v10 = v00 + sutun, v11 = v10 + 1;
    govdeTris.push(v00, v10, v11, v00, v11, v01);
  }
  const onYuz = yuzHaritasi(pos, nor, govdeTris, true, Z_ON_KAP - 0.45, Z_ON_KAP);
  const arkaYuz = yuzHaritasi(pos, nor, govdeTris, false, Z_ARKA_KAP + 0.40, Z_ARKA_KAP);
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
  const onIsin = isinKur((a, b, c) => Math.max(a, b, c) > zm(1.35));
  const arkaIsin = isinKur((a, b, c) => Math.min(a, b, c) < zm(-1.3));
  // (φ, y) → yüzey noktası: merkez (cx, y, cz), yatay yön (sin φ, 0, ±cos φ); s: yan (+1 sol, -1 sağ)
  const isinNokta = (isin, cx, cz, yon, fi, y, s, ofs = 0) => {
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
    y.serit(P, N, gen, ofs, kal);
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
    const n = [8, 12, 26][L];
    for (const s of [1, -1]) {
      const P = [];
      for (let i = 0; i <= n; i++) {
        const a = -1.35 + (i / n) * 2.7;
        const z = km.zw + Math.sin(a) * (km.r - 0.004), y = R_TEKER + Math.cos(a) * (km.r - 0.004);
        if (y < PR.ybot(z) - 0.01) { P.push(null); continue; }
        const xd = Math.max(km.xi + 0.02, yanNokta(z, Math.max(y, PR.ybot(z) + 0.005)) + 0.006);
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
  // Ön ve arka bölme (gövde boşluğundan kabin içi görünmesin): torpido önü ve bagaj kapağı iç yüzü
  {
    ayr.ayar('#08090a', M.SIYAH);
    const zf = Z_CAM_ON + 0.02, kf = kesit(zf);
    const xf = kf.xb - 0.02, yf = kf.yb - 0.01;
    ayr.dortgen([-xf, 0.17, zf], [xf, 0.17, zf], [xf, yf, zf], [-xf, yf, zf], [0, 0, 1]);
    ayr.dortgen([-xf, 0.17, zf], [-xf, yf, zf], [xf, yf, zf], [xf, 0.17, zf], [0, 0, -1]);
    const zr = Z_CAM_ARKA - 0.025, kr = kesit(zr);
    const xr = kr.xb - 0.02, yr = kr.yb - 0.01;
    ayr.ayar('#2a2c2f', M.PLASTIK);
    ayr.dortgen([-xr, 0.36, zr], [xr, 0.36, zr], [xr, yr, zr], [-xr, yr, zr], [0, 0, 1]);
  }
  // Jant havuzu iç duvarı
  for (const km of KEMER) {
    const n = [6, 10, 22][L];
    for (const s of [1, -1]) {
      const O = [s * km.xi, 0.2, km.zw];
      ayr.ayar('#0a0b0c', M.DOKULU);
      for (let i = 0; i < n; i++) {
        const a0 = -1.35 + (i / n) * 2.7, a1 = -1.35 + ((i + 1) / n) * 2.7;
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
      const yA = f(tX(xt3 + 0.068))[1];
      const yTav = ycl - 0.078;
      const yC = k.yb + (z - Z_C) * EGIM_C;
      const yW = yumusakMin(yumusakMin(yA, yTav, 0.018), yC, 0.022);
      const y1 = k.yb + 0.022;
      const t1 = tY(y1), t2 = tY(Math.max(yW, y1)), t2c = tY(Math.max(yW + 0.012, y1));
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
    for (const [i, j] of kh) {
      const b = bantOf(j), zm = (zs[i] + zs[i + 1]) * 0.5;
      const sinA = bantSinir[i], sinB = bantSinir[i + 1];
      const bosMu = (bb) => (sinA[bb + 1] - sinA[bb]) < 1e-5 && (sinB[bb + 1] - sinB[bb]) < 1e-5;
      if (bosMu(b)) continue;
      const jj = j < yh ? j : ks - 2 - j;
      let tur = 'boya';
      if (b === 0) tur = 'bel';
      else if (b === 2) tur = 'cerceve';
      else if (b === 1) {
        if (BOLMELER.some((q) => zm < q.z + q.w / 2 && zm > q.z - q.w / 2)) tur = 'koyu';
        else tur = zm > BOLMELER[0].z ? 'cam_yan' : 'cam_yan_arka';
      } else if (b === 4) {
        if (zm > Z_CAM_UST) tur = 'cam_on';
        else if (zm > Z_ARKA_CAM_UST) tur = 'boya';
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
      else if (tur === 'bel') { ayr.ayar('#101113', M.SIYAH); hucreYaz(ayr, kp, kn, ks, i, j, kters, 0.0015); }
      else if (tur === 'cerceve') { ayr.ayar('#0c0d0f', M.PARLAK_SIYAH); hucreYaz(ayr, kp, kn, ks, i, j, kters, 0.0012); }
      else { ayr.ayar('#0b0c0e', M.PARLAK_SIYAH); hucreYaz(ayr, kp, kn, ks, i, j, kters, 0.001); }
      // iç döşeme (direk, ray ve tavan içeriden; camlar hariç)
      if (!tur.startsWith('cam') && !sade) { ic.ayar(b === 4 ? TAVAN_R : DIREK_R, M.KUMAS); hucreYaz(ic, kp, kn, ks, i, j, kters, -0.012, true); }
    }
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
    // tavan spoyleri (gövde renginde) + üçüncü stop lambası; köpekbalığı anteni; arka silecek
    {
      // spoyler: tavan kesitini izleyen ince dudak (üstü boya, altı ve arka kenarı koyu); altında üçüncü stop
      const z0 = Z_ARKA_CAM_UST + 0.025, kz = kesit(z0), ycl0 = PR.ycl(z0), ag0 = PR.ag(z0), b0 = kabinBeta(z0);
      const f0 = (t) => kabinN(kz, ycl0, ag0, b0, t);
      const tKen = (() => { let lo = 0, hi = 1; for (let q = 0; q < 22; q++) { const mm = (lo + hi) / 2; if (f0(mm)[0] > PR.xt3(z0) + 0.03) lo = mm; else hi = mm; } return lo; })();
      const n = [3, 5, 12][L], uzun = 0.17, dus = 0.034, kal = 0.034;
      const ust = [], arka = [], alt = [];
      for (let q = -n; q <= n; q++) {
        const t = tKen + (1 - tKen) * (1 - Math.abs(q) / n), p = f0(t), x = Math.sign(q) * p[0];
        ust.push([x, p[1] + 0.004, z0]); arka.push([x * 0.985, p[1] - dus, z0 - uzun]); alt.push([x * 0.985, p[1] - dus - kal, z0 - uzun + 0.012]);
      }
      for (let q = 0; q < ust.length - 1; q++) {
        boya.dortgen(ust[q], ust[q + 1], arka[q + 1], arka[q]);
        ayr.ayar('#0b0c0d', M.PARLAK_SIYAH);
        ayr.dortgen(arka[q], arka[q + 1], alt[q + 1], alt[q]);
        ayr.dortgen(alt[q], alt[q + 1], [alt[q + 1][0], ust[q + 1][1] - 0.02, z0 - 0.01], [alt[q][0], ust[q][1] - 0.02, z0 - 0.01]);
      }
      for (const [A, B, Cc] of [[ust[0], arka[0], alt[0]], [ust[ust.length - 1], alt[alt.length - 1], arka[arka.length - 1]]]) { ayr.ayar('#0b0c0d', M.PARLAK_SIYAH); ayr.ucgen(A, B, Cc, [Math.sign(A[0]), 0, 0]); }
      const yLed = f0(1)[1] - dus - kal * 0.55;
      ayr.ayar('#ff2228', M.LED, K.STOP);
      ayr.dortgen([-0.15, yLed - 0.005, z0 - uzun + 0.003], [-0.15, yLed + 0.005, z0 - uzun - 0.001], [0.15, yLed + 0.005, z0 - uzun - 0.001], [0.15, yLed - 0.005, z0 - uzun + 0.003], [0, 0, -1]);
      if (L > 0) {
        const zA = zm(-1.24), yA = PR.ycl(zA);
        ayr.ayar('#0d0e10', M.PARLAK_SIYAH);
        ayr.geo(new THREE.ConeGeometry(0.03, 0.16, az ? 6 : 12, 1).scale(0.7, 1, 1).rotateX(-Math.PI / 2).translate(0, yA - 0.004, zA)); // alt yarısı tavanın içinde
      }
      // arka silecek: arka cam tabanında ortada mafsal, kol cam boyunca sola yatık
      if (L > 0) {
        const t = (x) => { const k = kesit(Z_CAM_ARKA + 0.05); let lo = 0.5, hi = 1; for (let q = 0; q < 20; q++) { const mm = (lo + hi) / 2; if (kabinNokta(Z_CAM_ARKA + 0.05, mm)[0] > x) lo = mm; else hi = mm; } return lo; };
        const pz = Z_CAM_ARKA + 0.06;
        const p0 = kabinNokta(pz, 1), p1 = kabinNokta(pz + 0.02, t(0.42));
        ayr.ayar('#121315', M.SIYAH);
        ayr.yKutu(0, p0[1] + 0.014, pz - 0.012, 0.045, 0.03, 0.04, 0.01, 1);
        ayr.boru([0, p0[1] + 0.02, pz - 0.006], [p1[0], p1[1] + 0.022, pz + 0.014], 0.006, 5);
      }
    }
  }

  // ============================ 3) YAN AYRINTILAR ============================
  // Kapı birleşim çizgileri (ön kapı, B direği altı, arka kapı + kemer çevresi, eşik), kollar, yakıt kapağı, aynalar
  {
    ayr.ayar('#07080a', M.SIYAH);
    const g = 0.0042, c = [0.5, 0.7, 1][L];
    const ybAt = (z) => PR.yb(z) - 0.014;
    if (L > 0) {
      const yAlt = 0.25;
      yolYan(ayr, [[zm(0.70), ybAt(zm(0.70))], [zm(0.75), 0.62], [zm(0.80), yAlt]], c, g, 0.0012); // ön kapı ön kenarı
      yolYan(ayr, [[zm(-0.50), ybAt(zm(-0.50))], [zm(-0.50), yAlt]], c, g, 0.0012);           // ön / arka kapı arası
      const yay = [[zm(-1.11), ybAt(zm(-1.11))], [zm(-1.11), 0.749]];
      for (let q = 1; q <= 10; q++) { const f = 0.27 + (1.671 - 0.27) * q / 10; yay.push([ARKA_AKS + 0.465 * Math.sin(f), R_TEKER + 0.465 * Math.cos(f)]); }
      yolYan(ayr, yay, c, g, 0.0012);                                                         // arka kapı arka kenarı, kemer çevresi
      yolYan(ayr, [[zm(0.80), yAlt], [zm(-0.79), yAlt]], c, g, 0.0012);                       // kapı altları
      // ön tampon ve arka tampon yan birleşimleri
      yolYan(ayr, [[zm(1.70), 0.725], [zm(1.69), 0.28]], c, g, 0.0012);
      yolYan(ayr, [[zm(-1.67), 0.585], [zm(-1.67), 0.35]], c, g, 0.0012);
    }
    // kapı kolları: gövde renginde çekme kolu (boya) + arkasında koyu oyuk
    for (const [za, zb] of [[zm(-0.29), zm(-0.43)], [zm(-0.91), zm(-1.05)]]) {
      const yk = PR.yb((za + zb) / 2) - 0.085;
      ayr.ayar('#08090a', M.SIYAH);
      seritYan(ayr, (u, sag) => yanYuzey(za + (zb - za) * u, yk, sag), L === 2 ? 6 : 2, 0.036, 0.0012);
      seritYan(boya, (u, sag) => yanYuzey(za + 0.006 + (zb - za - 0.012) * u, yk + 0.003, sag), L === 2 ? 6 : 2, 0.026, 0.002, az ? 0 : 0.012);
    }
    // yakıt kapağı (sağ arka çamurluk)
    if (L === 2) {
      const zc = zm(-1.50), yc = 0.80, rr = 0.055;
      const P = [], N = [];
      for (let q = 0; q <= 24; q++) {
        const a = (q / 24) * Math.PI * 2, ca = Math.cos(a), sa = Math.sin(a);
        const e = Math.pow(Math.abs(ca), 0.55) * Math.sign(ca), f = Math.pow(Math.abs(sa), 0.55) * Math.sign(sa);
        const sY = yanYuzey(zc + e * rr, yc + f * rr * 0.92, true); P.push(sY.p); N.push(sY.n);
      }
      ayr.serit(P, N, 0.0035, 0.0012);
    }
    // eşik altı ince koyu plastik bant (kapı altı)
    ayr.ayar('#141517', M.DOKULU);
    seritYan(ayr, (u, sag) => yanYuzey(zm(0.82) + (zm(-0.82) - zm(0.82)) * u, 0.19, sag), [3, 6, 20][L], 0.07, 0.003, az ? 0 : 0.006);
  }
  // Kaput birleşim çizgileri (çamurluk tepesi boyunca) + bagaj kapağı yan çizgileri (arka yüzde)
  if (L > 0) {
    ayr.ayar('#08090a', M.SIYAH);
    const zOnK = zm(1.95);
    for (const s of [1, -1]) {
      const P = [], N = [];
      const n = [0, 8, 20][L];
      for (let q = 0; q <= n; q++) {
        const z = Z_CAM_ON + 0.07 + (zOnK - Z_CAM_ON - 0.07) * (q / n);
        const r = ustYuzey(z, (kesit(z).xb - 0.03) * s); P.push(r.p); N.push(r.n);
      }
      ayr.serit(P, N, 0.004, 0.0012);
    }
    if (L === 2) for (const s of [1, -1]) { // yıkama memeleri
      const r = ustYuzey(Z_CAM_ON + 0.16, 0.26 * s);
      ayr.ayar('#101113', M.PARLAK_SIYAH);
      ayr.yKutu(r.p[0], r.p[1] + 0.004, r.p[2], 0.02, 0.01, 0.026, 0.004, 1);
    }
  }
  // Yan aynalar: siyah üçgen kök (yan camın ön alt köşesi), gövde renkli kapak, ayna camı, ön alt kenarda sinyal
  for (const s of [1, -1]) {
    const zA = zm(0.60), k = kesit(zA), bx = k.xb, by = k.yb;
    ayr.ayar('#0d0e10', M.PARLAK_SIYAH);
    ayr.yKutu(s * (bx - 0.005), by + 0.06, zA + 0.03, 0.03, 0.11, 0.11, 0.008, 1);
    const m = new THREE.Matrix4().compose(new THREE.Vector3(s * (bx + 0.105), by + 0.085, zA - 0.01), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, s * 0.12, 0)), new THREE.Vector3(1, 1, 1));
    ayr.ayar('#0d0e10', M.PARLAK_SIYAH);
    ayr.yKutu(s * (bx + 0.03), by + 0.07, zA - 0.005, 0.07, 0.03, 0.055, 0.01, 1);
    ayr.ayar('#0b0c0e', M.PARLAK_SIYAH);
    ayr.yKutu(0, 0, 0, 0.18, 0.105, 0.09, 0.038, az ? 1 : 3, m);
    ayr.ayar('#0d0e10', M.PARLAK_SIYAH);
    ayr.yKutu(0, 0, -0.042, 0.165, 0.088, 0.012, 0.03, az ? 1 : 2, m);
    ayr.ayar('#a9b4c0', M.KROM);
    ayr.yKutu(0, 0, -0.048, 0.15, 0.074, 0.004, 0.026, az ? 1 : 2, m);
    ayr.ayar('#ff9a24', M.LED, s > 0 ? K.SOL : K.SAG);
    ayr.yKutu(s * 0.045, -0.046, 0.025, 0.08, 0.006, 0.014, 0.0028, 1, m);
  }

  // ============================ 4) ÖN YÜZ (farlar, ızgaralar, sis farları) ============================
  const yuzeyIzgara = (y, yuz, x0, x1, ya, yb_, nu, nv, ofset, sinirFn = null) => {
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
    y.serit(P, N, gen, ofset, kal);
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
  const OC = { cx: 0.22, cz: zm(1.50) };
  const onN = (fi, yy, s, ofs = 0) => isinNokta(onIsin, OC.cx, OC.cz, 1, fi, yy, s, ofs);
  const onYama = (s, f0, f1, alt, ust, v0, v1, nu, nv, ofs, renkY, m, kanal = K.YOK, camR = null) => isinYama(ayr, onIsin, OC.cx, OC.cz, 1, s, f0, f1, alt, ust, v0, v1, nu, nv, ofs, renkY, m, kanal, camR);
  const onSerit = (y, s, yol, gen, ofs, kal = 0) => isinSerit(y, onIsin, OC.cx, OC.cz, 1, s, yol, gen, ofs, kal);
  const yuzYol = (yuz, noktalar) => { const P = [], N = []; for (const [x, yy] of noktalar) { const r = yuz.nokta(x, yy); P.push(r.p); N.push(r.n); } return [P, N]; };
  const isinYol = (s, yol) => { const P = [], N = []; for (const [fi, yy] of yol) { const r = onN(fi, yy, s); if (r) { P.push(r.p); N.push(r.n); } } return [P, N]; };
  // Kaput–ön yüz birleşim çizgisi: farların hemen üstünde boydan boya, köşeden çamurluğa döner
  if (L > 0) {
    const yH = 0.784, n = [0, 8, 18][L];
    const orta = []; for (let q = 0; q <= n; q++) orta.push([-0.50 + 1.0 * q / n, yH]);
    const [Po, No] = yuzYol(onYuz, orta);
    ayr.ayar('#07080a', M.SIYAH);
    ayr.serit(Po, No, 0.0045, 0.0015);
    for (const s of [1, -1]) {
      const yol = []; for (let q = 0; q <= n; q++) { const fi = 0.52 + (1.12 - 0.52) * q / n; yol.push([fi, yH + Math.max(0, fi - 0.9) * 0.08]); }
      const [P, N] = isinYol(s, yol);
      ayr.serit(P, N, 0.0045, 0.0015);
    }
  }
  // Farlar: ince, keskin, ön yüzden köşeyi dolaşıp çamurluğa uzanan LED farlar; koyu iç gövde, üç küçük kare LED projektör,
  // üst kenar boyunca gündüz ışığı çizgisi (iç uçta aşağı kıvrılır), dış uçta sinyal, şeffaf kapak
  const farNoktalari = [];
  const F0 = 0.25, F1 = 1.20;
  const fUst = (fi) => 0.774 - Math.max(0, fi - 0.80) * 0.06;
  const fAlt = (fi) => 0.700 + Math.min(1, Math.max(0, (fi - F0) / (F1 - F0))) ** 1.3 * 0.052;
  const fY = (fi, v) => fAlt(fi) + (fUst(fi) - fAlt(fi)) * v;
  {
    const nu = [3, 6, 22][L], nv = [1, 2, 3][L];
    for (const s of [1, -1]) {
      onYama(s, F0, F1, fAlt, fUst, 0, 1, nu, nv, 0.003, '#14171b', M.PARLAK_SIYAH);
      if (L === 2) onYama(s, F0 + 0.04, 0.70, fAlt, fUst, 0.20, 0.70, 10, 1, 0.0036, '#3a3f46', M.REFLEKTOR);
      let pr = null;
      for (const [fi, r0] of [[0.36, 0.0125], [0.47, 0.0125], [0.58, 0.0115]]) {
        const h = onN(fi, fY(fi, 0.45), s);
        if (!h) continue;
        if (!pr) pr = h;
        const p = new THREE.Vector3(...h.p), n = new THREE.Vector3(...h.n);
        const mt = new THREE.Matrix4().compose(p.clone().addScaledVector(n, 0.005), new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), n), new THREE.Vector3(1, 1, 1));
        if (L === 2) { ayr.ayar('#c9ced4', M.REFLEKTOR); ayr.geo(new THREE.RingGeometry(r0 * 1.42, r0 * 1.42 + 0.005, 4, 1, Math.PI / 4).translate(0, 0, 0.0006), mt); }
        ayr.ayar('#e8f0fa', M.LENS, K.FAR);
        ayr.geo(new THREE.CircleGeometry(r0 * 1.42, 4, Math.PI / 4).translate(0, 0, 0.0016), mt);
      }
      const nL = [3, 6, 18][L], yol = [[F0 + 0.025, fY(F0 + 0.025, 0.12)]];
      for (let q = 0; q <= nL; q++) { const fi = F0 + 0.025 + (F1 - 0.09 - F0 - 0.025) * q / nL; yol.push([fi, fY(fi, 0.80)]); }
      ayr.ayar('#f2f7ff', M.LED, K.GUNDUZ);
      onSerit(ayr, s, yol, 0.006, 0.0058, 0.001);
      onYama(s, 0.92, 1.13, fAlt, fUst, 0.12, 0.50, 3, 1, 0.0048, '#ff9a24', M.LED, s > 0 ? K.SOL : K.SAG); // sinyal
      if (L === 2) onYama(s, F0, F1, fAlt, fUst, 0, 1, 16, 2, 0.011, null, null, K.YOK, [0.86, 0.9, 0.95, 0.12]); // şeffaf kapak
      if (pr) farNoktalari.push({ x: pr.p[0], y: pr.p[1], z: pr.p[2] + 0.02 });
    }
  }
  // Üst ızgara: farları birleştiren ince parlak siyah bant (amblem yok); üst kenarında boydan boya LED ışık çizgisi (farların
  // gündüz ışığına bağlanır), alt kenarında ince kırmızı çizgi (farların alt kenarı boyunca dış uca uzanır)
  {
    const gx = 0.355, gy0 = 0.704, gy1 = 0.770;
    ayr.ayar('#060708', M.PARLAK_SIYAH);
    yuzeyIzgara(ayr, onYuz, -gx, gx, gy0, gy1, [4, 8, 20][L], [1, 2, 3][L], 0.0035);
    const n = [4, 10, 24][L];
    if (L === 2) {
      ayr.ayar('#1a1c20', M.PARLAK_SIYAH);
      for (const yy of [0.722, 0.737, 0.752]) { const pts = []; for (let q = 0; q <= 16; q++) pts.push([-gx + 0.02 + (2 * gx - 0.04) * q / 16, yy]); yuzSerit(ayr, onYuz, pts, 0.0035, 0.0052, 0.0015); }
    }
    ayr.ayar('#f2f7ff', M.LED, K.GUNDUZ);
    { const pts = []; for (let q = 0; q <= n; q++) pts.push([-gx + 2 * gx * q / n, gy1 - 0.008]); yuzSerit(ayr, onYuz, pts, 0.0045, 0.006, 0.001); }
    ayr.ayar(KIRMIZI, M.PARLAK_SIYAH);
    { const pts = []; for (let q = 0; q <= n; q++) pts.push([-gx + 2 * gx * q / n, gy0 + 0.005]); yuzSerit(ayr, onYuz, pts, 0.0045, 0.0062, 0.001); }
    for (const s of [1, -1]) { const yol = []; const nn = [2, 6, 16][L]; for (let q = 0; q <= nn; q++) { const fi = F0 + (F1 - 0.14 - F0) * q / nn; yol.push([fi, fAlt(fi) + 0.005]); } onSerit(ayr, s, yol, 0.0042, 0.0062, 0.001); }
  }
  // Petek desen: yüz (ya da ışın yaması) üstünde altıgen parlak siyah hücreler (aralarından koyu zemin görünür)
  const petek = (noktaFn, u0, u1, v0, v1, r, ofs) => {
    const dx = r * 1.78, dy = r * 1.55;
    for (let j = 0, yy = v0 + r; yy < v1 - r * 0.8; j++, yy += dy) {
      for (let xx = u0 + r + (j % 2) * dx * 0.5; xx < u1 - r * 0.8; xx += dx) {
        const K6 = [];
        for (let q = 0; q < 6; q++) { const a = Math.PI / 6 + q * Math.PI / 3; const h = noktaFn(xx + Math.cos(a) * r, yy + Math.sin(a) * r * 0.92); if (!h) { K6.length = 0; break; } K6.push({ p: [h.p[0] + h.n[0] * ofs, h.p[1] + h.n[1] * ofs, h.p[2] + h.n[2] * ofs], n: h.n }); }
        if (K6.length < 6) continue;
        const sira = (a, b, c) => { const ux = b.p[0] - a.p[0], uy = b.p[1] - a.p[1], uz = b.p[2] - a.p[2], vx = c.p[0] - a.p[0], vy = c.p[1] - a.p[1], vz = c.p[2] - a.p[2]; return (uy * vz - uz * vy) * a.n[0] + (uz * vx - ux * vz) * a.n[1] + (ux * vy - uy * vx) * a.n[2] > 0; };
        for (let q = 1; q < 5; q++) { const a = K6[0], b = K6[q], c = K6[q + 1]; if (sira(a, b, c)) ayr.ucgen(a.p, b.p, c.p, a.n, b.n, c.n); else ayr.ucgen(a.p, c.p, b.p, a.n, c.n, b.n); }
      }
    }
  };
  // Alt ızgara: plakanın arkasında geniş, aşağı doğru genişleyen yamuk; koyu zemin + petek desen + parlak siyah çerçeve
  {
    const yA = 0.262, yB = 0.545;
    const sinir = (yy) => { const h = 0.42 + (yB - yy) * 0.30; return [-h, h]; };
    ayr.ayar('#060707', M.DOKULU);
    yuzeyIzgara(ayr, onYuz, 0, 0, yA, yB, [4, 8, 22][L], [2, 4, 10][L], 0.0035, sinir);
    if (L === 2) {
      ayr.ayar('#202226', M.PARLAK_SIYAH);
      const hMax = sinir(yA)[1];
      petek((x, yy) => (Math.abs(x) < sinir(yy)[1] - 0.015 ? onYuz.nokta(x, yy) : null), -hMax, hMax, yA + 0.004, yB - 0.004, 0.0155, 0.0065);
      const kose = [[-sinir(yB)[1], yB], [sinir(yB)[1], yB], [sinir(yA)[1], yA], [-sinir(yA)[1], yA], [-sinir(yB)[1], yB]];
      const dense = []; for (let q = 0; q < kose.length - 1; q++) for (let u = 0; u < 12; u++) dense.push([kose[q][0] + (kose[q + 1][0] - kose[q][0]) * u / 12, kose[q][1] + (kose[q + 1][1] - kose[q][1]) * u / 12]);
      dense.push(kose[0]);
      ayr.ayar('#0d0e10', M.PARLAK_SIYAH);
      yuzSerit(ayr, onYuz, dense, 0.012, 0.007, 0.005);
    }
  }
  // Yan hava girişleri (köşeden yana döner): büyük koyu yuva, petek desen, köşegen dizili beş LED sis lambası; üstünde ve iç
  // kenarında gövde renkli bıçak
  {
    const G0 = 0.64, G1 = 0.98;
    const gUst = (fi) => 0.585 - (fi - G0) * 0.13, gAlt = (fi) => 0.262 + (fi - G0) * 0.05;
    for (const s of [1, -1]) {
      onYama(s, G0, G1, gAlt, gUst, 0, 1, [2, 4, 14][L], [2, 4, 12][L], 0.004, '#060707', M.DOKULU);
      if (L > 0) { // parlak siyah çerçeve
        const nB = [0, 4, 10][L], yol = [];
        for (let q = 0; q <= nB; q++) yol.push([G0, gAlt(G0) + (gUst(G0) - gAlt(G0)) * q / nB]);
        for (let q = 1; q <= nB; q++) { const fi = G0 + (G1 - 0.02 - G0) * q / nB; yol.push([fi, gUst(fi)]); }
        const [P, N] = isinYol(s, yol);
        ayr.ayar('#0d0e10', M.PARLAK_SIYAH);
        ayr.serit(P, N, 0.012, 0.006, L === 2 ? 0.004 : 0);
      }
      if (L === 2) {
        ayr.ayar('#1c1e22', M.PARLAK_SIYAH);
        petek((fi, yy) => (yy > gAlt(fi) + 0.012 && yy < gUst(fi) - 0.012 ? onN(fi, yy, s) : null), G0 + 0.01, G1 - 0.01, 0.27, 0.58, 0.021, 0.0075);
      }
      if (L > 0) { // LED sis lambaları: köşegen dizili beş küçük kare
        for (let q = 0; q < 5; q++) {
          const fi = G0 + 0.08 + q * 0.04, h = onN(fi, gAlt(fi) + (gUst(fi) - gAlt(fi)) * (0.30 + q * 0.09), s);
          if (!h) continue;
          const p = new THREE.Vector3(...h.p), n = new THREE.Vector3(...h.n);
          const mt = new THREE.Matrix4().compose(p.clone().addScaledVector(n, 0.011), new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), n), new THREE.Vector3(1, 1, 1));
          ayr.ayar('#e9eef4', M.LENS, K.GUNDUZ);
          ayr.geo(new THREE.CircleGeometry(0.0135, 4, Math.PI / 4), mt);
        }
      }
    }
  }
  // Ön dudak (splitter): tamponun altında boydan boya parlak siyah, hafif öne çıkık
  {
    ayr.ayar('#0b0c0d', M.PARLAK_SIYAH);
    const pts = []; const n = [4, 8, 24][L];
    for (let q = 0; q <= n; q++) { const x = -0.70 + 1.40 * q / n; if (onYuz.vurur(x, 0.245) && onYuz.vurur(x, 0.262)) pts.push([x, 0.245]); }
    yuzSerit(ayr, onYuz, pts, 0.034, 0.006, az ? 0 : 0.02);
  }

  // ============================ 5) ARKA YÜZ (stoplar, bagaj kapağı, difüzör, egzozlar) ============================
  const stopNoktalari = [];
  {
    // Stoplar: ince, arka yüzden köşeyi dolaşıp yana sarılan füme LED stoplar; üst LED çizgi, iç uçta aşağı kıvrılan ışık imzası,
    // alt ince çizgi, sinyal ve geri vites, şeffaf kapak (park lambasında hafif, frende güçlü parlar)
    const AC = { cx: 0.40, cz: zm(-1.50) };
    const S0 = 0.20, S1 = 1.24;
    const sUst = (fi) => 0.958 - Math.max(0, fi - 0.85) * 0.05;
    const sAlt = (fi) => 0.828 + Math.min(1, Math.max(0, (fi - S0) / (S1 - S0))) ** 1.2 * 0.075;
    const arN = (fi, yy, s, ofs = 0) => isinNokta(arkaIsin, AC.cx, AC.cz, -1, fi, yy, s, ofs);
    const arYama = (s, f0, f1, alt, ust, v0, v1, nu, nv, ofs, renkY, m, kanal = K.YOK, camR = null) => isinYama(ayr, arkaIsin, AC.cx, AC.cz, -1, s, f0, f1, alt, ust, v0, v1, nu, nv, ofs, renkY, m, kanal, camR);
    const arSerit = (s, yol, gen, ofs, kal = 0) => isinSerit(ayr, arkaIsin, AC.cx, AC.cz, -1, s, yol, gen, ofs, kal);
    const vY = (fi, v) => sAlt(fi) + (sUst(fi) - sAlt(fi)) * v;
    for (const s of [1, -1]) {
      const nu = [3, 6, 20][L], nv = [1, 2, 4][L], nC = [2, 3, 12][L];
      arYama(s, S0, S1, sAlt, sUst, 0, 1, nu, nv, 0.003, '#24050a', M.LENS, K.STOP);
      const hat = (f0, f1, v) => { const r = []; for (let q = 0; q <= nC; q++) { const fi = f0 + (f1 - f0) * q / nC; r.push([fi, vY(fi, v)]); } return r; };
      ayr.ayar('#ff2228', M.LED, K.STOP);
      arSerit(s, hat(S0 + 0.03, S1 - 0.06, 0.80), 0.009, 0.0056, 0.001);
      arSerit(s, hat(S0 + 0.16, S1 - 0.18, 0.22), 0.006, 0.0056, 0.001);
      arSerit(s, [[S0 + 0.03, vY(S0 + 0.03, 0.80)], [S0 + 0.05, vY(S0 + 0.05, 0.50)], [S0 + 0.10, vY(S0 + 0.10, 0.26)], [S0 + 0.16, vY(S0 + 0.16, 0.22)]], 0.008, 0.0056, 0.001);
      arYama(s, 0.74, 1.02, sAlt, sUst, 0.40, 0.62, 3, 1, 0.005, '#ff9a24', M.LED, s > 0 ? K.SOL : K.SAG); // sinyal
      arYama(s, 0.46, 0.62, sAlt, sUst, 0.40, 0.62, 2, 1, 0.005, '#f2f2ee', M.LED, K.GERI);                    // geri vites
      if (L === 2) arYama(s, S0, S1, sAlt, sUst, 0, 1, 14, 3, 0.012, null, null, K.YOK, [0.6, 0.55, 0.58, 0.16]); // füme şeffaf kapak
      const h = arN(0.62, vY(0.62, 0.55), s);
      stopNoktalari.push(h ? { x: h.p[0], y: h.p[1], z: h.p[2] - 0.02 } : { x: s * 0.70, y: 0.89, z: Z_ARKA_KAP - 0.08 });
    }
    // stopun iç kenarı (bagaj kapağı çizgisi bunu izler)
    const icKenarX = (yy) => { const h = arN(S0, Math.min(sUst(S0), Math.max(sAlt(S0), yy)), 1); return h ? h.p[0] : 0.52; };
    const ya = sAlt(S0);
    // bagaj kapağı birleşim çizgileri (stopların iç kenarı boyunca aşağı, tampon üstünde yatay) + kol + plaka lambası
    if (L > 0) {
      ayr.ayar('#07080a', M.SIYAH);
      for (const s of [1, -1]) {
        const pts = []; for (let q = 0; q <= 6; q++) { const yy = 0.975 - (0.975 - 0.60) * q / 6; pts.push([s * (yy > ya ? icKenarX(yy) - 0.016 : 0.478), yy]); }
        yuzSerit(ayr, arkaYuz, pts, 0.004, 0.0015);
      }
      const pts = []; for (let q = 0; q <= 10; q++) pts.push([-0.478 + 0.956 * q / 10, 0.60]);
      yuzSerit(ayr, arkaYuz, pts, 0.004, 0.0015);
      ayr.ayar('#101113', M.PARLAK_SIYAH);
      yuzSerit(ayr, arkaYuz, [[-0.12, 0.768], [0, 0.768], [0.12, 0.768]], 0.024, 0.003, az ? 0 : 0.006);
    }
    // arka tampon: üst birleşim çizgisi, köşelerde ince reflektörler, parlak siyah difüzör (dikey kanatçıklı), iki yanda egzoz
    if (L > 0) {
      ayr.ayar('#07080a', M.SIYAH);
      const pts = []; for (let q = 0; q <= 16; q++) pts.push([-0.80 + 1.60 * q / 16, 0.585]);
      yuzSerit(ayr, arkaYuz, pts, 0.004, 0.0015);
    }
    const dfx = (yy) => { const h = 0.70 - Math.max(0, 0.36 - yy) * 0.9; return [-h, h]; };
    ayr.ayar('#0c0d0f', M.PARLAK_SIYAH);
    yuzeyIzgara(ayr, arkaYuz, 0, 0, 0.318, 0.445, [4, 8, 24][L], [1, 1, 3][L], 0.003, dfx);
    if (L > 0) {
      ayr.ayar('#1b1d21', M.PARLAK_SIYAH);
      for (const x of [-0.30, -0.12, 0.12, 0.30]) yuzSerit(ayr, arkaYuz, [[x, 0.325], [x, 0.37], [x, 0.415]], 0.008, 0.004, az ? 0 : 0.03);
      ayr.ayar('#d8dbe0', M.SATEN);
      { const p = []; for (let q = 0; q <= 16; q++) p.push([-0.68 + 1.36 * q / 16, 0.443]); yuzSerit(ayr, arkaYuz, p, 0.004, 0.0045, 0.001); }
    }
    for (const s of [1, -1]) {
      ayr.ayar('#6a0a0e', M.LENS);
      yuzSerit(ayr, arkaYuz, [[s * 0.64, 0.505], [s * 0.70, 0.505], [s * 0.76, 0.505]], 0.016, 0.004, az ? 0 : 0.003);
    }
    if (L > 0) { // egzozlar: iki yanda yuvarlak krom uç, içi koyu
      for (const s of [1, -1]) {
        const x = s * 0.52, yy = 0.365, zr = arkaYuz.z(0.52, 0.365);
        const prof = [[0.040, 0.0], [0.044, 0.005], [0.044, 0.12], [0.036, 0.12], [0.035, 0.008]].map(([r, d]) => new THREE.Vector2(r, d));
        ayr.ayar('#c9cdd2', M.KROM);
        ayr.geo(new THREE.LatheGeometry(az ? [prof[0], prof[2], prof[3]] : prof, az ? 10 : 20).rotateX(Math.PI / 2).translate(x, yy, zr - 0.028));
        ayr.ayar('#050505', M.SIYAH);
        ayr.geo(new THREE.CircleGeometry(0.036, az ? 10 : 20).rotateY(Math.PI).translate(x, yy, zr - 0.02));
      }
    }
  }

  // ============================ 6) PLAKALAR ============================
  const plakaYerleri = [];
  {
    const yOn = 0.395, yAr = 0.672;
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
  const yTaban = 0.27;
  const korunan = new Set();
  const icAg = new Ag(), lamAg = new Ag();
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
  let kok = null;
  if (!sade) {
    kok = kokpitKur({
      ic, grup, korunan, mobil, az,
      cfg: {
        goz: GOZ, yTaban, zCamAlt: Z_CAM_ON,
        camTabanY: (x) => { const zc = Z_CAM_ON + 0.012, k = kesit(zc); return ustNokta(zc, Math.min(Math.abs(x), k.xb - 0.004)); },
        duvarX, yBel: (z) => PR.yb(Math.max(Z_CAM_ARKA, Math.min(Z_CAM_ON, z))), zKapiArka: BOLMELER[0].z - BOLMELER[0].w / 2,
        zZeminArka: zm(-1.36), yTavan: PR.ycl(Z_CAM_UST - 0.12) - 0.03, zOnCamUst: Z_CAM_UST,
        direksiyonR: 0.182, direksiyonIleri: 0.60, direksiyonAsagi: 0.32, kolonEgim: 0.40, maxKmh: 260, maxRpm: 7000,
        tema: { vurgu: KIRMIZI, ortam: '#ff3326', dikis: '#c0141d', koltukYan: '#141518', koltukOrta: '#2b2c31', desen: KUMAS_DESEN, tavan: TAVAN_R, torpido: TORP },
      },
    });
  }
  const icSon = aracIciKur(grup, korunan, icAg, lamAg, ayrM, lamba.mat, {
    tur: 'sportif', goz: GOZ, en: 1.46, yTaban, yCamAlt: 0.98, yTavan: 1.37, zOnCamAlt: 0.62, zOnCamUst: Z_CAM_UST,
    direksiyonR: 0.182, direksiyonIleri: 0.60, direksiyonAsagi: 0.32, kolonEgim: 0.40, maxKmh: 260, maxRpm: 7000,
    yalnizSurucu: true, ibreler: kok?.ibreler, icGorunum: kok?.icGorunum, koltuklarDisarda: true, tavansiz: true,
  }, sec);
  if (kok) kok.direksiyonuGiydir(icSon.direksiyon);
  if (!sade) { // sade sürümde camlar opak: iç görünmez
    ic.agAktar(icAg);
    ayr.agAktar(lamAg, { lamba: true, malzeme: M.LENS });
  }

  if (!sade) {
    // --- Arka sıra (60/40, yanaklı): oturak, sırtlık, üç başlık; arka tekerlek havuzları arasında ---
    {
      const zR = zm(-1.12), yR = yTaban + 0.06, sg = az ? 1 : 2;
      ic.ayar('#151619', M.DERI);
      ic.yKutu(0.22, yR + 0.12, zR + 0.04, 0.72, 0.16, 0.50, 0.045, sg);
      ic.yKutu(-0.36, yR + 0.12, zR + 0.04, 0.42, 0.16, 0.50, 0.045, sg);
      const egim = new THREE.Matrix4().makeRotationX(-0.26);
      const m = (dx, dy, dz) => new THREE.Matrix4().makeTranslation(dx, yR + 0.20, zR - 0.22).multiply(egim).multiply(new THREE.Matrix4().makeTranslation(0, dy, dz));
      ic.yKutu(0, 0, 0, 0.72, 0.56, 0.11, 0.04, sg, m(0.22, 0.27, 0));
      ic.yKutu(0, 0, 0, 0.42, 0.56, 0.11, 0.04, sg, m(-0.36, 0.27, 0));
      for (const x of [0.38, 0.0, -0.38]) {
        const mm = new THREE.Matrix4().makeTranslation(x, 0, 0).multiply(m(0, 0.64, -0.01));
        ic.yKutu(0, 0, 0, 0.24, 0.12, 0.09, 0.035, sg, mm);
      }
      if (!az) {
        ic.ayar(KUMAS_R, M.KUMAS);
        ic.geo(new THREE.BoxGeometry(0.58, 0.36, 0.006), m(0.22, 0.27, 0.057));
        ic.geo(new THREE.BoxGeometry(0.30, 0.36, 0.006), m(-0.36, 0.27, 0.057));
        ic.ayar('#c0141d', M.DERI);
        for (const x of [0.22 - 0.30, 0.22 + 0.30, -0.36 - 0.16, -0.36 + 0.16]) ic.geo(new THREE.BoxGeometry(0.003, 0.36, 0.003), m(x, 0.27, 0.06));
      }
    }
    // --- Bagaj: taban, yan döşeme, bagaj rafı (bel hizasında; arka camdan görünür) ---
    {
      ic.ayar(HALI_R, M.HALI);
      ic.kutu(-0.68, 0.68, 0.38, 0.40, Z_CAM_ARKA - 0.02, zm(-1.38));
      ic.ayar('#1b1c1f', M.PLASTIK);
      const zr0 = zm(-1.40), zr1 = Z_CAM_ARKA - 0.03, yr = PR.yb(zr0) + 0.02;
      const k0 = kesit(zr0), k1 = kesit(zr1);
      ic.dortgen([k0.xb - 0.05, yr, zr0], [-(k0.xb - 0.05), yr, zr0], [-(k1.xb - 0.05), yr + 0.01, zr1], [k1.xb - 0.05, yr + 0.01, zr1], [0, 1, 0]);
      ic.dortgen([k0.xb - 0.05, yr - 0.008, zr0], [k1.xb - 0.05, yr - 0.002, zr1], [-(k1.xb - 0.05), yr - 0.002, zr1], [-(k0.xb - 0.05), yr - 0.008, zr0], [0, -1, 0]);
    }
    // --- Arka kapı döşemeleri + kabin iç duvarları (B direğinden arka sıranın arkasına; arka tekerlek havuzu) ---
    {
      const n = [3, 5, 12][L];
      const z0 = BOLMELER[0].z - BOLMELER[0].w / 2 + 0.005, z1 = zm(-1.40);
      const hv = KEMER[1], hvOn = hv.zw + hv.r + 0.07, hvArka = Math.max(z1, hv.zw - hv.r - 0.07), hvY = R_TEKER + hv.r + 0.03;
      const zler = [];
      for (let q = 0; q <= n; q++) zler.push(z0 + (z1 - z0) * q / n);
      zler.push(hvOn, hvArka);
      zler.sort((a, b) => b - a);
      for (let q = zler.length - 1; q > 0; q--) if (zler[q - 1] - zler[q] < 0.02) zler.splice(q, 1);
      for (const s of [1, -1]) {
        for (let q = 0; q < zler.length - 1; q++) {
          const za = zler[q], zb = zler[q + 1];
          const ka = kesit(za), kb = kesit(zb);
          const xa = s * (ka.xb - 0.035), xbb = s * (kb.xb - 0.035);
          const nn = [-s, 0, 0];
          const quad = (p0, p1, p2, p3, renkQ, m, kk = K.YOK) => { ic.ayar(renkQ, m, kk); if (s > 0) ic.dortgen(p0, p1, p2, p3, nn); else ic.dortgen(p0, p3, p2, p1, nn); };
          const ya0 = ka.yb - 0.012, yb0 = kb.yb - 0.012;
          const icinde = (za + zb) / 2 < hvOn && (za + zb) / 2 > hvArka;
          const altA = icinde ? hvY : yTaban, altB = altA;
          ic.ayar(TORP, M.YUMUSAK);
          const u1 = [s * ka.xb, ka.yb - 0.002, za], u2 = [s * kb.xb, kb.yb - 0.002, zb];
          if (s > 0) ic.dortgen(u1, u2, [xbb, yb0, zb], [xa, ya0, za], [0, 1, 0]); else ic.dortgen(u1, [xa, ya0, za], [xbb, yb0, zb], u2, [0, 1, 0]);
          quad([xa, ya0, za], [xbb, yb0, zb], [xbb, yb0 - 0.06, zb], [xa, ya0 - 0.06, za], TORP, M.YUMUSAK);
          quad([xa, ya0 - 0.06, za], [xbb, yb0 - 0.06, zb], [xbb, yb0 - 0.066, zb], [xa, ya0 - 0.066, za], '#ff3326', M.LED, K.IC);
          quad([xa, ya0 - 0.066, za], [xbb, yb0 - 0.066, zb], [xbb, yb0 - 0.26, zb], [xa, ya0 - 0.26, za], KUMAS_R, M.ALCANTARA);
          const yk0 = Math.max(altA, ya0 - 0.30), yk1 = Math.max(altB, yb0 - 0.30);
          quad([xa, ya0 - 0.26, za], [xbb, yb0 - 0.26, zb], [xbb, Math.max(yk1, yb0 - 0.30), zb], [xa, Math.max(yk0, ya0 - 0.30), za], '#18191c', M.DERI);
          quad([xa, yk0, za], [xbb, yk1, zb], [xbb, altB, zb], [xa, altA, za], PLASTIK_R, M.PLASTIK);
          if (altA > yTaban + 0.01) {
            const xi = s * 0.585;
            ic.ayar(PLASTIK_R, M.PLASTIK);
            if (s > 0) ic.dortgen([xi, altA, za], [xi, altB, zb], [xbb, altB, zb], [xa, altA, za], [0, 1, 0]); else ic.dortgen([xi, altA, za], [xa, altA, za], [xbb, altB, zb], [xi, altB, zb], [0, 1, 0]);
            quad([xi, altA, za], [xi, altB, zb], [xi, yTaban, zb], [xi, yTaban, za], PLASTIK_R, M.PLASTIK);
            for (const [zz, xw, yon] of [[za, xa, 1], [zb, xbb, -1]]) {
              if (Math.abs(zz - hvOn) > 1e-6 && Math.abs(zz - hvArka) > 1e-6) continue;
              const Pq = [[xi, yTaban, zz], [xw, yTaban, zz], [xw, hvY, zz], [xi, hvY, zz]], nz = [0, 0, -yon];
              ic.ayar(PLASTIK_R, M.PLASTIK);
              if ((s > 0) === (yon > 0)) ic.dortgen(Pq[0], Pq[3], Pq[2], Pq[1], nz); else ic.dortgen(Pq[0], Pq[1], Pq[2], Pq[3], nz);
            }
          }
        }
      }
    }
    // --- Ayna üçgeni (yan camın ön alt köşesi, içeriden siyah; tweeter) ---
    for (const s of [1, -1]) {
      const zA0 = Z_CAM_ON - 0.03, zA1 = zm(0.58) - 0.06, yb0 = PR.yb(zA0), yb1 = PR.yb(zA1);
      const p0 = [s * (camX(zA0, yb0 + 0.006) - 0.012), yb0 + 0.006, zA0];
      const p1 = [s * (camX(zA1, yb1 + 0.006) - 0.012), yb1 + 0.006, zA1];
      const yU = yb0 + 0.13, p2 = [s * (camX(zA0 - 0.02, yU) - 0.012), yU, zA0 - 0.02];
      ic.ayar('#111214', M.DOKULU);
      if (s > 0) ic.ucgen(p0, p2, p1, [-1, 0, 0]); else ic.ucgen(p0, p1, p2, [1, 0, 0]);
      if (!az) {
        const c = [(p0[0] * 2 + p1[0] + p2[0]) / 4 - s * 0.004, (p0[1] * 2 + p1[1] + p2[1]) / 4, (p0[2] * 2 + p1[2] + p2[2]) / 4];
        const mt = new THREE.Matrix4().makeRotationY(-s * Math.PI / 2).setPosition(...c);
        ic.ayar('#08090a', M.DOKULU); ic.geo(new THREE.CircleGeometry(0.018, 14), mt);
        ic.ayar('#8f959c', M.SATEN); ic.geo(new THREE.TorusGeometry(0.019, 0.002, 4, 14), mt);
      }
    }
  }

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
    tekerIM.name = 'sportif_tekerler';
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
  boyaMesh.name = 'sportif_boya'; boyaMesh.castShadow = true; boyaMesh.receiveShadow = true;
  const birlesik = new Yigin();
  birlesik.ekle(ayr); birlesik.ekle(ic);
  const ayrMesh = new THREE.Mesh(birlesik.geometri(), ayrM);
  ayrMesh.name = 'sportif_ayrinti'; ayrMesh.castShadow = !mobil; ayrMesh.receiveShadow = true;
  grup.add(boyaMesh, ayrMesh);
  let plakaMesh = null;
  const ortamListe = [[boyaM, 1.0], [ayrM, 1.0]];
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
    camMesh.name = 'sportif_cam'; camMesh.renderOrder = 2; camMesh.castShadow = false; camMesh.receiveShadow = false;
    plakaMesh = new THREE.Mesh(plakaGeo, plakaMalz(plakaYazi));
    plakaMesh.name = 'sportif_plaka'; plakaMesh.castShadow = false;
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
    farNoktalari,
    stopNoktalari,
    surusAyar: { ...(bilgi?.surusAyar ?? SPORTIF_SURUS), tekerYaricap: R_TEKER, aks: ON_AKS - ARKA_AKS },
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