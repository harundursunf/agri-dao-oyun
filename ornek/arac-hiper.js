// Hiper sport motosiklet (V4, 2020'ler, en üst süper sport sınıfı): markasız, özgün tasarım. Örnek alınan sınıf:
// bugünün en uç süper sport motosikletleri (keskin kırımlı katmanlı kaporta, burunda iki büyük hava girişi ve üst
// kenarlarında ince LED farlar, uzun füme ön cam, depoda hava ızgaraları, ters altın çatal, 330 mm radyal fren, tek
// kollu salıncak ve sağdan açıkta arka teker, motorun altında büyük egzoz kutusu ve sağda iki katlı egzoz ucu, delikli
// yuvarlak debriyaj kapağı, yukarı kalkık ince kuyruk). Logo, amblem ya da tanınır bir model ayrıntısı yok.
// Kaporta: z'ye bağlı köşe noktalarından (P0 üst orta … P5 alt orta) fasetli kesit; her bant ayrı ızgara, kırımlar
// keskin. Üst panel ve alt karın arasında motoru gösteren açıklık; alt bantlar koyu grafit (boya gölgelendiricisi).
// Hareket, sürücü ve araç arayüzü ortak (arac-motor.js motorBirlestir); ön takım ve tekerler Süper Sport ile aynı yapı.
// Yerel eksenler: +Z ileri, +X sol, +Y yukarı; lastiklerin altı tam y = 0.
import * as THREE from './lib/three.module.js';
import { egri, M, K, Yigin } from './arac-ortak.js';
import {
  SPOR_SASI, motorMalzemeleri, motorBirlestir, sporOnTakim, tekerYigini, normalBul, vY, tersCoz, ucK, ucSatirlari,
  satirlar, yuzeyYaz, supur, silindir, kutuM, bolge, duzDortlu, ekle, fark, birim, sinir, kar, yumusakYol,
} from './arac-motor.js';

// ~200 kg, ~215 PS: 0-100 ~2,8 sn, 299 km/sa
export const HIPER_SURUS = {
  maxHiz: 83, ivme: 17, fren: 22, donus: 1.15, agirlik: 270, yerdenYukseklik: 0.13, tekerYaricap: 0.31, aks: 1.42,
  yariEn: 0.42, burun: 1.1,
};

const S = SPOR_SASI;
const GOZ = [0, 1.3, 0.1];
const PARLAK = '#060708', GRAFIT = '#1f2125', ALU = '#b9bec4', TITAN = '#a39a8e', KARBON = '#121315';

// ---------------------------------------------------------------------------------------------
// Fasetli kesit yardımcıları: köşe tabloları (z artan) → F(z, v); v ∈ [0, 1] bantlara eşit bölünür
// ---------------------------------------------------------------------------------------------
function tablo(zs, sutunlar) { const r = {}; for (const [ad, d] of Object.entries(sutunlar)) r[ad] = egri(zs.map((z, i) => [z, d[i]])); return r; }
// noktalar(z) → [[x, y] ...] (üstten alta), siskin[i]: bant i'nin dışa (−) içe şişkinliği (bant boyuna oran)
function fasetF(noktalar, siskin, uc = null) {
  const nb = siskin.length;
  const F = (z, v) => {
    const P = noktalar(z);
    const i = Math.min(nb - 1, Math.max(0, Math.floor(v * nb))), t = v * nb - i;
    const a = P[i], b = P[i + 1], dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy) || 1;
    const sk = siskin[i] * L * Math.sin(Math.PI * t);
    let x = a[0] + dx * t + (-dy / L) * sk, y = a[1] + dy * t + (dx / L) * sk;
    if (uc) { const k = uc.k(z); x *= k; y = uc.y + (y - uc.y) * k; }
    return [Math.max(0, x), y, z];
  };
  return F;
}
// bir bandı (v ∈ [i/n, (i+1)/n]) kendi ızgarasıyla yaz: normaller bant içinde (kırımlar keskin)
function bantlarYaz(hedef, F, merkez, nb, zs, vs, ve, sutunBant, desen, sec = {}) {
  for (let i = 0; i < nb; i++) {
    const a = i / nb, b = (i + 1) / nb;
    const Fb = (z, v) => F(z, sinir(v, a, b));
    const vsB = (z) => sinir(vs(z), a, b), veB = (z) => sinir(Math.max(vs(z), ve(z)), a, b);
    if (zs.every((z) => veB(z) - vsB(z) < 1e-5)) continue; // bu bant hiç yok
    yuzeyYaz(hedef, Fb, merkez, zs, vsB, veB, sutunBant, () => ['#ffffff', [0, 0]], { ...sec, desen: (z, v, p) => desen(i, z, v, p) });
  }
}

// ---------------------------------------------------------------------------------------------
// Kaporta (burun + üst kaporta + yan paneller + alt karın)
// ---------------------------------------------------------------------------------------------
const KZ = [-0.18, -0.05, 0.10, 0.25, 0.40, 0.55, 0.68, 0.79, 0.88, 0.95];
const KT = tablo(KZ, {
  p0y: [0.80, 0.86, 0.92, 0.965, 0.99, 1.0, 0.99, 0.96, 0.915, 0.88],
  p1x: [0.07, 0.08, 0.10, 0.12, 0.15, 0.17, 0.165, 0.135, 0.10, 0.075],
  p1d: [0.02, 0.025, 0.03, 0.03, 0.025, 0.02, 0.018, 0.016, 0.014, 0.012],
  p2x: [0.15, 0.165, 0.195, 0.23, 0.275, 0.30, 0.29, 0.245, 0.18, 0.13],
  p2y: [0.62, 0.68, 0.74, 0.79, 0.835, 0.865, 0.875, 0.87, 0.865, 0.86],
  p3x: [0.145, 0.16, 0.18, 0.205, 0.24, 0.265, 0.26, 0.22, 0.165, 0.12],
  p3y: [0.42, 0.46, 0.52, 0.585, 0.66, 0.73, 0.77, 0.80, 0.815, 0.825],
  p4x: [0.11, 0.12, 0.13, 0.14, 0.15, 0.15, 0.14, 0.12, 0.10, 0.08],
  p4y: [0.21, 0.18, 0.17, 0.18, 0.23, 0.42, 0.62, 0.73, 0.78, 0.80],
  p5y: [0.20, 0.15, 0.14, 0.15, 0.19, 0.38, 0.57, 0.70, 0.77, 0.80],
});
const K_UC = { z0: 0.88, z1: 0.995, y: 0.85 };
const kaportaNok = (z) => {
  const q = Math.min(z, K_UC.z0), y0 = KT.p0y(q);
  return [[0, y0], [KT.p1x(q), y0 - KT.p1d(q)], [KT.p2x(q), KT.p2y(q)], [KT.p3x(q), KT.p3y(q)], [KT.p4x(q), KT.p4y(q)], [0, KT.p5y(q)]];
};
const kaportaF = fasetF(kaportaNok, [0.05, 0.09, -0.05, 0.05, 0.05], { y: K_UC.y, k: (z) => ucK(z, K_UC.z0, K_UC.z1, 1.3) });
const kaportaMerkez = (z) => [0, 0.6, Math.min(z, K_UC.z0 - 0.15)];
// üst kenar (v): ön cam P1 kırımına oturur; arkada kenar yanlardan aşağı iner
const KAP_VS = egri([[-0.19, 0.8], [-0.05, 0.62], [0.10, 0.46], [0.36, 0.41], [0.48, 0.2], [0.79, 0.2], [0.85, 0.0], [1.06, 0.0]]);
// üst panelin alt kenarı: önde tekerlek açıklığı (P4), burunda kapalı; arkada motor açıklığı için yükselir
const KAP_VA = egri([[-0.19, 0.8], [-0.02, 0.63], [0.06, 0.66], [0.14, 0.8], [0.4, 0.8], [0.5, 0.6], [0.88, 0.6], [0.93, 0.8], [0.965, 1.0], [1.06, 1.0]]);
// alt karın (yalnız z ≤ 0.38): üst kenarı
const KAP_VB = egri([[-0.19, 0.9], [-0.05, 0.84], [0.06, 0.8], [0.4, 0.8]]);

// ---------------------------------------------------------------------------------------------
// Depo ve kuyruk (fasetli), sele
// ---------------------------------------------------------------------------------------------
const DZ = [-0.12, -0.02, 0.10, 0.22, 0.34, 0.46];
const DT = tablo(DZ, {
  yt: [0.89, 0.95, 1.03, 1.065, 1.06, 1.0], x1: [0.05, 0.065, 0.08, 0.09, 0.085, 0.06],
  x2: [0.12, 0.15, 0.18, 0.2, 0.19, 0.15], y2: [0.86, 0.89, 0.93, 0.95, 0.95, 0.93],
  x3: [0.11, 0.13, 0.15, 0.165, 0.16, 0.13], yb: [0.80, 0.81, 0.82, 0.83, 0.85, 0.87],
});
const depoF = fasetF((z) => { const q = sinir(z, -0.1, 0.44); const yt = DT.yt(q); return [[0, yt], [DT.x1(q), yt - 0.02], [DT.x2(q), DT.y2(q)], [DT.x3(q), DT.yb(q)]]; }, [0.05, 0.08, 0.02],
  { y: 0.93, k: (z) => (z > 0.44 ? ucK(z, 0.44, 0.47, 2) : ucK(-z, 0.1, 0.13, 2)) });
const QZ = [-1.08, -0.95, -0.80, -0.62, -0.45, -0.28];
const QT = tablo(QZ, {
  yt: [1.045, 1.035, 1.005, 0.965, 0.915, 0.86], x1: [0.02, 0.04, 0.055, 0.07, 0.085, 0.1],
  x2: [0.035, 0.065, 0.09, 0.115, 0.135, 0.15], y2: [1.035, 1.012, 0.97, 0.915, 0.85, 0.78],
  x3: [0.025, 0.05, 0.075, 0.09, 0.11, 0.12], y3: [1.025, 0.99, 0.935, 0.87, 0.79, 0.70],
});
const kuyrukF = fasetF((z) => { const q = sinir(z, -1.05, -0.28); const yt = QT.yt(q); return [[0, yt], [QT.x1(q), yt - 0.012], [QT.x2(q), QT.y2(q)], [QT.x3(q), QT.y3(q)], [0, QT.y3(q) - 0.012]]; },
  [0.04, 0.07, 0.03, 0.02], { y: 1.035, k: (z) => ucK(-z, 1.05, 1.085, 1.6) });

// ---------------------------------------------------------------------------------------------
export function hiperOlustur(sec = {}, bilgi = null) {
  const mobil = !!sec.mobil;
  const sade = sec.ic === false;
  const L = sade ? (mobil ? 0 : 1) : (mobil ? 1 : 2);
  const renk = sec.renk ?? bilgi?.varsayilanRenk ?? '#0b0b0d';
  const plakaYazi = sec.plaka ?? bilgi?.varsayilanPlaka ?? '04 HS 1100';
  const { lamba, boyaM, ayrM, camM } = motorMalzemeleri(renk, sade, mobil, { siyah: [0.032, 0.034, 0.038] });
  const boya = new Yigin(), govde = new Yigin(), ustY = new Yigin(), altY = new Yigin(), salY = new Yigin();
  for (const y of [govde, ustY, altY, salY]) y.ince = L >= 2;
  boya.ayar('#ffffff', [0, 0]);
  const SEG = [6, 8, 12][L];
  const kabuk = L >= 1 ? 0.004 : 0;

  // ============================ 1) KAPORTA ============================
  const farNoktalari = [];
  {
    const uc = ucSatirlari(K_UC.z0, K_UC.z1, 1.3, [4, 6, 9][L]);
    const zs = [...uc, ...satirlar(K_UC.z0, -0.19, [0.07, 0.04, 0.024][L], [0.85, 0.79, 0.5, 0.38, 0.14, 0.06, -0.02]).slice(1)];
    const sb = [3, 4, 6][L];
    // üst panel (burun, üst kaporta, yan): bantlar 3 (P3→P4) grafit
    bantlarYaz(boya, kaportaF, kaportaMerkez, 5, zs, KAP_VS, KAP_VA, sb, (i) => (i >= 3 ? 1 : -1), { kabuk, astar: govde });
    // alt karın (grafit)
    const zsK = satirlar(0.38, -0.19, [0.07, 0.04, 0.024][L], [0.14, 0.06, -0.02]);
    bantlarYaz(boya, kaportaF, kaportaMerkez, 5, zsK, KAP_VB, () => 1, sb, () => 1, { kabuk, astar: govde });

    const onProj = (x, yy) => {
      const ax = Math.abs(x);
      const [z, v] = tersCoz(kaportaF, ax, yy, K_UC.z1 - 0.03, yy > K_UC.y ? 0.2 : 0.75, K_UC.z0 - 0.3, K_UC.z1);
      const p = kaportaF(z, v), n = normalBul(kaportaF, z, v, kaportaMerkez);
      return x < 0 ? { p: [-p[0], p[1], p[2]], n: [-n[0], n[1], n[2]] } : { p, n };
    };
    const yanProj = (s) => (z, yy) => { const v = vY(kaportaF, z, yy), p = kaportaF(z, v), n = normalBul(kaportaF, z, v, kaportaMerkez); return s > 0 ? { p, n } : { p: [-p[0], p[1], p[2]], n: [-n[0], n[1], n[2]] }; };
    const nu = [3, 5, 8][L];
    for (const s of [1, -1]) {
      const P = (x, yy) => [s * x, yy];
      // büyük hava girişi (koyu) + üst kenarında LED gündüz ışığı çizgisi + içte projektör far
      govde.ayar('#040405', M.DOKULU);
      bolge(govde, [P(0.026, 0.765), P(0.15, 0.8), P(0.142, 0.862), P(0.03, 0.84)], nu, 3, onProj, 0.0018);
      govde.ayar('#f4f8ff', M.LED, K.GUNDUZ);
      bolge(govde, [P(0.03, 0.842), P(0.142, 0.864), P(0.141, 0.871), P(0.03, 0.849)], nu, 1, onProj, 0.0032);
      govde.ayar('#e2ecf8', M.LENS, K.FAR);
      bolge(govde, [P(0.06, 0.825), P(0.122, 0.839), P(0.12, 0.853), P(0.059, 0.84)], 3, 1, onProj, 0.0035);
      const m = onProj(s * 0.09, 0.84);
      farNoktalari.push({ x: m.p[0], y: m.p[1], z: m.p[2] + 0.02 });
      // yan menfezler (solungaç): üst kaportada iki eğik yarık
      govde.ayar('#040405', M.DOKULU);
      for (let i = 0; i < 2; i++) {
        const z0 = 0.66 - i * 0.075, y0 = 0.835 - i * 0.03;
        bolge(govde, [[z0, y0], [z0 - 0.16, y0 - 0.1], [z0 - 0.15, y0 - 0.084], [z0 + 0.012, y0 + 0.014]], 6, 1, yanProj(s), 0.002);
      }
      // dış katman kanatçığı: kaportanın 1,6 cm dışında ince, kalınlıklı panel (altında koyu boşluk)
      {
        const kose = [[0.66, 0.815], [0.30, 0.64], [0.33, 0.615], [0.62, 0.76]], nuK = [3, 6, 10][L];
        const ust = [], alt = [];
        for (let i = 0; i <= nuK; i++) {
          const t = i / nuK, za = kar(kose[0][0], kose[1][0], t), ya = kar(kose[0][1], kose[1][1], t), zb = kar(kose[3][0], kose[2][0], t), yb = kar(kose[3][1], kose[2][1], t);
          ust.push(yanProj(s)(za, ya)); alt.push(yanProj(s)(zb, yb));
        }
        const o = (r, d) => ekle(r.p, r.n, d);
        boya.ayar('#ffffff', [0, 0]);
        for (let i = 0; i < nuK; i++) {
          const a = ust[i], b = ust[i + 1], c = alt[i + 1], d = alt[i];
          duzDortlu(boya, o(a, 0.016), o(b, 0.016), o(c, 0.016), o(d, 0.016), birim(ekle(a.n, c.n)));
          duzDortlu(boya, o(a, 0.016), o(b, 0.016), o(b, 0.004), o(a, 0.004), birim(fark(o(a, 0), o(d, 0))));
          duzDortlu(boya, o(d, 0.016), o(c, 0.016), o(c, 0.004), o(d, 0.004), birim(fark(o(d, 0), o(a, 0))));
        }
        govde.ayar('#030304', M.SIYAH);
        bolge(govde, [kose[0], kose[1], [kose[1][0] + 0.01, kose[1][1] - 0.03], [kose[0][0] + 0.01, kose[0][1] - 0.045]], nuK, 1, yanProj(s), 0.0024);
      }
    }
  }

  // ============================ 2) ÖN CAM (uzun, füme) ============================
  const camKose = [];
  {
    const zs = satirlar(0.48, 0.85, [0.05, 0.03, 0.018][L]);
    const sutun = [6, 10, 16][L];
    const camUstY = egri([[0.48, 1.2], [0.55, 1.18], [0.63, 1.13], [0.72, 1.055], [0.8, 0.985], [0.85, 0.935]]);
    const camF = (z, v) => {
      const e = kaportaF(z, Math.max(0.0, KAP_VS(Math.min(z, 0.84))));
      const yo = Math.max(camUstY(z), e[1] + 0.002), t = v * Math.PI / 2;
      return [e[0] * Math.pow(Math.cos(t), 0.85), e[1] + (yo - e[1]) * Math.pow(Math.sin(t), 1.15), z + 0.006 * Math.sin(t)];
    };
    const tum = zs.map((z) => Array.from({ length: sutun + 1 }, (_, j) => camF(z, j / sutun)));
    for (const sx of [1, -1]) for (let i = 0; i < zs.length - 1; i++) for (let j = 0; j < sutun; j++) {
      const m = (p) => [p[0] * sx, p[1], p[2]];
      const a = m(tum[i][j]), b = m(tum[i + 1][j]), c = m(tum[i + 1][j + 1]), d = m(tum[i][j + 1]);
      const f = birim([(c[1] - a[1]) * (d[2] - b[2]) - (c[2] - a[2]) * (d[1] - b[1]), (c[2] - a[2]) * (d[0] - b[0]) - (c[0] - a[0]) * (d[2] - b[2]), (c[0] - a[0]) * (d[1] - b[1]) - (c[1] - a[1]) * (d[0] - b[0])]);
      const nn = f[1] < 0 ? [-f[0], -f[1], -f[2]] : f;
      const rgba = j === 0 || i === 0 ? [0.02, 0.02, 0.025, 0.95] : [0.12, 0.13, 0.15, 0.55];
      for (const p of [a, b, c, a, c, d]) camKose.push({ p, n: nn, c: rgba });
    }
  }

  // ============================ 3) DEPO, KUYRUK, SELE ============================
  {
    const zs = [...ucSatirlari(0.44, 0.47, 2, [3, 4, 5][L]), ...satirlar(0.44, -0.1, [0.08, 0.05, 0.03][L]).slice(1, -1), ...ucSatirlari(-0.1, -0.13, 2, [3, 4, 5][L]).reverse()];
    bantlarYaz(boya, depoF, (z) => [0, 0.88, sinir(z, -0.05, 0.4)], 3, zs, () => 0, () => 1, [3, 4, 6][L], () => -1);
    // depo önünde hava ızgaraları (koyu, delikli)
    const dProj = (s) => (z, yy) => { const v = vY(depoF, z, yy), p = depoF(z, v), n = normalBul(depoF, z, v, (q) => [0, 0.88, q]); return s > 0 ? { p, n } : { p: [-p[0], p[1], p[2]], n: [-n[0], n[1], n[2]] }; };
    for (const s of [1, -1]) {
      govde.ayar('#050506', M.DOKULU);
      bolge(govde, [[0.43, 0.94], [0.30, 0.955], [0.30, 0.99], [0.42, 0.975]], 4, 2, dProj(s), 0.0022);
      if (L >= 2) {
        govde.ayar('#2c2e33', M.ALU_MAT);
        for (let i = 0; i < 6; i++) for (let j = 0; j < 3; j++) {
          const z = 0.415 - i * 0.02, yy = 0.95 + j * 0.011 + (i % 2) * 0.005;
          bolge(govde, [[z, yy], [z - 0.008, yy], [z - 0.008, yy + 0.006], [z, yy + 0.006]], 1, 1, dProj(s), 0.0028);
        }
      }
    }
    // yakıt kapağı
    const k0 = depoF(0.2, 0);
    govde.ayar('#c4c8cd', M.ALU);
    silindir(govde, [0, k0[1] - 0.004, 0.2], [0, k0[1] + 0.0035, 0.2], 0.04, [10, 16, 24][L]);
    govde.ayar('#1b1c1f', M.SIYAH);
    silindir(govde, [0, k0[1], 0.2], [0, k0[1] + 0.0045, 0.2], 0.03, [10, 16, 24][L]);
  }
  const stopNoktalari = [];
  {
    const zs = [...satirlar(-0.28, -1.05, [0.08, 0.05, 0.03][L]), ...ucSatirlari(-1.05, -1.085, 1.6, [3, 4, 6][L]).reverse().slice(1)];
    bantlarYaz(boya, kuyrukF, (z) => [0, 0.88, Math.max(z, -0.95)], 4, zs, () => 0, () => 1, [3, 4, 5][L], (i) => (i >= 3 ? 1 : -1));
    // stop: kuyruğun alt kırımı boyunca iki ince LED çizgisi
    const hat = []; for (let i = 0; i <= 10; i++) { const z = kar(-0.9, -1.06, i / 10); hat.push(kuyrukF(z, 0.75)); }
    for (const s of [1, -1]) {
      const h = hat.map((p) => [s * (p[0] + 0.002), p[1] - 0.002, p[2]]);
      govde.ayar('#ff2a22', M.LED, K.STOP);
      supur(govde, h, () => [0.0035, 0.0035, 2], 5);
      stopNoktalari.push({ x: h[5][0], y: h[5][1], z: h[5][2] });
    }
    // sele (kuyruğun önünde, koyu alcantara)
    const SY = egri([[-0.5, 0.875], [-0.4, 0.858], [-0.25, 0.845], [-0.12, 0.85], [-0.06, 0.865]]), SW = egri([[-0.5, 0.11], [-0.35, 0.14], [-0.2, 0.14], [-0.09, 0.115], [-0.06, 0.09]]);
    const seleF = (z, v) => { const zz = sinir(z, -0.475, -0.085), k = z > zz ? ucK(z, -0.085, -0.06, 2.6) : ucK(-z, 0.475, 0.5, 2.6); const yt = SY(z), w = SW(zz); const t = v * Math.PI * 0.5; const x = w * Math.pow(Math.sin(t), 0.6), y = yt - (0.11) * Math.pow(1 - Math.cos(t), 1.4); const yc = yt - 0.05; return [x * k, yc + (y - yc) * k, z]; };
    const zsS = [...ucSatirlari(-0.085, -0.06, 2.6, 3), ...satirlar(-0.085, -0.475, [0.08, 0.05, 0.03][L]).slice(1, -1), ...ucSatirlari(-0.475, -0.5, 2.6, 3).reverse()];
    yuzeyYaz(govde, seleF, (z) => [0, SY(z) - 0.06, sinir(z, -0.44, -0.12)], zsS, () => 0, () => 0.95, [6, 10, 14][L], (z, v) => (v < 0.5 ? ['#17181b', M.ALCANTARA] : ['#101113', [0.7, 0]]));
  }

  // ============================ 4) ŞASİ, MOTOR, EGZOZ, AYAKLIKLAR ============================
  {
    // ön şasi yanları (koyu alüminyum, depo ile kaporta arasındaki boşlukta)
    govde.ayar('#3a3d42', M.ALU_MAT);
    for (const s of [1, -1]) supur(govde, yumusakYol([[s * 0.05, 0.94, 0.43], [s * 0.13, 0.9, 0.34], [s * 0.155, 0.82, 0.16], [s * 0.15, 0.62, -0.05], [s * 0.15, 0.46, -0.14]], [6, 9, 14][L]), (t) => [0.016, kar(0.045, 0.06, Math.sin(t * Math.PI)), 4], SEG);
    silindir(govde, ekle(S.dirO, [0, Math.cos(S.tirnak), -Math.sin(S.tirnak)], -0.075), ekle(S.dirO, [0, Math.cos(S.tirnak), -Math.sin(S.tirnak)], 0.065), 0.034, SEG + 2);
    for (const s of [1, -1]) kutuM(govde, [s * 0.152, 0.44, -0.13], [0.03, 0.26, 0.17], 0.03, [0.15, 0, 0], L >= 2 ? 3 : 2);
    // motor (V4): karter ve bloklar (çoğu kaporta içinde)
    govde.ayar('#141517', M.SIYAH);
    kutuM(govde, [0, 0.36, 0.08], [0.27, 0.3, 0.46], 0.05, [0, 0, 0], 2);
    kutuM(govde, [0, 0.62, 0.28], [0.3, 0.24, 0.2], 0.04, [-0.6, 0, 0], 2);
    // debriyaj kapağı (sağ): büyük yuvarlak, parlak halka, delikler
    const dk = [-0.158, 0.3, -0.02];
    govde.ayar('#0d0e10', M.PARLAK_SIYAH);
    silindir(govde, dk, ekle(dk, [-0.03, 0, 0]), 0.1, SEG + 10, 0.095);
    govde.ayar('#c9cdd2', M.ALU);
    silindir(govde, ekle(dk, [-0.028, 0, 0]), ekle(dk, [-0.036, 0, 0]), 0.088, SEG + 10, 0.084);
    govde.ayar('#0a0a0b', M.PARLAK_SIYAH);
    silindir(govde, ekle(dk, [-0.03, 0, 0]), ekle(dk, [-0.04, 0, 0]), 0.074, SEG + 10);
    govde.ayar('#030303', M.SIYAH);
    for (let i = 0; i < 8; i++) { const f = (i / 8) * Math.PI * 2; silindir(govde, ekle(dk, [-0.039, 0.05 * Math.sin(f), 0.05 * Math.cos(f)]), ekle(dk, [-0.0405, 0.05 * Math.sin(f), 0.05 * Math.cos(f)]), 0.011, 8); }
    govde.ayar('#b9bec4', M.ALU);
    silindir(govde, ekle(dk, [-0.04, 0, 0]), ekle(dk, [-0.046, 0, 0]), 0.022, 10);
    // jeneratör kapağı (sol)
    govde.ayar('#101113', M.PARLAK_SIYAH);
    silindir(govde, [0.15, 0.32, 0.1], [0.172, 0.32, 0.1], 0.085, SEG + 8, 0.078);
    // radyatör
    govde.ayar('#141517', M.DOKULU);
    kutuM(govde, [0, 0.57, 0.52], [0.42, 0.34, 0.035], 0.01, [-0.22, 0, 0]);
    // manifold: 4 boru motorun önünden karın altına (ön alttan görünür), ısıdan maviye dönmüş
    [-0.105, -0.035, 0.035, 0.105].forEach((xk, i) => {
      govde.ayar(i % 2 ? '#7d6f8f' : '#a08a64', M.SATEN);
      supur(govde, yumusakYol([[xk, 0.6, 0.41], [xk * 1.05, 0.5, 0.46], [xk * 0.95, 0.33, 0.44], [xk * 0.6, 0.2, 0.32], [xk * 0.3, 0.165, 0.14], [xk * 0.1, 0.17, 0.0]], [5, 8, 14][L]), () => [0.019, 0.019, 2], SEG, { kapak: false });
    });
    // BÜYÜK EGZOZ: karın arkasından taşan kutu (grafit, karbon ısı kalkanı) ve sağda iki katlı titanyum uç
    govde.ayar('#1a1b1e', M.SATEN);
    kutuM(govde, [-0.1, 0.255, -0.18], [0.21, 0.21, 0.4], 0.065, [0.08, 0, 0], L >= 2 ? 3 : 2);
    govde.ayar(KARBON, M.KARBON);
    kutuM(govde, [-0.203, 0.26, -0.2], [0.012, 0.14, 0.3], 0.006, [0.08, 0, 0]);
    govde.ayar('#c8ccd1', M.ALU);
    for (const [y0, y1] of [[0.215, 0.27], [0.315, 0.38]]) {
      const a = [-0.175, y0, -0.33], b = [-0.205, y1, -0.5];
      const yol = [a, [kar(a[0], b[0], 0.5), kar(a[1], b[1], 0.5), kar(a[2], b[2], 0.5)], b];
      supur(govde, yol, (t) => { const r = kar(0.038, 0.047, t); return [r, r * 0.9, 2.6]; }, SEG + 6, { yukari: [0, 1, 0] });
      // ısı rengi: uçta altın-mavi halka, içte koyu
      govde.ayar('#8a7aa0', M.SATEN);
      const d = birim(fark(b, a));
      supur(govde, [ekle(b, d, -0.04), ekle(b, d, -0.012)], () => [0.0478, 0.0432, 2.6], SEG + 6, { yukari: [0, 1, 0], kapak: false });
      govde.ayar('#060606', M.SIYAH);
      supur(govde, [ekle(b, d, -0.03), ekle(b, d, 0.001)], () => [0.036, 0.031, 2.6], SEG + 6, { yukari: [0, 1, 0] });
      govde.ayar('#c8ccd1', M.ALU);
    }
    // ayaklıklar: işlenmiş alüminyum plakalar, topuk koruyucu, tırtıllı basamak, vites (sol) ve fren (sağ) pedalı
    for (const s of [1, -1]) {
      govde.ayar('#c3c7cc', M.ALU);
      kutuM(govde, [s * 0.176, 0.4, -0.19], [0.012, 0.14, 0.075], 0.008, [0.6, 0, 0]);
      kutuM(govde, [s * 0.186, 0.38, -0.25], [0.006, 0.07, 0.09], 0.01, [0.2, 0, 0]);
      silindir(govde, [s * 0.185, 0.355, -0.225], [s * 0.255, 0.355, -0.225], 0.011, SEG);
      govde.ayar('#1c1d20', M.DOKULU);
      silindir(govde, [s * 0.205, 0.355, -0.225], [s * 0.25, 0.355, -0.225], 0.0125, SEG);
      govde.ayar('#9ea3a9', M.ALU);
      supur(govde, [[s * 0.19, 0.36, -0.215], [s * 0.2, 0.335, -0.12], [s * 0.215, 0.36, -0.075]], () => [0.008, 0.006, 3], 4);
      silindir(govde, [s * 0.205, 0.362, -0.078], [s * 0.245, 0.362, -0.078], 0.007, 6);
    }
    // aynalar (kaportada), sinyalleri ayna gövdesinde
    for (const s of [1, -1]) {
      const a = kaportaF(0.58, 0.4);
      govde.ayar('#0c0d0f', M.PARLAK_SIYAH);
      supur(govde, [[s * (a[0] - 0.02), a[1] + 0.01, 0.58], [s * (a[0] + 0.02), a[1] + 0.05, 0.575]], () => [0.009, 0.006, 3], 4);
      kutuM(govde, [s * (a[0] + 0.055), a[1] + 0.07, 0.565], [0.115, 0.05, 0.055], 0.02, [0, 0, s * 0.1], L >= 2 ? 3 : 2);
      govde.ayar('#55606b', M.KROM);
      kutuM(govde, [s * (a[0] + 0.056), a[1] + 0.071, 0.537], [0.1, 0.036, 0.004], 0.002, [0, 0, s * 0.1]);
      govde.ayar('#ff9a1e', M.LED, s > 0 ? K.SOL : K.SAG);
      kutuM(govde, [s * (a[0] + 0.065), a[1] + 0.057, 0.594], [0.085, 0.007, 0.006], 0.003, [0, 0, s * 0.1]);
    }
    // plaka askısı (kuyruk altından), arka sinyaller, plaka ışığı
    govde.ayar('#121315', M.PLASTIK);
    supur(govde, yumusakYol([[0, 0.935, -0.78], [0, 0.84, -0.9], [0, 0.75, -0.97]], 5), (t) => [kar(0.04, 0.06, t), 0.012, 3], SEG, { yukari: [0, 0.6, -1] });
    kutuM(govde, [0, 0.69, -0.985], [0.2, 0.15, 0.012], 0.006, [0.3, 0, 0]);
    govde.ayar('#ffffff', M.LED, K.PLAKA);
    kutuM(govde, [0, 0.765, -0.97], [0.04, 0.006, 0.012], 0.002, [0.3, 0, 0]);
    for (const s of [1, -1]) {
      govde.ayar('#121315', M.PLASTIK);
      silindir(govde, [s * 0.04, 0.77, -0.965], [s * 0.1, 0.775, -0.97], 0.006, 6);
      govde.ayar('#ff9a1e', M.LED, s > 0 ? K.SOL : K.SAG);
      silindir(govde, [s * 0.1, 0.775, -0.97], [s * 0.13, 0.775, -0.97], 0.011, 8, 0.009);
    }
  }
  const GOST_M = [0, 1.052, 0.462], GOST_N = birim([0, 0.5, -0.87]);
  {
    govde.ayar('#0c0d0f', M.PLASTIK);
    const e = new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), new THREE.Vector3(...GOST_N)));
    kutuM(govde, ekle(GOST_M, GOST_N, -0.019), [0.15, 0.095, 0.03], 0.008, [e.x, e.y, e.z]);
  }

  // ============================ 5) ÖN TAKIM (Süper Sport ile aynı yapı) ============================
  const { aksY, elcikYerel } = sporOnTakim(ustY, altY, L, SEG, { kaliperRenk: '#a7acb2', diskR: 0.165 });

  // ============================ 6) TEK KOLLU SALINCAK (sol) ============================
  const PV = S.pivot, pv = (p) => [p[0] - PV[0], p[1] - PV[1], p[2] - PV[2]];
  {
    const y = salY;
    y.ayar('#16171a', M.SATEN);
    supur(y, yumusakYol([[0.13, 0.43, -0.15], [0.135, 0.41, -0.36], [0.122, S.rArka + 0.01, S.arkaAks + 0.06]], [6, 9, 14][L]).map(pv), (t) => [kar(0.03, 0.022, t), kar(0.065, 0.058, t), 3.5], SEG + 2, { yukari: [0, 1, 0] });
    // aks taşıyıcı (eksantrik halka)
    silindir(y, pv([0.098, S.rArka, S.arkaAks]), pv([0.135, S.rArka, S.arkaAks]), 0.075, SEG + 8);
    y.ayar('#c9cdd2', M.ALU);
    silindir(y, pv([0.134, S.rArka, S.arkaAks]), pv([0.138, S.rArka, S.arkaAks]), 0.05, SEG + 6);
    y.ayar('#16171a', M.SATEN);
    silindir(y, pv([-0.14, 0.43, -0.15]), pv([0.15, 0.43, -0.15]), 0.04, SEG + 2);
    supur(y, [pv([0.1, 0.4, -0.2]), pv([-0.05, 0.42, -0.2])], () => [0.03, 0.03, 3], 6);
    // zincir (sol, dişli en dışta)
    if (L >= 1) {
      const xz = 0.142, onD = [0.4, -0.07], rOn = 0.042, arD = [S.rArka, S.arkaAks], rAr = 0.103;
      const dz = arD[1] - onD[1], dy = arD[0] - onD[0], Ld = Math.hypot(dz, dy), nrm = [-dz / Ld, dy / Ld];
      for (const s of [1, -1]) {
        const a = [onD[0] + nrm[0] * s * rOn, onD[1] + nrm[1] * s * rOn], b = [arD[0] + nrm[0] * s * rAr, arD[1] + nrm[1] * s * rAr];
        const n = L >= 2 ? 40 : 16;
        for (let i = 0; i < n; i++) {
          y.ayar(i % 2 ? '#3c3e42' : '#222326', M.ALU_MAT);
          const p0 = [xz, kar(a[0], b[0], i / n), kar(a[1], b[1], i / n)], p1 = [xz, kar(a[0], b[0], (i + 1) / n), kar(a[1], b[1], (i + 1) / n)];
          supur(y, [pv(p0), pv(p1)], () => [0.008, 0.0065, 4], 4, { yukari: [0, nrm[0] * s, nrm[1] * s], kapak: false });
        }
      }
    }
    // arka kaliper (sol, aks taşıyıcının altında)
    y.ayar('#a7acb2', M.KALIPER);
    y.yKutu(...pv([0.072, S.rArka - 0.1, S.arkaAks + 0.03]), 0.04, 0.05, 0.075, 0.012, 2);
    // karbon arka çamurluk
    y.ayar(KARBON, [0.42, 0.12]);
    const nA = [5, 8, 12][L];
    for (let i = 0; i < nA; i++) {
      const a0 = kar(0.55, 1.95, i / nA), a1 = kar(0.55, 1.95, (i + 1) / nA), rr = S.rArka + 0.026, w = 0.11;
      const p = (a, x) => pv([x, S.rArka + rr * Math.sin(a), S.arkaAks + rr * Math.cos(a)]);
      const n0 = [0, Math.sin(a0), Math.cos(a0)], n1 = [0, Math.sin(a1), Math.cos(a1)];
      for (const sg of [1, -1]) {
        const q = (a, x) => { const pp = p(a, x); return sg > 0 ? pp : [pp[0], pp[1] - Math.sin(a) * 0.003, pp[2] - Math.cos(a) * 0.003]; };
        const t0 = sg > 0 ? n0 : n0.map((c) => -c), t1 = sg > 0 ? n1 : n1.map((c) => -c);
        duzDortlu(y, q(a0, -w), q(a1, -w), q(a1, w), q(a0, w), birim(ekle(t0, t1)));
      }
    }
  }
  govde.ayar('#2a2c30', M.ALU_MAT);
  silindir(govde, [0.135, 0.4, -0.07], [0.15, 0.4, -0.07], 0.045, SEG + 4); // ön dişli

  // ============================ 7) YAN SEHPA ============================
  const sehpaPivot = [0.13, 0.285, -0.06];
  const sehpaY = new Yigin(); sehpaY.ince = L >= 2;
  sehpaY.ayar('#1a1b1e', M.ALU_MAT);
  supur(sehpaY, [[0, 0, 0], [0, -0.27, 0]], (t) => [kar(0.011, 0.008, t), kar(0.011, 0.008, t), 2], 6);
  sehpaY.yKutu(0, -0.275, 0.012, 0.03, 0.01, 0.05, 0.004, 1);

  // ============================ 8) TEKERLER VE BİRLEŞTİRME ============================
  const onTekerY = tekerYigini(L, { R: S.rOn, tac: S.tacOn, lastikEn: 0.122, jantEn: 0.089, on: true, dudak: '#1d1e21', diskR: 0.165 });
  const arkaTekerY = tekerYigini(L, { R: S.rArka, tac: 0.13, lastikEn: 0.2, jantEn: 0.152, on: false, dudak: '#1d1e21', tekKol: true });

  return motorBirlestir({
    ad: 'hiper', sec, bilgi, mobil, sade, L, plakaYazi, mal: { lamba, boyaM, ayrM, camM },
    yigin: { boya, govde, ustY, altY, salY, onTekerY, arkaTekerY, sehpaY, camKose },
    olc: {
      onAks: S.onAks, arkaAks: S.arkaAks, rOn: S.rOn, rArka: S.rArka, rOrt: S.rOrt, tirnak: S.tirnak, dirO: S.dirO, pivot: S.pivot, aksY, catalOfs: S.catalOfs,
      tac: (S.tacOn + 0.13) / 2, goz: GOZ, sehpaPivot, sehpaAcik: [0.17, -0.221, 0.03], sehpaBoy: 0.28,
      plakaMerkez: [0, 0.69, -0.992], plakaEgim: 0.3, plakaBoyut: [0.18, 0.13], gostM: GOST_M, gostN: GOST_N, gostEbeveyn: 'govde',
      catalSinir: [-0.05, 0.115], salSinir: [-0.12, 0.18],
    },
    farNoktalari, stopNoktalari, elcikYerel, surusVarsayilan: HIPER_SURUS,
  });
}
