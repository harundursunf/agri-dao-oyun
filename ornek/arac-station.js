// Emektar Station (köşeli köy station'ı, 5 kapılı): markasız, özgün tasarım. Örnek alınan sınıf: 1980'lerin ucuz, sağlam aile
// station'ları (dik cam evi, düz kaput, krom çerçeveli dikdörtgen farlar, krom ızgara çıtaları ve köşeyi dolanan krom tamponlar,
// köşede dikey stoplar, sac jant ve krom göbek, port bagaj). Logo, amblem ya da tanınır bir model ayrıntısı yok.
// Gövde altyapısı arac-sportif.js ile aynı yöntem (kesitlerden pürüzsüz loft, oyulmuş jant kemerleri, cam evi bölgeleri, yüzeye
// sarılan farlar ve stoplar); ölçüler: boy ~4,40, en 1,65, yükseklik 1,43 (port bagajla 1,50), dingil 2,52, 165/80 R13.
// İç: arac-kokpit.js klasik düzen (ibreli gösterge, düz vites, el freni kolu) + arac-ic.js (sürücü, eller, direksiyon) + arka sıra,
// bagaj örtüsü.
// Çizim: boya, ayrıntı (dış + lamba + iç), cam, tekerlek (4 örnek), plaka, direksiyon, eller, 2 ön kol, kafa = 10.
// Sade (sec.ic === false: trafik, park, galeri): boya + ayrıntı = 2 çizim.
// Sözleşme (araclar-modeller.js ile aynı): stationOlustur({ mobil, renk, plaka, ic, plakaMalzemesi }, bilgi?) → arac-sportif.js'teki gibi.
// Yerel eksenler: +Z ileri, +X sol (sürücü), +Y yukarı; lastiklerin altı tam y = 0.
import * as THREE from './lib/three.module.js';
import { C, lambaMalzemesiKur, MALZ } from './arac-ic.js';
import {
  egri, kuvvet, yumusak, yumusakMin, bez, M, K, Yigin, yerYansimasi, ayrintiMalzemesi, tekerMalzemesi, ortamBagla,
  plakaYedekMalzeme, izgaraNormal, hucreYaz, yuzHaritasi,
} from './arac-ortak.js';
import { icMekanKur, icYiginHazirla, yanAynaKur, arkaBolumKur, camDudagi, aynaZ } from './arac-ic-kur.js';

// 1.020 kg, küçük benzinli motor: ağır hızlanır, 104 km/sa; yumuşak süspansiyon, ağır direksiyon
export const STATION_SURUS = { maxHiz: 29, ivme: 7.8, fren: 14.5, donus: 0.94, agirlik: 1020, yerdenYukseklik: 0.17, tekerYaricap: 0.30, aks: 2.52 };

// ---------------------------------------------------------------------------------------------
// Ölçüler (m)
// ---------------------------------------------------------------------------------------------
const ON_AKS = 1.30, ARKA_AKS = -1.22, R_TEKER = 0.30;
const IZ_ON = 0.690, IZ_ARKA = 0.685;
const KEMER = [{ zw: ON_AKS, r: 0.345, xi: 0.50 }, { zw: ARKA_AKS, r: 0.345, xi: 0.56 }];
const Z_ON_KAP = 1.97, RC_ON = 0.06, M_ON = 8, YM_ON = 0.56;        // burun: düz ve dik ön yüz → uç z = 2.03
const Z_ARKA_KAP = -2.19, RC_ARKA = 0.045, M_ARKA = 8, YM_ARKA = 0.60; // kuyruk: dik bagaj kapağı → uç z ≈ -2.235
const Z_CAM_ON = 0.66, Z_CAM_ARKA = -2.175;                         // ön cam tabanı, arka cam tabanı
const Z_CAM_UST = 0.20, Z_ARKA_CAM_UST = -1.975;                    // ön cam üstü, arka cam üstü
// ince direkler: B ve C gövde renginde, ön kelebek camın krom çıtası
const BOLMELER = [{ z: -0.28, w: 0.075, tur: 'boya' }, { z: -1.03, w: 0.060, tur: 'boya' }, { z: 0.27, w: 0.016, tur: 'cita' }];
const Z_C = -1.975, EGIM_C = 7;                                     // D direği: yan cam üst sınırı (dik)
const GOZ = [0.36, 1.150, -0.38];

// Renkler
const KROM_R = '#d3d6da', SIYAH_R = '#0c0d0f', LASTIK_R = '#101113', JANT_R = '#a9adb2', LASTIK_SERIT = '#15161a';
const TAVAN_R = '#a59b88', DIREK_R = '#978d7b', HALI_R = '#2a221c', KUMAS_R = '#5b4836', PLASTIK_R = '#2a2420', TORP = '#2d2723';

// ---------------------------------------------------------------------------------------------
// Gövde profilleri (z → değer; z artan sırada)
// ---------------------------------------------------------------------------------------------
const PR = {
  w: egri([[-2.19, 0.795], [-2.0, 0.808], [-1.6, 0.819], [-1.0, 0.824], [0, 0.825], [1.0, 0.824], [1.5, 0.815], [1.8, 0.804], [1.97, 0.788]]),
  yc: egri([[-2.19, 0.645], [-1.0, 0.640], [1.0, 0.630], [1.97, 0.615]]),
  ybot: egri([[-2.19, 0.345], [-1.95, 0.285], [-1.62, 0.215], [-1.0, 0.195], [1.0, 0.195], [1.55, 0.215], [1.80, 0.265], [1.97, 0.315]]),
  ins: egri([[-2.19, 0.056], [-1.6, 0.052], [-0.5, 0.050], [0.66, 0.050], [1.0, 0.046], [1.97, 0.044]]),
  yb: egri([[-2.19, 0.902], [-1.5, 0.906], [-0.5, 0.902], [0.3, 0.894], [0.66, 0.884], [1.2, 0.864], [1.6, 0.847], [1.85, 0.832], [1.97, 0.820]]),
  al: egri([[-2.19, 0.55], [-2.1, 0.26], [0.45, 0.24], [0.66, 0.42], [0.90, 0.78], [1.97, 0.85]]),
  yt: egri([[-2.19, 0.914], [-2.0, 0.925], [0.5, 0.925], [0.66, 0.914], [1.2, 0.893], [1.6, 0.873], [1.85, 0.852], [1.97, 0.836]]),
  nl: egri([[-2.19, 8], [1.97, 8]]),
  lu: egri([[-2.19, 0.06], [0.6, 0.10], [0.95, 0.045], [1.97, 0.04]]),
  yk: egri([[-2.19, 0.22], [1.97, 0.20]]),
  // kabin
  ycl: egri([[-2.175, 0.918], [-2.15, 0.988], [-2.10, 1.123], [-2.05, 1.252], [-2.005, 1.350], [-1.97, 1.388], [-1.90, 1.405], [-1.5, 1.420], [-0.9, 1.430], [-0.4, 1.430], [0.0, 1.419], [0.14, 1.402], [0.21, 1.372], [0.30, 1.290], [0.42, 1.166], [0.54, 1.038], [0.66, 0.914]]),
  ag: egri([[-2.175, 0.27], [-1.9, 0.235], [0.1, 0.225], [0.4, 0.24], [0.66, 0.30]]),
  xt3: egri([[-2.175, 0.655], [-2.08, 0.628], [-1.975, 0.590], [-1.5, 0.580], [-0.5, 0.580], [0.1, 0.588], [0.21, 0.596], [0.45, 0.650], [0.66, 0.700]]),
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
function kabinBeta(z) { return Math.min(yumusak(Z_CAM_ON, Z_CAM_ON - 0.07, z), yumusak(Z_CAM_ARKA, Z_CAM_ARKA + 0.022, z)); }
function kabinN(k, ycl, ag, beta, t) {
  const u = ustN(k, t);
  if (beta <= 0) return u;
  const h = Math.max(0.001, ycl - k.yb), sa = Math.sin(ag), ca = Math.cos(ag);
  const c = bez([k.xb, k.yb], [k.xb - sa * 0.98 * h, k.yb + ca * 0.98 * h], [k.xb * 0.80, ycl], [0, ycl], t); // köşeli kesit: düz tavan, dik yanlar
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
// Tekerlek (merkez orijinde, eksen X, jant yüzü +X): 165/80 R13 yüksek yanaklı lastik, gümüş sac jant (12 delik, basık tabak),
// krom göbek kapağı ve ince krom jant halkası. L: 2 ayrıntılı, 1 telefon, 0 sade (trafik)
// ---------------------------------------------------------------------------------------------
function tekerYigini(L) {
  const y = new Yigin();
  const seg = [10, 14, 36][L];
  const torna = (prof, renk, m, segS = seg) => { // prof: [r, x] çiftleri → x ekseni etrafında döndür (içten dışa sıra: yüz +X'e bakar)
    y.ayar(renk, m);
    const g = new THREE.LatheGeometry(prof.map(([r, x]) => new THREE.Vector2(r, -x)), segS);
    g.rotateZ(Math.PI / 2); // eksen Y → X (profil y → -x)
    y.geo(g);
  };
  const W = 0.0825, RJ = 0.172, RD = R_TEKER; // yarı lastik genişliği, jant ve lastik yarıçapı
  const lp = L === 2
    ? [[RJ - 0.002, W * 0.90], [0.196, W * 1.00], [0.232, W * 1.08], [0.268, W * 1.04], [0.288, W * 0.88], [RD - 0.002, W * 0.62], [RD, W * 0.30], [RD, -W * 0.30], [RD - 0.002, -W * 0.62], [0.288, -W * 0.88], [0.268, -W * 1.04], [0.232, -W * 1.08], [0.196, -W], [RJ - 0.002, -W * 0.9]]
    : [[RJ - 0.002, W * 0.90], [0.245, W * 1.07], [RD, W * 0.6], [RD, -W * 0.6], [0.245, -W * 1.07], [RJ - 0.002, -W * 0.9]];
  torna(lp, LASTIK_R, M.LASTIK);
  if (L === 2) { // yanakta iki ince kabartma halka
    torna([[0.205, W * 1.028], [0.208, W * 1.062], [0.211, W * 1.045]], '#17181b', M.LASTIK);
    torna([[0.262, W * 1.050], [0.265, W * 1.075], [0.268, W * 1.045]], '#17181b', M.LASTIK);
    for (let i = 0; i < 36; i++) { // diş kanalları: sırtta enine koyu çizgiler
      const m = new THREE.Matrix4().makeRotationX(i / 36 * Math.PI * 2);
      y.ayar('#070809', M.LASTIK);
      for (const s of [-1, 1]) y.geo(new THREE.PlaneGeometry(0.044, 0.008).rotateX(-Math.PI / 2).rotateY(s * 0.35).translate(s * 0.040, RD + 0.0008, 0), m);
    }
  }
  // sac jant: ortası bombeli, delikli çukur, dışta kıvrık dudak
  const tabak = L === 2
    ? [[0.050, 0.046], [0.058, 0.058], [0.078, 0.064], [0.098, 0.060], [0.120, 0.048], [0.138, 0.038], [0.147, 0.040], [0.154, 0.054], [0.160, 0.068], [0.167, 0.077], [0.174, 0.074]]
    : [[0.0, 0.058], [0.085, 0.062], [0.138, 0.038], [0.154, 0.056], [0.174, 0.074]];
  torna(tabak, JANT_R, M.ALU_MAT);
  if (L > 0) torna([[0.163, 0.076], [0.168, 0.0815], [0.176, 0.0775], [0.177, 0.070]], KROM_R, M.KROM); // krom halka
  y.ayar('#0a0b0c', M.SIYAH);
  const nd = L === 0 ? 0 : 12, eg = 0.55; // delikler tabağın eğimine yatar
  for (let i = 0; i < nd; i++) {
    const m = new THREE.Matrix4().makeRotationX(i / nd * Math.PI * 2)
      .multiply(new THREE.Matrix4().makeTranslation(L === 2 ? 0.0505 : 0.0525, 0.119, 0)).multiply(new THREE.Matrix4().makeRotationZ(eg));
    y.geo(new THREE.CircleGeometry(0.0115, L === 2 ? 10 : 5).scale(1.25, 1, 1).rotateY(Math.PI / 2), m);
  }
  // krom göbek kapağı + dört bijon
  torna(L === 2 ? [[0, 0.0885], [0.018, 0.0875], [0.034, 0.083], [0.046, 0.074], [0.053, 0.062], [0.055, 0.050]] : [[0, 0.088], [0.040, 0.078], [0.055, 0.052]], KROM_R, M.KROM, [8, 10, 24][L]);
  torna([[0.160, -W * 0.95], [0.160, 0.02]], '#1e2024', M.JANT_KOYU, [8, 12, 24][L]); // arkadan bakınca jantın içi
  y.ayar('#17181b', M.JANT_KOYU);
  y.geo(new THREE.CircleGeometry(0.162, [8, 12, 24][L]).rotateY(-Math.PI / 2).translate(0.012, 0, 0));
  return y;
}

// ---------------------------------------------------------------------------------------------
// Ana kurucu
// ---------------------------------------------------------------------------------------------
export function stationOlustur(sec = {}, bilgi = null) {
  const mobil = !!sec.mobil;
  const sade = sec.ic === false;
  const L = sade ? (mobil ? 0 : 1) : (mobil ? 1 : 2); // ayrıntı düzeyi
  const az = L < 2;
  const renk = sec.renk ?? bilgi?.varsayilanRenk ?? '#3d8a86';
  const plakaYazi = sec.plaka ?? bilgi?.varsayilanPlaka ?? '04 ES 086';
  const plakaMalz = typeof sec.plakaMalzemesi === 'function' ? sec.plakaMalzemesi : plakaYedekMalzeme;

  const grup = new THREE.Group();
  grup.rotation.order = 'YXZ';
  grup.name = 'station';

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
  if (!sade) icYiginHazirla(ic);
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
      let en = 1; for (let i = 1; i < zs.length - 1; i++) if (Math.abs(zs[i] - tam) < Math.abs(zs[en] - tam)) en = i;
      if (Math.abs(zs[en] - tam) < 0.02) zs[en] = tam; else zs.push(tam);
    }
    zs.sort((a, b) => b - a);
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
  // Ön yüz eğimi: burunda (z > 1.80) üst kısım çok az geriye, tampon altı içe yatar
  {
    const zUc = Z_ON_KAP + RC_ON;
    for (let q = 0; q < satir * sutun; q++) {
      const y = pos[q * 3 + 1], z = pos[q * 3 + 2];
      if (z <= 1.80) continue;
      const t = yumusak(1.80, zUc, z);
      pos[q * 3 + 2] = z - t * (0.10 * Math.max(0, y - 0.58) + 0.35 * Math.max(0, 0.42 - y));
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
    let ny = 0; for (const q of vv) ny += nor[q * 3 + 1] / 4;
    if (ny < -0.62) { ayr.ayar('#111214', M.DOKULU); hucreYaz(ayr, pos, nor, sutun, i, j, ters); }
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
  const onIsin = isinKur((a, b, c) => Math.max(a, b, c) > 1.60);
  const arkaIsin = isinKur((a, b, c) => Math.min(a, b, c) < -1.85);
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
        const a = -1.80 + (i / n) * 3.6;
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
        const a0 = -1.80 + (i / n) * 3.6, a1 = -1.80 + ((i + 1) / n) * 3.6;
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
    if (L > 0) for (let z = Z_CAM_ARKA + 0.012; z < Z_ARKA_CAM_UST + 0.04; z += L === 2 ? 0.018 : 0.045) if (zs.every((q) => Math.abs(q - z) > 0.006)) zs.push(z); // dik arka cam: sık satır
    zs.sort((a, b) => b - a);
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
      const yA = f(tX(xt3 + 0.068 - 0.024 * yumusak(Z_CAM_UST, Z_CAM_UST + 0.55, z)))[1]; // ön direk incelir: kabinden görüş açılır
      const yTav = ycl - 0.078;
      const yC = k.yb + (z - Z_C) * EGIM_C;
      const yW = yumusakMin(yumusakMin(yA, yTav, 0.018), yC, 0.022);
      const y1 = k.yb + 0.016;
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
    const CAM_ON = [0.06, 0.075, 0.085, 0.24], CAM_YAN = [0.045, 0.055, 0.06, 0.38], CAM_KOYU = [0.042, 0.05, 0.055, 0.42];
    const CAM_ARKA = [0.042, 0.05, 0.055, 0.42], FRIT = [0.012, 0.012, 0.014, 0.94];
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
      if (b === 0) tur = 'bel';
      else if (b === 2) tur = 'cerceve';
      else if (b === 1) {
        const bl = BOLMELER.find((q) => zm < q.z + q.w / 2 && zm > q.z - q.w / 2);
        if (bl) tur = bl.tur;
        else tur = zm > BOLMELER[0].z ? 'cam_yan' : 'cam_yan_arka';
      } else if (b === 4) {
        if (zm > Z_CAM_UST) tur = 'cam_on';
        else if (zm > Z_ARKA_CAM_UST) tur = 'boya';
        else tur = 'cam_arka';
      }
      if (tur === 'cam_on' || tur === 'cam_arka') {
        // siyah seramik kenar (frit): camın kenar sütunu ve uç sıraları
        const on = tur === 'cam_on';
        const kenar = (!on && jj === ustIlk) || (on ? (zs[i] > Z_CAM_ON - 0.05 || zs[i + 1] < Z_CAM_UST + 0.035) : (zs[i] > Z_ARKA_CAM_UST - 0.012 || zs[i + 1] < Z_CAM_ARKA + 0.014));
        camHucre(i, j, L === 2 && kenar ? FRIT : on ? CAM_ON : CAM_ARKA);
      } else if (tur === 'cam_yan') camHucre(i, j, CAM_YAN);
      else if (tur === 'cam_yan_arka') camHucre(i, j, CAM_KOYU);
      else if (tur === 'boya') hucreYaz(boya, kp, kn, ks, i, j, kters);
      else if (tur === 'bel') { ayr.ayar(KROM_R, M.KROM); hucreYaz(ayr, kp, kn, ks, i, j, kters, 0.0025); }
      else if (tur === 'cerceve') { ayr.ayar(KROM_R, M.KROM); hucreYaz(ayr, kp, kn, ks, i, j, kters, 0.0015); }
      else { ayr.ayar(KROM_R, M.KROM); hucreYaz(ayr, kp, kn, ks, i, j, kters, 0.002); }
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
    // arka silecek: camın dibinde mafsal, kol cam boyunca sola yatık
    if (L > 0) {
      const pz = Z_CAM_ARKA + 0.010, t = (z, x) => { let lo = 0.3, hi = 1; for (let q = 0; q < 20; q++) { const m = (lo + hi) / 2; if (kabinNokta(z, m)[0] > x) lo = m; else hi = m; } return lo; };
      const p0 = kabinNokta(pz, 1), p1 = kabinNokta(pz + 0.032, t(pz + 0.032, 0.40));
      ayr.ayar('#121315', M.SIYAH);
      ayr.yKutu(0, p0[1] + 0.004, pz - 0.020, 0.044, 0.030, 0.034, 0.008, 1);
      ayr.boru([0, p0[1] + 0.006, pz - 0.034], [p1[0], p1[1], pz + 0.032 - 0.020], 0.0055, 5);
    }
  }

  // ============================ 3) YAN AYRINTILAR ============================
  // Kapı çizgileri, krom kollar, yakıt kapağı, krom çıtalı lastik koruma şeridi, eşik, aynalar, paçalıklar
  {
    ayr.ayar('#07080a', M.SIYAH);
    const g = 0.0050, c = [0.5, 0.7, 1][L], yAlt = 0.262, rK = 0.425;
    const ybAt = (z) => PR.yb(z) - 0.010;
    if (L > 0) {
      yolYan(ayr, [[0.585, ybAt(0.585)], [0.605, 0.62], [0.625, yAlt]], c, g, 0.0012);   // ön kapı ön kenarı
      yolYan(ayr, [[-0.28, ybAt(-0.28)], [-0.28, yAlt]], c, g, 0.0012);                  // ön / arka kapı arası
      const f0 = Math.asin((-1.03 - ARKA_AKS) / rK), yay = [[-1.03, ybAt(-1.03)], [-1.03, R_TEKER + rK * Math.cos(f0)]];
      for (let q = 1; q <= 10; q++) { const f = f0 + (1.66 - f0) * q / 10; yay.push([ARKA_AKS + rK * Math.sin(f), R_TEKER + rK * Math.cos(f)]); }
      yolYan(ayr, yay, c, g, 0.0012);                                                    // arka kapı arka kenarı, kemer çevresi
      yolYan(ayr, [[0.625, yAlt], [ARKA_AKS + rK * Math.sin(1.66), yAlt]], c, g, 0.0012); // kapı altları
    }
    // kapı kolları: koyu oyuk + krom çubuk kol
    for (const [za, zb] of [[-0.12, -0.24], [-0.88, -1.00]]) {
      const yk = 0.822, n = L === 2 ? 6 : 2;
      ayr.ayar('#0b0c0e', M.SIYAH);
      seritYan(ayr, (u, sag) => yanYuzey(za + (zb - za) * u, yk, sag), n, 0.030, 0.0012);
      ayr.ayar(KROM_R, M.KROM);
      seritYan(ayr, (u, sag) => yanYuzey(za + 0.004 + (zb - za - 0.008) * u, yk + 0.004, sag), n, 0.017, az ? 0.004 : 0.010, az ? 0 : 0.006);
      if (L === 2) for (const s of [1, -1]) { const h = yanYuzey(zb + 0.012, yk - 0.024, s < 0); ayr.geo(new THREE.CylinderGeometry(0.0085, 0.0085, 0.006, 12).rotateZ(Math.PI / 2).translate(h.p[0], h.p[1], h.p[2])); } // kilit
    }
    // yakıt kapağı (sağ arka çamurluk): yuvarlak kapak çizgisi, ortada kilitli krom tapa
    if (L === 2) {
      const zc = -1.72, yc = 0.765, rr = 0.058, P = [], N = [];
      ayr.ayar('#08090a', M.SIYAH);
      for (let q = 0; q <= 24; q++) { const a = (q / 24) * Math.PI * 2, h = yanYuzey(zc + Math.cos(a) * rr, yc + Math.sin(a) * rr, true); P.push(h.p); N.push(h.n); }
      ayr.serit(P, N, 0.004, 0.0012);
      const h = yanYuzey(zc, yc, true);
      ayr.ayar(KROM_R, M.KROM); ayr.geo(new THREE.CylinderGeometry(0.020, 0.024, 0.014, 16).rotateZ(Math.PI / 2).translate(h.p[0] - 0.005, h.p[1], h.p[2]));
    }
    // yan koruma şeridi: kemerlerde kesilen siyah lastik, ortasında krom çıta
    for (const [za, zb] of [[1.755, 1.545], [1.055, -0.975], [-1.465, -1.985]]) {
      const n = Math.max(1, Math.round((za - zb) / 0.12 * [0.4, 0.6, 1][L]));
      ayr.ayar(LASTIK_SERIT, M.PLASTIK);
      seritYan(ayr, (u, sag) => yanYuzey(za + (zb - za) * u, 0.600, sag), n, 0.044, 0.002, az ? 0 : 0.010);
      if (L > 0) { ayr.ayar(KROM_R, M.KROM); seritYan(ayr, (u, sag) => yanYuzey(za - 0.006 + (zb - za + 0.012) * u, 0.600, sag), n, 0.011, az ? 0.004 : 0.0128); }
    }
    // eşik: ince krom çıta, altında koyu bant
    ayr.ayar('#141517', M.DOKULU);
    seritYan(ayr, (u, sag) => yanYuzey(0.93 - 1.76 * u, 0.218, sag), [3, 6, 20][L], 0.05, 0.002, az ? 0 : 0.004);
    if (L > 0) { ayr.ayar(KROM_R, M.KROM); seritYan(ayr, (u, sag) => yanYuzey(0.93 - 1.76 * u, 0.248, sag), [3, 6, 20][L], 0.008, 0.003, az ? 0 : 0.002); }
    // kemer dudağı: ağız boyunca ince koyu bant (sac kıvrımı)
    if (L === 2) for (const km of KEMER) for (const s of [1, -1]) {
      const P = [], N = []; ayr.ayar('#1b1c1f', M.SIYAH);
      for (let q = 0; q <= 26; q++) { const a = -1.42 + 2.84 * q / 26, z = km.zw + Math.sin(a) * (km.r + 0.006), y = R_TEKER + Math.cos(a) * (km.r + 0.006); if (y < PR.ybot(z) + 0.02) continue; const h = yanYuzey(z, y, s < 0); P.push(h.p); N.push(h.n); }
      ayr.serit(P, N, 0.007, 0.0016);
    }
    // paçalıklar: tekerlerin arkasında siyah lastik
    ayr.ayar('#0f1012', M.LASTIK);
    for (const [zw, dz] of [[ON_AKS, 0.352], [ARKA_AKS, 0.352]]) for (const s of [1, -1]) ayr.kutu(s * 0.615, s * 0.800, 0.105, 0.300, zw - dz - 0.005, zw - dz + 0.005);
  }
  // Kaput birleşim çizgileri + kaput üstünde iki sırt çizgisi
  if (L > 0) {
    const zOnK = 1.955;
    for (const s of [1, -1]) {
      const P = [], N = [], P2 = [], N2 = [], n = [0, 8, 20][L];
      for (let q = 0; q <= n; q++) {
        const z = Z_CAM_ON + 0.09 + (zOnK - Z_CAM_ON - 0.09) * (q / n);
        const r = ustYuzey(z, (kesit(z).xb - 0.035) * s); P.push(r.p); N.push(r.n);
        const r2 = ustYuzey(z, (0.40 - 0.05 * q / n) * s); P2.push(r2.p); N2.push(r2.n);
      }
      ayr.ayar('#08090a', M.SIYAH); ayr.serit(P, N, 0.0048, 0.0012);
      if (L === 2) boya.serit(P2, N2, 0.022, 0.0010, 0.0045);
    }
    if (L === 2) for (const s of [1, -1]) { // yıkama memeleri
      const r = ustYuzey(Z_CAM_ON + 0.17, 0.24 * s);
      ayr.ayar('#101113', M.PARLAK_SIYAH);
      ayr.yKutu(r.p[0], r.p[1] + 0.004, r.p[2], 0.02, 0.012, 0.024, 0.004, 1);
    }
  }
  // Yan aynalar (arac-ic-kur.js): küçük siyah kabuk, sürücüye ayarlı cam; kabinde gerçek görüntü verir
  const yanAynalar = [];
  for (const s of [1, -1]) {
    const zC = aynaZ(GOZ, kesit(0.2).xb + 0.110), zA = zC + 0.120, k = kesit(zA), bx = k.xb, by = k.yb;
    ayr.ayar('#0f1012', M.PLASTIK); ayr.yKutu(s * (bx + 0.004), by + 0.018, zA + 0.01, 0.026, 0.034, 0.10, 0.008, 2);
    yanAynalar.push(yanAynaKur({ boya, ayr, s, c: [s * (bx + 0.110), by + 0.082, zC], kok: [s * (bx + 0.010), by + 0.026, zA + 0.01], goz: GOZ, w: 0.158, h: 0.096, az, sinyal: false, kose: 0.35, derin: 0.066, kabuk: ['#131416', M.PLASTIK] }));
  }
  // Port bagaj: iki boy boru, altı enine boru, ayaklar (saten alüminyum)
  if (!(sade && mobil)) {
    const tavanY = (z, x) => { const k = kesit(z), ycl = PR.ycl(z), ag = PR.ag(z), b = kabinBeta(z); let lo = 0, hi = 1; for (let q = 0; q < 22; q++) { const m = (lo + hi) / 2; if (kabinN(k, ycl, ag, b, m)[0] > x) lo = m; else hi = m; } return kabinN(k, ycl, ag, b, lo)[1]; };
    const zB0 = -0.06, zB1 = -1.80, xR = 0.520, n = [1, 3, 8][L], sg = [3, 4, 7][L], yR = (z) => tavanY(z, xR) + 0.075;
    ayr.ayar('#b9bdc2', M.SATEN);
    for (const s of [1, -1]) {
      const yol = []; for (let q = 0; q <= n; q++) { const z = zB0 + (zB1 - zB0) * q / n; yol.push([s * xR, yR(z), z]); }
      yol.unshift([s * xR, tavanY(zB0 + 0.10, xR) + 0.004, zB0 + 0.10]); yol.push([s * xR, tavanY(zB1 - 0.06, xR) + 0.004, zB1 - 0.06]);
      for (let q = 0; q < yol.length - 1; q++) ayr.boru(yol[q], yol[q + 1], 0.0115, sg);
      if (L > 0) for (const z of [-0.50, -0.94, -1.38]) ayr.boru([s * xR, tavanY(z, xR), z], [s * xR, yR(z), z], 0.009, sg);
      if (L === 2) { ayr.ayar('#1a1b1e', M.DOKULU); for (const z of [zB0 + 0.10, -0.50, -0.94, -1.38, zB1 - 0.06]) ayr.yKutu(s * xR, tavanY(z, xR) + 0.006, z, 0.05, 0.016, 0.07, 0.005, 1); ayr.ayar('#b9bdc2', M.SATEN); }
    }
    const nb = [3, 5, 6][L]; for (let q = 0; q < nb; q++) { const z = zB0 - 0.02 + (zB1 - zB0 + 0.04) * q / (nb - 1), y = yR(z) + 0.004; ayr.boru([-xR, y, z], [xR, y, z], 0.0085, sg); }
  }
  // Anten: sağ ön çamurlukta ince çubuk
  if (L > 0) {
    const zA = 0.80, xA = -0.690, yA = ustNokta(zA, 0.690);
    ayr.ayar('#141517', M.SIYAH); ayr.geo(new THREE.CylinderGeometry(0.009, 0.013, 0.026, az ? 6 : 10).translate(xA, yA + 0.010, zA));
    ayr.ayar(KROM_R, M.KROM); ayr.boru([xA, yA + 0.015, zA], [xA - 0.03, yA + 0.62, zA - 0.20], 0.0032, 4, 0.0018);
  }

  // ============================ 4) ÖN YÜZ (farlar, ızgara, tampon) ============================
  const yuzeyIzgara = (y, yuz, x0, x1, ya, yb_, nu, nv, ofset) => {
    const P = [];
    for (let iv = 0; iv <= nv; iv++) {
      const row = [];
      for (let iu = 0; iu <= nu; iu++) { const r = yuz.nokta(x0 + (x1 - x0) * iu / nu, ya + (yb_ - ya) * iv / nv); row.push({ p: [r.p[0] + r.n[0] * ofset, r.p[1] + r.n[1] * ofset, r.p[2] + r.n[2] * ofset], n: r.n }); }
      P.push(row);
    }
    const onMu = yuz === onYuz;
    for (let iv = 0; iv < nv; iv++) for (let iu = 0; iu < nu; iu++) {
      const a = P[iv][iu], b = P[iv][iu + 1], c = P[iv + 1][iu + 1], d = P[iv + 1][iu];
      if (onMu) { y.ucgen(a.p, b.p, c.p, a.n, b.n, c.n); y.ucgen(a.p, c.p, d.p, a.n, c.n, d.n); }
      else { y.ucgen(a.p, c.p, b.p, a.n, c.n, b.n); y.ucgen(a.p, d.p, c.p, a.n, d.n, c.n); }
    }
  };
  const yuzSerit = (y, yuz, noktalar, gen, ofset, kal = 0) => {
    const P = [], N = [];
    for (const [x, yy] of noktalar) { const r = yuz.nokta(x, yy); P.push(r.p); N.push(r.n); }
    y.serit(P, N, gen, ofset, kal);
  };
  const yatay = (y, yuz, x0, x1, yy, gen, ofset, kal = 0) => { const n = Math.max(1, Math.round(Math.abs(x1 - x0) / [0.4, 0.2, 0.07][L])), p = []; for (let q = 0; q <= n; q++) p.push([x0 + (x1 - x0) * q / n, yy]); yuzSerit(y, yuz, p, gen, ofset, kal); };
  // dört kenarlı çerçeve: kenarlar ayrı şerit, yataylar köşeleri kapatır
  const cerceve = (y, yuz, x0, x1, y0, y1, gen, ofset, kal = 0) => {
    for (const yy of [y0, y1]) yatay(y, yuz, x0 - gen / 2, x1 + gen / 2, yy, gen, ofset, kal);
    for (const x of [x0, x1]) yuzSerit(y, yuz, [[x, y0], [x, (y0 + y1) / 2], [x, y1]], gen, ofset, kal);
  };
  const yuzCam = (yuz, x0, x1, ya, yb_, ofset, rgba) => { // şeffaf kapak
    const q = [[x0, ya], [x1, ya], [x1, yb_], [x0, yb_]].map(([x, yy]) => { const r = yuz.nokta(x, yy); return { p: [r.p[0] + r.n[0] * ofset, r.p[1] + r.n[1] * ofset, r.p[2] + r.n[2] * ofset], n: r.n }; });
    for (const t of yuz === onYuz ? [0, 1, 2, 0, 2, 3] : [0, 2, 1, 0, 3, 2]) camEkle(q[t].p, q[t].n, rgba);
  };
  // Işın merkezi (gövde içinde): φ = 0 ileri, φ = π/2 yana; ön yüzden köşeyi dolaşıp çamurluk yanına kesintisiz
  const OC = { cx: 0.22, cz: 1.50 }, AC = { cx: 0.40, cz: -1.85 };
  const onYama = (s, f0, f1, y0, y1, nu, nv, ofs, renkY, m, kanal = K.YOK) => isinYama(ayr, onIsin, OC.cx, OC.cz, 1, s, f0, f1, () => y0, () => y1, 0, 1, nu, nv, ofs, renkY, m, kanal);
  const arYama = (s, f0, f1, y0, y1, nu, nv, ofs, renkY, m, kanal = K.YOK) => isinYama(ayr, arkaIsin, AC.cx, AC.cz, -1, s, f0, f1, () => y0, () => y1, 0, 1, nu, nv, ofs, renkY, m, kanal);
  // köşeyi dolanan lambanın krom çerçevesi (φ0..φ1 × y0..y1)
  const isinCerceve = (isin, O, yon, s, f0, f1, y0, y1, gen, ofs, kal = 0) => {
    const n = [3, 5, 14][L], g = gen / 2;
    for (const yy of [y0, y1]) { const yol = []; for (let q = 0; q <= n; q++) yol.push([f0 + (f1 - f0) * q / n, yy]); isinSerit(ayr, isin, O.cx, O.cz, yon, s, yol, gen, ofs, kal); }
    for (const f of [f0, f1]) isinSerit(ayr, isin, O.cx, O.cz, yon, s, [[f, y0 - g], [f, (y0 + y1) / 2], [f, y1 + g]], gen, ofs, kal);
  };
  // Kesiti (d: dışa, y) plan yolu boyunca süpürür (tamponlar): yol [{ x, z, nx, nz }], kesit alttan üste
  const supur = (yol, kes) => {
    const kn = kes.map((k, i) => { const a = kes[Math.max(0, i - 1)], b = kes[Math.min(kes.length - 1, i + 1)], q = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [(b[1] - a[1]) / q, -(b[0] - a[0]) / q]; });
    const V = yol.map((p) => kes.map(([d, y], j) => ({ p: [p.x + p.nx * d, y, p.z + p.nz * d], n: [p.nx * kn[j][0], kn[j][1], p.nz * kn[j][0]] })));
    for (let i = 0; i < V.length - 1; i++) for (let j = 0; j < kes.length - 1; j++) {
      const a = V[i][j], b = V[i + 1][j], c = V[i + 1][j + 1], d = V[i][j + 1];
      for (const [p, q, r] of [[a, b, c], [a, c, d]]) {
        const ux = q.p[0] - p.p[0], uy = q.p[1] - p.p[1], uz = q.p[2] - p.p[2], vx = r.p[0] - p.p[0], vy = r.p[1] - p.p[1], vz = r.p[2] - p.p[2];
        const yon = (uy * vz - uz * vy) * p.n[0] + (uz * vx - ux * vz) * p.n[1] + (ux * vy - uy * vx) * p.n[2];
        if (yon >= 0) ayr.ucgen(p.p, q.p, r.p, p.n, q.n, r.n); else ayr.ucgen(p.p, r.p, q.p, p.n, r.n, q.n);
      }
    }
  };
  // tamponun plan yolu: bombeli orta, yuvarlak köşe, yanda kemere kadar (yon: +1 ön, −1 arka)
  const tamponYolu = (yon, zUc, zSon) => {
    const nO = [2, 4, 10][L], nK = [2, 3, 8][L], nY = 1, xk = 0.742, rk = 0.095, H = [];
    const zOrta = (x) => zUc - 0.022 * (x / xk) ** 2;
    for (let q = 0; q <= nO; q++) { const x = xk * q / nO, e = 0.044 * x / (xk * xk), l = Math.hypot(e, 1); H.push({ x, z: zOrta(x), nx: e / l, nz: 1 / l }); }
    for (let q = 1; q <= nK; q++) { const a = 0.06 + (Math.PI / 2 - 0.06) * q / nK; H.push({ x: xk + rk * Math.sin(a) - rk * Math.sin(0.06), z: zOrta(xk) - rk * Math.cos(0.06) + rk * Math.cos(a), nx: Math.sin(a), nz: Math.cos(a) }); }
    const son = H[H.length - 1]; for (let q = 1; q <= nY; q++) H.push({ x: son.x, z: son.z + (zSon - son.z) * q / nY, nx: 1, nz: 0 });
    const tam = [...H.slice(1).reverse().map((p) => ({ ...p, x: -p.x, nx: -p.nx })), ...H];
    return yon > 0 ? tam : tam.map((p) => ({ x: p.x, z: -p.z, nx: p.nx, nz: -p.nz }));
  };
  const tampon = (yon, zUc, zSon, y0, y1) => {
    const h = y1 - y0, yol = tamponYolu(yon, zUc, zSon), o = (y0 + y1) / 2;
    const ust = L === 0 ? [[0.014, o], [0.014, y1 - 0.02], [-0.05, y1]] : [[0.018, o], [0.018, y1 - h * 0.36], [0.015, y1 - 0.020], [0.008, y1 - 0.006], [-0.006, y1], [-0.06, y1 - 0.002]];
    ayr.ayar(KROM_R, M.KROM); supur(yol, ust);
    ayr.ayar('#6f7378', M.KROM); supur(yol, ust.map(([dd, y]) => [dd, 2 * o - y]).reverse()); // alt yarı yere bakar: koyu yansır
    ayr.ayar(LASTIK_SERIT, M.PLASTIK);
    supur(yol, [[0.012, o - 0.019], [0.028, o - 0.015], [0.028, o + 0.015], [0.012, o + 0.019]]);
    for (const s of [1, -1]) { // yan uç kapakları ve dik lastik takozlar
      const p = yol[s > 0 ? yol.length - 1 : 0]; ayr.ayar(LASTIK_SERIT, M.PLASTIK);
      ayr.yKutu(p.x - s * 0.012, o, p.z, 0.064, h + 0.006, 0.030, 0.008, L === 2 ? 2 : 1);
      if (L > 0) ayr.yKutu(s * 0.355, o + 0.004, yon * (zUc + 0.012), 0.050, h + 0.040, 0.058, 0.014, L === 2 ? 3 : 1);
    }
  };
  tampon(1, 2.078, 1.700, 0.432, 0.552);
  tampon(-1, 2.283, 1.625, 0.440, 0.560);
  // kaput–ön yüz çizgisi ve üstündeki krom çıta
  if (L > 0) {
    ayr.ayar('#07080a', M.SIYAH); yatay(ayr, onYuz, -0.735, 0.735, 0.7855, 0.005, 0.0012);
    ayr.ayar(KROM_R, M.KROM); yatay(ayr, onYuz, -0.735, 0.735, 0.7945, 0.009, 0.002, az ? 0 : 0.003);
  }
  // Farlar: krom çerçeveli dikdörtgen cam; içinde parlak çanak, camda dikey yivler. Köşede yana dönen turuncu sinyal
  const farNoktalari = [], FY0 = 0.612, FY1 = 0.766, FX0 = 0.472, FX1 = 0.722;
  for (const s of [1, -1]) {
    const x0 = Math.min(s * FX0, s * FX1), x1 = Math.max(s * FX0, s * FX1);
    ayr.ayar('#0d0e10', M.PARLAK_SIYAH); yuzeyIzgara(ayr, onYuz, x0 - 0.012, x1 + 0.012, FY0 - 0.012, FY1 + 0.012, L === 2 ? 6 : 2, 1, 0.0025);
    ayr.ayar('#aeb6bf', M.REFLEKTOR); yuzeyIzgara(ayr, onYuz, x0, x1, FY0, FY1, L === 2 ? 6 : 1, 1, 0.0045);
    ayr.ayar('#e6edf4', M.LENS, K.FAR); yuzeyIzgara(ayr, onYuz, x0 + 0.030, x1 - 0.030, FY0 + 0.022, FY1 - 0.022, L === 2 ? 4 : 1, 1, 0.0060);
    if (L === 2) {
      ayr.ayar('#8e98a3', M.LENS); for (let q = 1; q < 11; q++) { const x = x0 + (x1 - x0) * q / 11; yuzSerit(ayr, onYuz, [[x, FY0 + 0.006], [x, FY1 - 0.006]], 0.0022, 0.0066); }
      ayr.ayar('#717b86', M.LENS); yatay(ayr, onYuz, x0 + 0.004, x1 - 0.004, 0.689, 0.0022, 0.0068);
      yuzCam(onYuz, x0, x1, FY0, FY1, 0.0110, [0.86, 0.9, 0.95, 0.13]);
    }
    ayr.ayar(KROM_R, M.KROM); cerceve(ayr, onYuz, x0, x1, FY0, FY1, 0.012, 0.006, az ? 0 : 0.008);
    // sinyal
    onYama(s, 0.795, 1.090, FY0, FY1, [3, 5, 14][L], [2, 3, 6][L], 0.0035, '#c8640f', M.LENS, s > 0 ? K.SOL : K.SAG);
    if (L === 2) { ayr.ayar('#8f420a', M.LENS); for (let q = 1; q < 6; q++) { const yy = FY0 + (FY1 - FY0) * q / 6, yol = []; for (let u = 0; u <= 8; u++) yol.push([0.80 + 0.285 * u / 8, yy]); isinSerit(ayr, onIsin, OC.cx, OC.cz, 1, s, yol, 0.0024, 0.0052); } }
    ayr.ayar(KROM_R, M.KROM); isinCerceve(onIsin, OC, 1, s, 0.795, 1.090, FY0, FY1, 0.008, 0.004, az ? 0 : 0.004);
    const h = onYuz.nokta(s * 0.597, 0.689); farNoktalari.push({ x: h.p[0], y: h.p[1], z: h.p[2] + 0.02 });
  }
  // Izgara: farların arasında siyah zemin, krom yatay çıtalar, dik iki kayıt, krom çerçeve (amblem yok)
  {
    const gx = 0.446;
    ayr.ayar('#08090a', M.DOKULU); yuzeyIzgara(ayr, onYuz, -gx, gx, FY0, FY1, [2, 4, 10][L], 1, 0.0025);
    ayr.ayar(KROM_R, M.KROM);
    for (let q = 1; q < 7; q++) if (L > 0 || q % 2 === 0) yatay(ayr, onYuz, -gx, gx, FY0 + (FY1 - FY0) * q / 7, 0.0068, 0.004, az ? 0 : 0.006);
    if (L > 0) { ayr.ayar('#1a1b1e', M.PARLAK_SIYAH); for (const x of [-0.225, 0, 0.225]) yuzSerit(ayr, onYuz, [[x, FY0], [x, 0.69], [x, FY1]], 0.009, 0.0105, az ? 0 : 0.002); ayr.ayar(KROM_R, M.KROM); }
    cerceve(ayr, onYuz, -gx, gx, FY0, FY1, 0.010, 0.005, az ? 0 : 0.008);
  }
  // Tampon altı: hava yarığı
  if (L > 0) {
    ayr.ayar('#08090a', M.DOKULU); yuzeyIzgara(ayr, onYuz, -0.40, 0.40, 0.366, 0.412, L === 2 ? 10 : 4, 1, 0.0025);
    if (L === 2) { ayr.ayar('#1c1d20', M.PLASTIK); for (let q = -7; q <= 7; q++) yuzSerit(ayr, onYuz, [[q * 0.052, 0.367], [q * 0.052, 0.411]], 0.007, 0.003, 0.004); }
  }

  // ============================ 5) ARKA YÜZ (stoplar, bagaj kapağı, egzoz) ============================
  const stopNoktalari = [];
  {
    // Stoplar: köşede dikey, yana dönen üç bölmeli lamba (üstte sinyal, ortada fren, altta geri vites), krom çerçeve
    const S0 = 0.475, S1 = 1.105, Y0 = 0.606, Y1 = 0.862, B = [[Y0, 0.664, '#e9e7e0', K.GERI], [0.672, 0.786, '#8c0d14', K.STOP], [0.794, Y1, '#c8640f', null]];
    for (const s of [1, -1]) {
      const nu = [3, 5, 14][L];
      arYama(s, S0 - 0.02, S1 + 0.015, Y0 - 0.008, Y1 + 0.008, nu, [2, 3, 8][L], 0.002, '#0d0e10', M.PARLAK_SIYAH);
      for (const [y0, y1, rk, kn] of B) arYama(s, S0, S1, y0, y1, nu, [1, 2, 4][L], 0.0042, rk, M.LENS, kn ?? (s > 0 ? K.SOL : K.SAG));
      if (L === 2) for (const [y0, y1, rk] of [[Y0, 0.664, '#b9b7b0'], [0.672, 0.786, '#4d060b'], [0.794, Y1, '#8f420a']]) { // camdaki yatay yivler
        const n = Math.round((y1 - y0) / 0.019); ayr.ayar(rk, M.LENS);
        for (let q = 1; q < n; q++) { const yol = [], yy = y0 + (y1 - y0) * q / n; for (let u = 0; u <= 10; u++) yol.push([S0 + (S1 - S0) * u / 10, yy]); isinSerit(ayr, arkaIsin, AC.cx, AC.cz, -1, s, yol, 0.0026, 0.0056); }
      }
      ayr.ayar(KROM_R, M.KROM); isinCerceve(arkaIsin, AC, -1, s, S0 - 0.012, S1 + 0.008, Y0 - 0.005, Y1 + 0.005, 0.009, 0.004, az ? 0 : 0.004);
      const h = isinNokta(arkaIsin, AC.cx, AC.cz, -1, 0.62, 0.728, s);
      stopNoktalari.push(h ? { x: h.p[0], y: h.p[1], z: h.p[2] - 0.02 } : { x: s * 0.68, y: 0.73, z: -2.25 });
    }
    // bagaj kapağı çizgileri, camın altında krom çıta, plaka yuvası, kilit
    if (L > 0) {
      ayr.ayar('#07080a', M.SIYAH);
      for (const s of [1, -1]) yuzSerit(ayr, arkaYuz, [[s * 0.560, 0.882], [s * 0.560, 0.78], [s * 0.560, 0.68], [s * 0.560, 0.585]], 0.005, 0.0014);
      yatay(ayr, arkaYuz, -0.560, 0.560, 0.585, 0.005, 0.0014);
    }
    ayr.ayar('#101113', M.PLASTIK); yuzeyIzgara(ayr, arkaYuz, -0.300, 0.300, 0.618, 0.768, L === 2 ? 6 : 2, 1, 0.0022);
    ayr.ayar(KROM_R, M.KROM); yatay(ayr, arkaYuz, -0.540, 0.540, 0.816, 0.026, 0.002, az ? 0 : 0.006);
    if (L > 0) cerceve(ayr, arkaYuz, -0.300, 0.300, 0.618, 0.768, 0.006, 0.003, az ? 0 : 0.003);
    if (L === 2) {
      const h = arkaYuz.nokta(0, 0.816);
      ayr.ayar('#141517', M.PLASTIK); ayr.yKutu(0, 0.812, h.p[2] - 0.012, 0.13, 0.034, 0.024, 0.008, 2); // kapak kolu
      ayr.ayar(KROM_R, M.KROM); ayr.geo(new THREE.CylinderGeometry(0.010, 0.010, 0.006, 12).rotateX(Math.PI / 2).translate(0, 0.812, h.p[2] - 0.025));
    }
    // egzoz: solda tek ince boru
    ayr.ayar('#6d6a66', M.ALU_MAT); ayr.boru([0.47, 0.268, -1.86], [0.47, 0.252, -2.268], 0.021, [5, 6, 14][L]);
    ayr.ayar('#050505', M.SIYAH); ayr.geo(new THREE.CircleGeometry(0.017, az ? 6 : 14).rotateY(Math.PI).translate(0.47, 0.252, -2.2695));
  }

  // ============================ 6) PLAKALAR ============================
  const plakaYerleri = [];
  {
    const yOn = 0.492, yAr = 0.690, zOn = 2.112;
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
  // klasik kokpit (arac-kokpit.js) + yalnız sürücü/direksiyon (arac-ic.js) + arka kapı döşemeleri, arka sıra, bagaj örtüsü
  const [ex, ey, ez] = GOZ;
  const yTaban = 0.27;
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
  const AHSAP = ['#5a3f2b', [0.42, 0], MALZ.AHSAP], DOKUMA = [M.KUMAS, MALZ.KUMAS];
  const icm = icMekanKur({
    sec, sade, mobil, az, grup, korunan, ic, ayr, ayrM, lamba, uSabit, ad: 'station', yanAynalar,
    cfg: {
      goz: GOZ, yTaban, zCamAlt: Z_CAM_ON,
      camTabanY: (x) => { const zc = Z_CAM_ON + 0.012, k = kesit(zc); return ustNokta(zc, Math.min(Math.abs(x), k.xb - 0.004)); },
      duvarX, yBel: (z) => PR.yb(Math.max(Z_CAM_ARKA, Math.min(Z_CAM_ON, z))), zKapiArka: BOLMELER[0].z - BOLMELER[0].w / 2,
      zZeminArka: -1.22, yTavan: PR.ycl(Z_CAM_UST - 0.12) - 0.03, zOnCamUst: Z_CAM_UST, onCamY: (z) => PR.ycl(Math.max(Z_CAM_UST, Math.min(Z_CAM_ON, z))) - 0.012,
      direksiyonR: 0.192, direksiyonIleri: 0.58, direksiyonAsagi: 0.32, kolonEgim: 0.40, maxKmh: 180, maxRpm: 6500,
      tema: { stil: 'klasik', gosterge: 'analog', orta: 'tablet', kadran: 'klasik', vites: 'manuel', elFreni: 'kol', duzTaban: false, kulakcik: false, vurgu: '#d9c9a4', ortam: null, dikis: '#8a7458', koltukYan: '#3b2d23', koltukOrta: '#7a6146', koltukOrtaMalz: DOKUMA, desen: null, tavan: TAVAN_R, torpido: TORP, torpidoOrta: '#3a312a', torpidoAlt: '#3a312a', sert: PLASTIK_R, hali: HALI_R, kumas: KUMAS_R, sus: AHSAP, konsolUst: ['#1d1916', M.PLASTIK, MALZ.PLASTIK], kolcak: '#332821' },
    },
    arka: () => {
      const hv = KEMER[1];
      arkaBolumKur(ic, { kesit, zB: BOLMELER[0].z - BOLMELER[0].w / 2, z1: -1.26, yT: yTaban, hv: { on: hv.zw + hv.r + 0.07, arka: hv.zw - hv.r - 0.07, y: R_TEKER + hv.r + 0.03, x: 0.525 }, camArka: Z_CAM_ARKA + 0.085, camX, zSira: -0.98, hw: 0.50, hwSirt: 0.535, ayna: [Z_CAM_ON - 0.15, 0.44], bagajY: 0.40 },
        { ana: TORP, panel: KUMAS_R, sus: AHSAP, ortam: null, alt: PLASTIK_R, kolcak: '#332821', koltuk: '#3b2d23', orta: '#7a6146', ortaMalz: DOKUMA, dikis: '#8a7458', hali: HALI_R, raf: '#2a231d' }, az);
      if (az) { // telefonda taban halısı dar: kapı döşemesine kadar olan aralık (eşik) ve arka döşemenin üst köşesi kapanır
        ic.ayar(HALI_R, M.HALI); const Z = [0.66, 0.35, 0.0, -0.4, -0.8, -1.2].filter((z) => z > hv.zw + hv.r + 0.07);
        for (let q = 0; q < Z.length - 1; q++) { const x = Math.min(...[Z[q], Z[q + 1]].map((z) => yanNokta(z, yTaban) - 0.008)); for (const s of [1, -1]) ic.kutu(Math.min(s * 0.60, s * x), Math.max(s * 0.60, s * x), yTaban - 0.006, yTaban + 0.008, Z[q + 1], Z[q]); }
        ic.ayar(TORP, M.YUMUSAK); for (const s of [1, -1]) ic.kutu(Math.min(s * 0.64, s * 0.80), Math.max(s * 0.64, s * 0.80), 0.56, 0.712, -1.285, -1.265);
      }
    },
  });
  // dingil kısa, lastik dar: arka teker yuvasına taşan iç döşeme (halı, yan duvar) yuvanın iç duvarına çekilir
  if (!sade) { const hv = KEMER[1], xi = hv.xi - 0.005; for (let q = 0; q < ic.P.length; q += 3) if (Math.abs(ic.P[q]) > xi && ic.P[q + 1] < R_TEKER + hv.r && Math.abs(ic.P[q + 2] - hv.zw) < hv.r + 0.01) ic.P[q] = Math.sign(ic.P[q]) * xi; }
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
    tekerIM.name = 'station_tekerler';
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
  boyaMesh.name = 'station_boya'; boyaMesh.castShadow = true; boyaMesh.receiveShadow = true;
  const birlesik = new Yigin();
  birlesik.ekle(ayr); if (sade) birlesik.ekle(ic);
  const ayrMesh = new THREE.Mesh(birlesik.geometri(), ayrM);
  ayrMesh.name = 'station_ayrinti'; ayrMesh.castShadow = !mobil; ayrMesh.receiveShadow = true;
  grup.add(boyaMesh, ayrMesh);
  icm.bitir([boya.P, ayr.P]);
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
    camMesh.name = 'station_cam'; camMesh.renderOrder = 2; camMesh.castShadow = false; camMesh.receiveShadow = false;
    plakaMesh = new THREE.Mesh(plakaGeo, plakaMalz(plakaYazi));
    plakaMesh.name = 'station_plaka'; plakaMesh.castShadow = false;
    grup.add(camMesh, plakaMesh);
    ortamListe.push([camM, 2.2], [tekerM, 1.0]);
  }
  if (icm.malzeme) ortamListe.push([icm.malzeme, 1.0]);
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
    surusAyar: { ...(bilgi?.surusAyar ?? STATION_SURUS), tekerYaricap: R_TEKER, aks: ON_AKS - ARKA_AKS },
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