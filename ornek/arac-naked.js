// Çıplak (naked) motosiklet (üç silindirli, 900 cc sınıfı, 2020'ler): markasız, özgün tasarım. Örnek alınan sınıf:
// bugünün kaportasız cadde motosikletleri (açıkta duran motor, bronz boru şasi, geniş gidon, gidona bağlı küçük LED far
// maskesi, omuzlu depo ve radyatörü saran kanatlar, motorun altında karın parçası, kısa ve yukarı kalkık kuyruk, gidon
// ucunda aynalar, sağda alçak kısa egzoz). Logo, amblem ya da tanınır bir model ayrıntısı yok.
// Boyalı parçalar: depo, kanatlar, karın, kuyruk (gövde) ve far maskesi (gidonla döner). Hareket, sürücü ve araç arayüzü
// ortak (arac-motor.js motorBirlestir); çatalın altı, fren ve tekerler Süper Sport ile aynı yapı. Sürücü yarı dik oturur.
// Yerel eksenler: +Z ileri, +X sol, +Y yukarı; lastiklerin altı tam y = 0.
import * as THREE from './lib/three.module.js';
import { egri, M, K, Yigin } from './arac-ortak.js';
import {
  SPOR_SASI, motorMalzemeleri, motorBirlestir, sporOnTakim, tekerYigini, ucK, ucSatirlari, satirlar,
  yuzeyYaz, supur, silindir, kutuM, bolge, dortlu, duzDortlu, ekle, fark, capraz, ic, birim, sinir, kar, yumusakYol,
} from './arac-motor.js';

// ~190 kg, ~120 PS: 0-100 ~3,2 sn, ~235 km/sa; dik oturuş, çevik dönüş
export const NAKED_SURUS = {
  maxHiz: 65, ivme: 14.2, fren: 20, donus: 1.2, agirlik: 262, yerdenYukseklik: 0.13, tekerYaricap: 0.31, aks: 1.42,
  yariEn: 0.46, burun: 1.05,
};

const S = SPOR_SASI;
const GOZ = [0, 1.53, -0.03];
const CATAL_X = 0.105;
const BRONZ = '#8c5a34', KOYU = '#17181b', MOTOR = '#26282c', MAGNEZ = '#4b4f55', ALU = '#b4b9bf', CELIK = '#c6cacf', KARBON = '#121315';

// ---------------------------------------------------------------------------------------------
// Yardımcılar
// ---------------------------------------------------------------------------------------------
function tablo(zs, sutunlar) { const r = {}; for (const [ad, d] of Object.entries(sutunlar)) r[ad] = egri(zs.map((z, i) => [z, d[i]])); return r; }
// noktalar(z) → [[x, y] ...] (üstten alta); siskin[i]: bant i'nin dışa şişkinliği (bant boyuna oran); uc: yuvarlak uçlar
function fasetF(noktalar, siskin, uc = null) {
  const nb = siskin.length;
  return (z, v) => {
    const P = noktalar(z);
    const i = Math.min(nb - 1, Math.max(0, Math.floor(v * nb))), t = v * nb - i;
    const a = P[i], b = P[i + 1], dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy) || 1;
    const sk = siskin[i] * L * Math.sin(Math.PI * t);
    let x = a[0] + dx * t + (-dy / L) * sk, y = a[1] + dy * t + (dx / L) * sk;
    if (uc) { const k = uc.k(z), yc = typeof uc.y === 'function' ? uc.y(z) : uc.y; x *= k; y = yc + (y - yc) * k; }
    return [Math.max(0, x), y, z];
  };
}
// her bant kendi ızgarasıyla: normaller bant içinde (kırımlar keskin)
function bantlarYaz(hedef, F, merkez, nb, zs, sutunBant, desen, sec = {}) {
  for (let i = 0; i < nb; i++) {
    const a = i / nb, b = (i + 1) / nb;
    yuzeyYaz(hedef, (z, v) => F(z, sinir(v, a, b)), merkez, zs, () => a, () => b, sutunBant, () => ['#ffffff', [0, 0]], { ...sec, desen: (z, v, p) => desen(i, z, v, p) });
  }
}
// Kabuk panel: üst ve alt kenar eğrileri arasında dışa şişkin, kalınlıklı yüzey (iki yanda). ust/alt: [[x, y, z] ...]
// icM: iç yüzün yığını (koyu); desen(u, w, p) > 0: siyah
function kabukPanel(y, ust, alt, { nu, nw, sis = 0.02, kal = 0.006, desen = () => -1, icY = null, donus = null }) {
  const eU = yumusakYol(ust, nu), eA = yumusakYol(alt, nu), P = [], N = [];
  let n0 = birim(capraz(fark(eU[nu], eU[0]), fark(eA[nu >> 1], eU[nu >> 1])));
  if (n0[0] < 0) n0 = [-n0[0], -n0[1], -n0[2]];
  for (let i = 0; i <= nu; i++) {
    const s = []; for (let j = 0; j <= nw; j++) { const w = j / nw, k = Math.sin(Math.PI * w) * (0.55 + 0.45 * Math.sin(Math.PI * i / nu)); s.push(ekle([kar(eU[i][0], eA[i][0], w), kar(eU[i][1], eA[i][1], w), kar(eU[i][2], eA[i][2], w)], n0, sis * k)); }
    P.push(s);
  }
  for (let i = 0; i <= nu; i++) { const s = []; for (let j = 0; j <= nw; j++) {
    let n = birim(capraz(fark(P[Math.min(nu, i + 1)][j], P[Math.max(0, i - 1)][j]), fark(P[i][Math.min(nw, j + 1)], P[i][Math.max(0, j - 1)])));
    if (ic(n, n0) < 0) n = [-n[0], -n[1], -n[2]]; s.push(n); } N.push(s); }
  const yaz = (yy, p, n, d) => { const f = capraz(fark(p[2], p[0]), fark(p[3], p[1])), o = ekle(ekle(n[0], n[1]), ekle(n[2], n[3])); for (const q of ic(f, o) >= 0 ? [0, 1, 2, 0, 2, 3] : [0, 2, 1, 0, 3, 2]) { if (d) yy.k = d[q]; yy.kose(p[q], n[q]); } };
  for (const sx of [1, -1]) {
    const m = (p) => { const q = [p[0] * sx, p[1], p[2]]; return donus ? donus(q) : q; }, mn = (n) => { const q = [n[0] * sx, n[1], n[2]]; return donus ? birim(fark(donus(q), donus([0, 0, 0]))) : q; };
    for (let i = 0; i < nu; i++) for (let j = 0; j < nw; j++) {
      const k = [[i, j], [i + 1, j], [i + 1, j + 1], [i, j + 1]];
      yaz(y, k.map(([a, b]) => m(P[a][b])), k.map(([a, b]) => mn(N[a][b])), k.map(([a, b]) => desen(a / nu, b / nw, P[a][b])));
      const icp = k.map(([a, b]) => m(ekle(P[a][b], N[a][b], -kal))), icn = k.map(([a, b]) => mn(N[a][b]).map((q) => -q));
      if (icY) { icY.ayar('#101113', M.SIYAH); yaz(icY, icp, icn, null); } else yaz(y, icp, icn, [1, 1, 1, 1]);
    }
    const kenar = (a, b, ice) => { const pa = P[a[0]][a[1]], pb = P[b[0]][b[1]], na = N[a[0]][a[1]], nb = N[b[0]][b[1]], qa = ekle(pa, na, -kal), qb = ekle(pb, nb, -kal);
      let f = birim(capraz(fark(qb, pa), fark(qa, pb))); if (ic(f, fark(pa, P[ice[0]][ice[1]])) < 0) f = f.map((q) => -q);
      const nn = mn(f), da = desen(a[0] / nu, a[1] / nw, pa), db = desen(b[0] / nu, b[1] / nw, pb); yaz(y, [m(pa), m(pb), m(qb), m(qa)], [nn, nn, nn, nn], [da, db, db, da]); };
    for (let i = 0; i < nu; i++) { kenar([i, 0], [i + 1, 0], [i, 1]); kenar([i, nw], [i + 1, nw], [i, nw - 1]); }
    for (let j = 0; j < nw; j++) { kenar([0, j], [0, j + 1], [1, j]); kenar([nu, j], [nu, j + 1], [nu - 1, j]); }
  }
  y.k = K.YOK;
  return (s) => (u, w) => { const a = sinir(u, 0, 1) * nu, b = sinir(w, 0, 1) * nw, i = Math.min(nu - 1, Math.floor(a)), j = Math.min(nw - 1, Math.floor(b)), f = a - i, g = b - j;
    const h = (T) => [0, 1, 2].map((e) => kar(kar(T[i][j][e], T[i + 1][j][e], f), kar(T[i][j + 1][e], T[i + 1][j + 1][e], f), g)), p = h(P), n = birim(h(N)); return { p: [p[0] * s, p[1], p[2]], n: [n[0] * s, n[1], n[2]] }; };
}
// Halka dizisi: aynı sayıda köşeli yarım çokgenler (x ≥ 0, ilk ve son köşe ortada) → iki yanlı fasetli kabuk
function halkaKabuk(y, halkalar, donus, desen = () => -1) {
  const n = halkalar[0].length;
  for (let h = 0; h < halkalar.length - 1; h++) for (let i = 0; i < n - 1; i++) for (const sx of [1, -1]) {
    const m = (p) => [p[0] * sx, p[1], p[2]], q = [halkalar[h][i], halkalar[h][i + 1], halkalar[h + 1][i + 1], halkalar[h + 1][i]].map(m);
    const o = q.reduce((a, b) => ekle(a, b, 0.25), [0, 0, 0]), f0 = fark(o, [0, 0.87, o[2] - 0.02]);
    y.k = desen(h, i); const d = q.map(donus);
    duzDortlu(y, d[0], d[1], d[2], d[3], fark(donus(ekle(o, f0)), donus(o)));
  }
  y.k = K.YOK;
}

// ---------------------------------------------------------------------------------------------
// Depo, kuyruk, sele, karın yüzeyleri
// ---------------------------------------------------------------------------------------------
const DT = tablo([-0.14, -0.05, 0.05, 0.15, 0.23, 0.30], {
  yt: [0.862, 0.915, 0.99, 1.036, 1.036, 0.995], x1: [0.04, 0.055, 0.072, 0.088, 0.088, 0.072],
  x2: [0.10, 0.125, 0.166, 0.203, 0.212, 0.19], y2: [0.832, 0.856, 0.892, 0.925, 0.935, 0.925],
  x3: [0.098, 0.108, 0.126, 0.158, 0.18, 0.17], yb: [0.775, 0.78, 0.785, 0.80, 0.81, 0.82],
});
const depoF = fasetF((z) => { const q = sinir(z, -0.12, 0.275), yt = DT.yt(q); return [[0, yt], [DT.x1(q), yt - 0.012], [DT.x2(q), DT.y2(q)], [DT.x3(q), DT.yb(q)]]; }, [0.03, 0.07, -0.05],
  { y: (z) => (z > 0 ? 0.91 : 0.815), k: (z) => (z > 0.275 ? ucK(z, 0.275, 0.312, 2.6) : ucK(-z, 0.12, 0.16, 2)) });
const depoMerkez = (z) => [0, 0.87, sinir(z, -0.06, 0.24)];

const QT = tablo([-0.92, -0.82, -0.70, -0.56, -0.42, -0.28], {
  yt: [0.985, 0.972, 0.945, 0.896, 0.835, 0.80], x1: [0.018, 0.034, 0.05, 0.065, 0.08, 0.09],
  x2: [0.036, 0.062, 0.088, 0.112, 0.13, 0.138], y2: [0.976, 0.95, 0.91, 0.858, 0.804, 0.765],
  x3: [0.026, 0.046, 0.066, 0.086, 0.103, 0.112], y3: [0.958, 0.918, 0.87, 0.815, 0.755, 0.71],
});
const kuyrukF = fasetF((z) => { const q = sinir(z, -0.9, -0.28), yt = QT.yt(q); return [[0, yt], [QT.x1(q), yt - 0.008], [QT.x2(q), QT.y2(q)], [QT.x3(q), QT.y3(q)], [0, QT.y3(q) - 0.01]]; }, [0.04, 0.06, 0.03, 0.02],
  { y: 0.97, k: (z) => ucK(-z, 0.9, 0.935, 1.6) });

const KT = tablo([-0.14, 0, 0.14, 0.26, 0.34], {
  x0: [0.135, 0.15, 0.152, 0.138, 0.112], y0: [0.225, 0.25, 0.268, 0.285, 0.30], x1: [0.14, 0.155, 0.157, 0.142, 0.115], y1: [0.20, 0.21, 0.22, 0.238, 0.262],
  x2: [0.088, 0.10, 0.10, 0.086, 0.06], y2: [0.152, 0.142, 0.142, 0.158, 0.19], y3: [0.147, 0.135, 0.134, 0.148, 0.18],
});
const karinF = fasetF((z) => { const q = sinir(z, -0.14, 0.34); return [[KT.x0(q), KT.y0(q)], [KT.x1(q), KT.y1(q)], [KT.x2(q), KT.y2(q)], [0, KT.y3(q)]]; }, [0.02, 0.05, 0.02]);

// ---------------------------------------------------------------------------------------------
export function nakedOlustur(sec = {}, bilgi = null) {
  const mobil = !!sec.mobil;
  const sade = sec.ic === false;
  const L = sade ? (mobil ? 0 : 1) : (mobil ? 1 : 2);
  const renk = sec.renk ?? bilgi?.varsayilanRenk ?? '#1f5a70';
  const plakaYazi = sec.plaka ?? bilgi?.varsayilanPlaka ?? '04 NK 900';
  const { lamba, boyaM, ayrM, camM } = motorMalzemeleri(renk, sade, mobil);
  const boya = new Yigin(), ustBoya = new Yigin(), govde = new Yigin(), ustY = new Yigin(), altY = new Yigin(), salY = new Yigin();
  for (const y of [govde, ustY, altY, salY]) y.ince = L >= 2;
  boya.ayar('#ffffff', [0, 0]); ustBoya.ayar('#ffffff', [0, 0]);
  const SEG = [6, 8, 12][L];

  // ============================ 1) DEPO, KANATLAR, KARIN ============================
  {
    const zs = [...ucSatirlari(0.275, 0.312, 2.6, [3, 4, 6][L]), ...satirlar(0.275, -0.12, [0.08, 0.05, 0.028][L]).slice(1, -1), ...ucSatirlari(-0.12, -0.16, 2, [3, 4, 5][L]).reverse()];
    // orta sırtta siyah şerit, diz çukurları siyah
    bantlarYaz(boya, depoF, depoMerkez, 3, zs, [3, 4, 7][L], (i, z, v, p) => (i === 2 ? 1 : 0.03 - Math.abs(p[0])));
    const k0 = depoF(0.14, 0);
    govde.ayar(CELIK, M.ALU); silindir(govde, [0, k0[1] - 0.004, 0.14], [0, k0[1] + 0.0035, 0.14], 0.042, [10, 16, 26][L]);
    govde.ayar('#1b1c1f', M.SIYAH); silindir(govde, [0, k0[1], 0.14], [0, k0[1] + 0.0048, 0.14], 0.031, [10, 16, 26][L]);
    if (L >= 2) { govde.ayar(CELIK, M.ALU); for (let i = 0; i < 6; i++) { const f = i / 6 * Math.PI * 2; silindir(govde, [0.0365 * Math.cos(f), k0[1] + 0.003, 0.14 + 0.0365 * Math.sin(f)], [0.0365 * Math.cos(f), k0[1] + 0.0052, 0.14 + 0.0365 * Math.sin(f)], 0.0032, 6); } }
    // depo altı dolgu (elektrik kutusu, hava filtresi): boşluktan gökyüzü görünmesin
    govde.ayar('#0f1012', M.PLASTIK);
    kutuM(govde, [0, 0.765, 0.05], [0.235, 0.16, 0.40], 0.03);
    kutuM(govde, [0, 0.745, -0.19], [0.19, 0.17, 0.24], 0.03, [-0.12, 0, 0]);
  }
  const nuK = [5, 8, 14][L], nwK = [2, 3, 5][L];
  // kanatlar: depo omzundan öne-aşağı, radyatörün yanına; arkaya doğru sivrilir
  const kanat = kabukPanel(boya, [[0.192, 0.905, 0.035], [0.224, 0.925, 0.20], [0.227, 0.885, 0.36], [0.196, 0.815, 0.50]], [[0.187, 0.872, 0.035], [0.214, 0.80, 0.17], [0.224, 0.725, 0.32], [0.194, 0.68, 0.435]],
    { nu: nuK, nw: nwK, sis: 0.016, kal: 0.006, icY: govde });
  // ikinci katman: altta siyah kanat (radyatörün yan kapağı)
  govde.ayar('#131416', M.PLASTIK);
  kabukPanel(govde, [[0.205, 0.80, 0.19], [0.213, 0.74, 0.33], [0.185, 0.70, 0.455]], [[0.198, 0.775, 0.19], [0.196, 0.655, 0.31], [0.178, 0.59, 0.435]], { nu: [4, 6, 10][L], nw: 2, sis: 0.008, kal: 0.005 });
  // kanatta üç hava yarığı ve alt kenar boyunca ince bronz hat
  if (L >= 1) for (const s of [1, -1]) {
    govde.ayar('#060607', M.DOKULU);
    for (let i = 0; i < 3; i++) { const u0 = 0.60 + i * 0.075, w0 = 0.24; bolge(govde, [[u0, w0], [u0 + 0.028, w0], [u0 - 0.008, w0 + 0.42 - i * 0.05], [u0 - 0.036, w0 + 0.42 - i * 0.05]], 1, L >= 2 ? 6 : 3, kanat(s), 0.0022); }
    govde.ayar(BRONZ, M.SATEN); bolge(govde, [[0.10, 0.90], [0.97, 0.90], [0.97, 0.935], [0.10, 0.935]], nuK, 1, kanat(s), 0.002);
  }
  {
    const zsK = satirlar(0.34, -0.14, [0.08, 0.05, 0.03][L]);
    bantlarYaz(boya, karinF, (z) => [0, 0.24, z * 0.8], 3, zsK, [2, 3, 5][L], (i, z, v, p) => 0.188 + (0.3 - z) * 0.02 - p[1], { kabuk: L >= 1 ? 0.004 : 0, astar: govde, basKenar: true });
  }

  // ============================ 2) KUYRUK, SELE ============================
  const stopNoktalari = [];
  {
    const zs = [...satirlar(-0.28, -0.9, [0.08, 0.05, 0.03][L]), ...ucSatirlari(-0.9, -0.935, 1.6, [3, 4, 6][L]).reverse().slice(1)];
    bantlarYaz(boya, kuyrukF, (z) => [0, QT.y2(sinir(z, -0.9, -0.28)) - 0.02, Math.max(z, -0.85)], 4, zs, [3, 4, 5][L], (i) => (i >= 3 ? 1 : -1));
    // stop: kuyruk ucunda iki dilim (ters V) LED
    for (const s of [1, -1]) {
      const hat = []; for (let i = 0; i <= 8; i++) { const p = kuyrukF(kar(-0.80, -0.915, i / 8), 0.75); hat.push([s * (p[0] + 0.001), p[1] - 0.001, p[2]]); }
      govde.ayar('#ff2a22', M.LED, K.STOP); supur(govde, hat, () => [0.0042, 0.0042, 2], 5);
      stopNoktalari.push({ x: s * 0.03, y: 0.955, z: -0.94 });
    }
    govde.ayar('#2a0708', M.LENS); kutuM(govde, [0, 0.968, -0.93], [0.062, 0.017, 0.014], 0.005, [0.25, 0, 0]);
    govde.ayar('#ff2a22', M.LED, K.STOP); kutuM(govde, [0, 0.968, -0.9365], [0.05, 0.007, 0.006], 0.002, [0.25, 0, 0]);
    // seleler: sürücü (alçak, geniş) ve arka (kuyruğun üstünde küçük)
    const sele = (SY, SW, z0, z1, der) => {
      const F = (z, v) => { const a = z1 + 0.025, b = z0 - 0.025, zz = sinir(z, a, b), k = z > b ? ucK(z, b, z0, 2.6) : ucK(-z, -a, -z1, 2.6), yt = SY(z), w = SW(zz), t = v * Math.PI * 0.5; const yc = yt - der * 0.5, yy = yt - der * Math.pow(1 - Math.cos(t), 1.4); return [w * Math.pow(Math.sin(t), 0.6) * k, yc + (yy - yc) * k, z]; };
      const zz = [...ucSatirlari(z0 - 0.025, z0, 2.6, [3, 3, 5][L]), ...satirlar(z0 - 0.025, z1 + 0.025, [0.08, 0.05, 0.028][L]).slice(1, -1), ...ucSatirlari(z1 + 0.025, z1, 2.6, [3, 3, 5][L]).reverse()];
      yuzeyYaz(govde, F, (z) => [0, SY(z) - der * 0.55, sinir(z, z1 + 0.06, z0 - 0.06)], zz, () => 0, () => 0.96, [6, 9, 14][L], (z, v) => (v < 0.52 ? ['#1a1b1e', M.ALCANTARA] : ['#101113', M.DERI]));
      if (L >= 1) { // dikişler
        govde.ayar('#8c5a34', M.KUMAS);
        for (const s of [1, -1]) { const h = []; for (let i = 0; i <= 14; i++) { const p = F(kar(z0 - 0.03, z1 + 0.03, i / 14), 0.52); h.push([s * p[0], p[1] + 0.001, p[2]]); } supur(govde, h, () => [0.0016, 0.0016, 2], 4, { kapak: false }); }
      }
    };
    sele(egri([[-0.52, 0.908], [-0.44, 0.872], [-0.34, 0.848], [-0.22, 0.84], [-0.13, 0.858], [-0.08, 0.884]]), egri([[-0.52, 0.112], [-0.36, 0.146], [-0.22, 0.138], [-0.12, 0.108], [-0.08, 0.09]]), -0.085, -0.515, 0.095);
    sele(egri([[-0.80, 0.988], [-0.66, 0.962], [-0.5, 0.925]]), egri([[-0.80, 0.055], [-0.66, 0.085], [-0.5, 0.108]]), -0.505, -0.79, 0.06);
  }

  // ============================ 3) ŞASİ (BORU), MOTOR, EGZOZ ============================
  const nB = [5, 8, 14][L];
  {
    // direksiyon kafası
    const D = [0, Math.cos(S.tirnak), -Math.sin(S.tirnak)];
    govde.ayar(BRONZ, M.SATEN);
    silindir(govde, ekle(S.dirO, D, -0.075), ekle(S.dirO, D, 0.055), 0.036, SEG + 4);
    const ustB = [[0.03, 0.895, 0.40], [0.11, 0.845, 0.30], [0.168, 0.765, 0.13], [0.168, 0.675, -0.03], [0.15, 0.58, -0.13]];
    const altB = [[0.03, 0.80, 0.435], [0.13, 0.705, 0.335], [0.178, 0.605, 0.20], [0.172, 0.555, 0.04], [0.152, 0.50, -0.12]];
    const yU = yumusakYol(ustB, 24), yA = yumusakYol(altB, 24);
    for (const s of [1, -1]) {
      const a = (p) => [s * p[0], p[1], p[2]];
      supur(govde, yumusakYol(ustB, nB + 2).map(a), () => [0.0165, 0.0165, 2], SEG, { kapak: false });
      supur(govde, yumusakYol(altB, nB + 2).map(a), () => [0.0155, 0.0155, 2], SEG, { kapak: false });
      for (const [i, j] of [[4, 8], [10, 8], [10, 14], [16, 14], [16, 20]]) silindir(govde, a(yU[i]), a(yA[j]), 0.011, SEG - 1); // kafes çaprazları
      // arka şasi (sele altı)
      supur(govde, yumusakYol([[0.155, 0.70, -0.05], [0.122, 0.745, -0.24], [0.085, 0.80, -0.42], [0.05, 0.85, -0.56]], nB).map(a), () => [0.012, 0.012, 2], SEG, { kapak: false });
      supur(govde, yumusakYol([[0.15, 0.56, -0.15], [0.118, 0.68, -0.34], [0.075, 0.81, -0.52]], nB).map(a), () => [0.0105, 0.0105, 2], SEG, { kapak: false });
      // salıncak plakası (dövme alüminyum) ve pivot somunu
      govde.ayar('#33363b', M.ALU_MAT); kutuM(govde, [s * 0.155, 0.46, -0.14], [0.026, 0.27, 0.13], 0.026, [0.12, 0, 0], L >= 2 ? 3 : 2);
      govde.ayar(CELIK, M.ALU); silindir(govde, [s * 0.166, 0.43, -0.15], [s * 0.176, 0.43, -0.15], 0.026, SEG + 6);
      govde.ayar('#1a1b1d', M.SIYAH); silindir(govde, [s * 0.175, 0.43, -0.15], [s * 0.1775, 0.43, -0.15], 0.012, 6);
      govde.ayar(BRONZ, M.SATEN);
    }
  }
  {
    // --- motor: karter, öne yatık üç silindir, kafa, üst kapak ---
    const EG = 0.5, u = [0, Math.cos(EG), Math.sin(EG)], w = [0, -Math.sin(EG), Math.cos(EG)], B0 = [0, 0.47, 0.115];
    const mk = (a, b, x = 0) => ekle(ekle([x, B0[1], B0[2]], u, a), w, b);
    govde.ayar(MOTOR, M.ALU_MAT);
    kutuM(govde, [0, 0.365, 0.05], [0.27, 0.27, 0.40], 0.05, [0, 0, 0], L >= 2 ? 4 : 2);
    kutuM(govde, [0, 0.45, -0.07], [0.24, 0.2, 0.17], 0.04, [0.2, 0, 0], 2); // vites kutusu
    kutuM(govde, mk(0.09, 0), [0.30, 0.19, 0.185], 0.018, [EG, 0, 0], 2);
    govde.ayar('#2f3237', M.ALU_MAT);
    kutuM(govde, mk(0.225, 0), [0.326, 0.095, 0.205], 0.02, [EG, 0, 0], L >= 2 ? 3 : 2);
    govde.ayar(BRONZ, M.SATEN);
    kutuM(govde, mk(0.294, 0), [0.316, 0.05, 0.178], 0.02, [EG, 0, 0], L >= 2 ? 3 : 2);
    if (L >= 1) { // silindir kanatçıkları, kafa cıvataları, bujiler
      govde.ayar('#3a3d42', M.ALU_MAT);
      for (let i = 0; i < 5; i++) kutuM(govde, mk(0.035 + i * 0.029, 0), [0.312, 0.0065, 0.197], 0.003, [EG, 0, 0], 1);
      govde.ayar(CELIK, M.ALU);
      for (const s of [1, -1]) for (const [a, b] of [[0.196, 0.075], [0.196, -0.075], [0.254, 0.075], [0.254, -0.075]]) silindir(govde, mk(a, b, s * 0.16), mk(a, b, s * 0.1675), 0.0075, 6);
      govde.ayar('#0d0e10', M.PLASTIK);
      for (const xk of [-0.095, 0, 0.095]) silindir(govde, mk(0.30, 0, xk), mk(0.335, 0, xk), 0.016, 8);
    }
    // yan kapaklar: debriyaj (sağ, büyük), jeneratör (sol), dişli kapağı (sol), eksantrik zinciri kapağı (sağ)
    const kapak = (m, r, yon, kal, civata) => {
      const g = (d) => [m[0] + yon * d, m[1], m[2]];
      govde.ayar(MAGNEZ, M.SATEN); silindir(govde, m, g(kal * 0.62), r, SEG + 12, r * 0.985);
      silindir(govde, g(kal * 0.62), g(kal), r * 0.985, SEG + 12, r * 0.86);
      govde.ayar('#1a1b1e', M.SATEN); silindir(govde, g(kal), g(kal + 0.004), r * 0.62, SEG + 10, r * 0.58);
      govde.ayar(BRONZ, M.ALU); silindir(govde, g(kal + 0.003), g(kal + 0.0065), r * 0.24, SEG + 4, r * 0.2);
      if (L >= 1) { govde.ayar(CELIK, M.ALU); for (let i = 0; i < civata; i++) { const f = (i + 0.5) / civata * Math.PI * 2; const c = [m[0], m[1] + r * 1.03 * Math.sin(f), m[2] + r * 1.03 * Math.cos(f)]; silindir(govde, c, [c[0] + yon * kal * 0.55, c[1], c[2]], 0.0072, 6); } }
    };
    kapak([-0.13, 0.35, 0.01], 0.098, -1, 0.034, 9);
    kapak([0.13, 0.355, 0.15], 0.082, 1, 0.034, 8);
    govde.ayar('#26282b', M.PLASTIK); kutuM(govde, [0.142, 0.415, -0.045], [0.034, 0.12, 0.15], 0.03, [-0.1, 0, 0], L >= 2 ? 3 : 2);
    govde.ayar('#33363b', M.ALU_MAT); kutuM(govde, ekle(mk(0.09, 0.01), [-0.152, 0, 0]), [0.018, 0.23, 0.09], 0.016, [EG, 0, 0], 2);
    // yağ filtresi (önde), yağ gözü, su pompası ve hortumlar
    govde.ayar('#0e0f11', M.SATEN); silindir(govde, [0.05, 0.335, 0.235], [0.05, 0.31, 0.292], 0.036, SEG + 4);
    govde.ayar('#14161a', M.SIYAH);
    if (L >= 1) {
      supur(govde, yumusakYol([[-0.12, 0.60, 0.46], [-0.165, 0.565, 0.40], [-0.168, 0.48, 0.29], [-0.15, 0.40, 0.20]], nB), () => [0.0155, 0.0155, 2], SEG, { kapak: false });
      supur(govde, yumusakYol([[0.12, 0.765, 0.435], [0.13, 0.765, 0.39], [0.10, 0.735, 0.34]], nB), () => [0.0145, 0.0145, 2], SEG, { kapak: false });
      supur(govde, yumusakYol([[0.11, 0.78, 0.05], [0.166, 0.70, -0.01], [0.16, 0.56, -0.03], [0.15, 0.47, -0.02]], nB), () => [0.0055, 0.0055, 2], 5, { kapak: false }); // tesisat
    }
    // emme boğazları (kafanın arkasında, depoya)
    govde.ayar('#1c1e21', M.PLASTIK);
    for (const xk of [-0.095, 0, 0.095]) silindir(govde, mk(0.225, -0.09, xk), mk(0.31, -0.165, xk), 0.027, SEG + 2);
    // radyatör: petek, yan hazneler, çerçeve, arkada fan
    const RD = [0, 0.685, 0.452], RE = -0.22, rk = (x, yy, z) => ekle(ekle([RD[0] + x, RD[1], RD[2]], [0, Math.cos(RE), Math.sin(RE)], yy), [0, -Math.sin(RE), Math.cos(RE)], z);
    govde.ayar('#0b0c0d', M.DOKULU); kutuM(govde, RD, [0.31, 0.225, 0.026], 0.004, [RE, 0, 0], 1);
    govde.ayar('#2a2c30', M.ALU_MAT);
    for (const s of [1, -1]) kutuM(govde, rk(s * 0.166, 0, 0), [0.03, 0.235, 0.034], 0.012, [RE, 0, 0], 2);
    if (L >= 1) { govde.ayar('#3b3e43', M.ALU_MAT); const n = L >= 2 ? 15 : 7; for (let i = 0; i < n; i++) kutuM(govde, rk(0, -0.1 + 0.2 * i / (n - 1), 0.0135), [0.302, 0.0026, 0.003], 0.0008, [RE, 0, 0], 1); }
    govde.ayar('#101113', M.PLASTIK); silindir(govde, rk(0.02, 0, -0.013), rk(0.02, 0, -0.034), 0.092, SEG + 8);
    // egzoz: üç boru kafadan karın altına
    for (const [i, xk] of [-0.095, 0, 0.095].entries()) {
      const yol = yumusakYol([mk(0.215, 0.09, xk), [xk, 0.60, 0.372], [xk, 0.50, 0.386], [xk * 0.95, 0.38, 0.337], [xk * 0.75, 0.25, 0.285], [xk * 0.42, 0.183, 0.20], [xk * 0.2, 0.176, 0.06]], [6, 10, 18][L]);
      govde.ayar(['#a98f68', '#9b8f86', '#8f7f96'][i], M.SATEN); supur(govde, yol, () => [0.019, 0.019, 2], SEG + 1, { kapak: false });
      govde.ayar(CELIK, M.ALU); const a = mk(0.215, 0.098, xk), b = mk(0.213, 0.112, xk); silindir(govde, a, b, 0.029, SEG + 2);
    }
    // toplayıcı ve sağda alçak, kısa, köşeli susturucu (iki ağızlı)
    govde.ayar('#8b8f95', M.SATEN);
    supur(govde, yumusakYol([[0, 0.178, 0.08], [-0.03, 0.18, -0.08], [-0.10, 0.205, -0.18], [-0.158, 0.25, -0.245]], nB), () => [0.03, 0.03, 2], SEG + 2);
    const sus = [[-0.163, 0.256, -0.245], [-0.176, 0.296, -0.34], [-0.186, 0.335, -0.44], [-0.19, 0.352, -0.49]];
    govde.ayar('#25272b', M.SATEN); supur(govde, yumusakYol(sus, nB), (t) => [kar(0.04, 0.047, t), kar(0.052, 0.066, Math.sqrt(t)), 4.5], SEG + 4, { yukari: [0.12, 1, 0] });
    govde.ayar(CELIK, M.ALU); supur(govde, [[-0.1895, 0.3505, -0.486], [-0.1915, 0.3575, -0.51]], () => [0.049, 0.068, 4.5], SEG + 4, { yukari: [0.12, 1, 0] });
    for (const d of [-0.029, 0.029]) { const a = [-0.191, 0.357 + d, -0.505 + d * 0.32], b = ekle(a, birim([-0.05, 0.3, -1]), 0.02); govde.ayar(CELIK, M.ALU); silindir(govde, a, b, 0.0245, SEG + 6); govde.ayar('#050506', M.SIYAH); silindir(govde, ekle(a, [0, 0, 0]), ekle(b, birim([-0.05, 0.3, -1]), 0.0012), 0.0195, SEG + 6); }
    govde.ayar(KARBON, M.KARBON); supur(govde, yumusakYol([[-0.212, 0.29, -0.27], [-0.2265, 0.322, -0.36], [-0.2355, 0.352, -0.455]], 5), () => [0.0035, 0.036, 4], 6, { yukari: [0.12, 1, 0] });
    // arka amortisör (ortada, bronz yay)
    govde.ayar(ALU, M.ALU); silindir(govde, [0, 0.40, -0.215], [0, 0.70, -0.16], 0.02, SEG);
    if (L >= 1) { govde.ayar(BRONZ, M.SATEN); const yay = [], n = L >= 2 ? 80 : 40; for (let i = 0; i <= n; i++) { const t = i / n, f = t * Math.PI * 2 * 8; yay.push([0.034 * Math.cos(f), 0.43 + t * 0.23, -0.21 + t * 0.043 + 0.034 * Math.sin(f)]); } supur(govde, yay, () => [0.0055, 0.0055, 2], L >= 2 ? 6 : 4, { kapak: false }); }
    // ayaklıklar, vites ve fren pedalı
    for (const s of [1, -1]) {
      govde.ayar('#33363b', M.ALU_MAT); kutuM(govde, [s * 0.172, 0.405, -0.165], [0.014, 0.11, 0.06], 0.007, [0.45, 0, 0]);
      govde.ayar(CELIK, M.ALU); kutuM(govde, [s * 0.182, 0.375, -0.215], [0.005, 0.075, 0.085], 0.01, [0.2, 0, 0]);
      silindir(govde, [s * 0.178, 0.365, -0.18], [s * 0.25, 0.365, -0.18], 0.0115, SEG);
      govde.ayar('#1c1d20', M.DOKULU); silindir(govde, [s * 0.2, 0.365, -0.18], [s * 0.247, 0.365, -0.18], 0.0145, SEG);
      govde.ayar('#9ea3a9', M.ALU); supur(govde, [[s * 0.184, 0.365, -0.175], [s * 0.194, 0.345, -0.08], [s * 0.205, 0.365, -0.035]], () => [0.0075, 0.006, 3], 4);
      silindir(govde, [s * 0.197, 0.367, -0.036], [s * 0.236, 0.367, -0.036], 0.0072, 6);
    }
    // korna ve ön dişli
    govde.ayar('#0e0f11', M.PLASTIK); silindir(govde, [0.06, 0.555, 0.468], [0.06, 0.552, 0.486], 0.032, SEG + 4, 0.028);
    govde.ayar('#2a2c30', M.ALU_MAT); silindir(govde, [0.086, 0.40, -0.07], [0.098, 0.40, -0.07], 0.045, SEG + 4);
  }
  // plaka askısı, arka sinyaller, plaka ışığı
  const plakaMerkez = [0, 0.70, -0.985], plakaEgim = 0.3;
  {
    govde.ayar('#141517', M.PLASTIK);
    supur(govde, yumusakYol([[0, 0.905, -0.76], [0, 0.85, -0.88], [0, 0.78, -0.965]], 5), (t) => [kar(0.034, 0.05, t), 0.011, 3], SEG, { yukari: [0, 0.6, -1] });
    kutuM(govde, [0, 0.70, -0.98], [0.2, 0.15, 0.012], 0.006, [plakaEgim, 0, 0]);
    govde.ayar('#ffffff', M.LED, K.PLAKA); kutuM(govde, [0, 0.774, -0.968], [0.04, 0.006, 0.012], 0.002, [plakaEgim, 0, 0]);
    govde.ayar('#a3140f', M.LENS); kutuM(govde, [0, 0.61, -1.01], [0.06, 0.018, 0.008], 0.003, [plakaEgim, 0, 0]);
    for (const s of [1, -1]) {
      govde.ayar('#141517', M.PLASTIK); silindir(govde, [s * 0.035, 0.80, -0.945], [s * 0.095, 0.805, -0.95], 0.0055, 6);
      govde.ayar('#ff9a1e', M.LED, s > 0 ? K.SOL : K.SAG); kutuM(govde, [s * 0.115, 0.805, -0.952], [0.045, 0.012, 0.012], 0.005, [0, 0, 0]);
    }
  }

  // ============================ 4) ÖN TAKIM ============================
  // çatalın altı, fren, çamurluk ortak; üst (geniş gidon, maske, aynalar) burada
  const { dirTers, aksY } = sporOnTakim(new Yigin(), altY, L, SEG, { kaliperRenk: '#8c5a34' });
  const dirQ = new THREE.Quaternion().setFromRotationMatrix(dirTers), _v = new THREE.Vector3();
  const yer = (p) => { _v.set(p[0], p[1], p[2]).applyMatrix4(dirTers); return [_v.x, _v.y, _v.z]; }, yon = (n) => { _v.set(n[0], n[1], n[2]).applyQuaternion(dirQ); return [_v.x, _v.y, _v.z]; };
  altY.ayar('#1c1d20', M.ALU_MAT);
  for (const s of [1, -1]) supur(altY, [yer([s * 0.1, 0.578, 0.578]), yer([s * 0.064, 0.612, 0.60])], () => [0.006, 0.02, 3], 4);
  const elcikYerel = [], farNoktalari = [];
  const GOST_M = [0, 1.088, 0.437], GOST_N = birim([0, 0.66, -0.75]);
  {
    const y = ustY, tp = (x, t, oz = S.catalOfs) => [x, aksY + t, oz];
    y.ayar('#c79f45', M.SATEN); for (const s of [1, -1]) silindir(y, tp(s * CATAL_X, 0.34), tp(s * CATAL_X, 0.745), 0.0285, SEG + 6);
    y.ayar('#d4b360', M.ALU); for (const s of [1, -1]) silindir(y, tp(s * CATAL_X, 0.745), tp(s * CATAL_X, 0.766), 0.02, SEG + 2);
    y.ayar(BRONZ, M.ALU); for (const s of [1, -1]) silindir(y, tp(s * CATAL_X, 0.766), tp(s * CATAL_X, 0.774), 0.011, 6);
    y.ayar('#2a2c30', M.ALU_MAT); y.yKutu(0, aksY + 0.55, -0.005, 0.27, 0.036, 0.085, 0.015, 2);
    y.ayar('#8d9298', M.ALU); y.yKutu(0, aksY + 0.705, -0.003, 0.265, 0.028, 0.078, 0.012, 2);
    y.ayar('#1b1c1f', M.SIYAH); silindir(y, [0, aksY + 0.718, 0], [0, aksY + 0.732, 0], 0.02, 6);
    // yükselticiler, geniş gidon, orta kelepçe
    const GID = [[0, 1.06, 0.372], [0.09, 1.061, 0.37], [0.185, 1.086, 0.342], [0.27, 1.10, 0.303], [0.405, 1.094, 0.238]];
    y.ayar('#24262a', M.ALU_MAT);
    for (const s of [1, -1]) { kutuM(y, yer([s * 0.045, 1.015, 0.374]), [0.036, 0.085, 0.036], 0.01, [0, 0, 0]); kutuM(y, yer([s * 0.045, 1.06, 0.372]), [0.036, 0.042, 0.044], 0.012, [0, 0, 0]); }
    y.ayar('#3a3d42', M.ALU_MAT);
    supur(y, yumusakYol([...GID.slice(1).reverse().map((p) => [-p[0], p[1], p[2]]), ...GID], [12, 18, 32][L]).map(yer), (t) => { const r = 0.0112 + 0.0034 * Math.max(0, 1 - Math.abs(t - 0.5) / 0.24); return [r, r, 2]; }, SEG);
    for (const s of [1, -1]) {
      const a = (p) => [s * p[0], p[1], p[2]], i0 = yer(a([0.283, 1.0995, 0.2965])), i1 = yer(a([0.405, 1.094, 0.238])), dir = birim(fark(i1, i0));
      y.ayar('#151618', M.DOKULU); silindir(y, i0, ekle(i0, dir, 0.128), 0.0172, SEG + 2);
      if (L >= 2) for (let k = 0; k < 7; k++) silindir(y, ekle(i0, dir, 0.012 + k * 0.016), ekle(i0, dir, 0.018 + k * 0.016), 0.0181, SEG + 2);
      y.ayar(BRONZ, M.ALU); silindir(y, ekle(i0, dir, 0.13), ekle(i0, dir, 0.15), 0.0165, SEG + 2);
      elcikYerel.push(Object.assign(ekle(i0, dir, 0.063), { eksen: dir }));
      y.ayar('#131416', M.PLASTIK); kutuM(y, ekle(i0, dir, -0.024), [0.046, 0.046, 0.05], 0.012, [0, 0, 0]);
      const onY = yon([0, 0, 1]), ukY = yon([0, 1, 0]);
      y.ayar('#b9bdc2', M.ALU);
      supur(y, [ekle(i0, onY, 0.034), ekle(ekle(i0, onY, 0.054), dir, 0.06), ekle(ekle(i0, onY, 0.044), dir, 0.134)], () => [0.008, 0.004, 3], 4);
      y.ayar('#1a1b1e', M.ALU_MAT); silindir(y, ekle(ekle(i0, onY, 0.026), dir, -0.06), ekle(ekle(i0, onY, 0.026), dir, -0.014), 0.011, 6);
      if (s < 0) kutuM(y, ekle(ekle(ekle(i0, onY, 0.022), ukY, 0.034), dir, -0.045), [0.036, 0.034, 0.034], 0.01, [0, 0, 0]); // fren haznesi
      // kablo ve hortumlar: gidondan direksiyon kafasına
      if (L >= 1) { y.ayar('#0c0d0e', M.SIYAH); for (const d of [0, 1]) supur(y, yumusakYol([ekle(ekle(i0, dir, -0.05), onY, 0.02 + d * 0.012), yer(a([0.19 - d * 0.02, 1.075 - d * 0.03, 0.43 + d * 0.02])), yer(a([0.075, 0.99 - d * 0.03, 0.475])), yer(a([0.05, 0.88, 0.462]))], nB), () => [0.0048, 0.0048, 2], 5, { kapak: false }); }
      // gidon ucu aynası: kısa kol, yassı oval ayna
      const uc = ekle(i0, dir, 0.142), ay = yer(a([0.462, 1.165, 0.232]));
      y.ayar('#151618', M.SATEN); supur(y, [uc, yer(a([0.436, 1.115, 0.232])), ay], () => [0.0065, 0.0055, 2], 6);
      const e = new THREE.Euler().setFromQuaternion(dirQ.clone().multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(0.08, -s * 0.16, s * 0.12))));
      kutuM(y, ay, [0.125, 0.062, 0.02], 0.0098, [e.x, e.y, e.z], L >= 2 ? 4 : 2);
      y.ayar('#5a6672', M.KROM); kutuM(y, ekle(ay, yon([0, 0, -1]), 0.0088), [0.112, 0.05, 0.005], 0.002, [e.x, e.y, e.z], 1);
      // ön sinyal
      y.ayar('#141517', M.PLASTIK); silindir(y, yer(a([0.115, 0.845, 0.50])), yer(a([0.165, 0.85, 0.50])), 0.006, 6);
      y.ayar('#ff9a1e', M.LED, s > 0 ? K.SOL : K.SAG); kutuM(y, yer(a([0.187, 0.85, 0.50])), [0.048, 0.013, 0.014], 0.005, [0, 0, 0]);
      // maskeyi çatala bağlayan kulak
      y.ayar('#1c1d20', M.ALU_MAT); supur(y, [yer(a([0.105, 0.90, 0.445])), yer(a([0.112, 0.90, 0.50]))], () => [0.008, 0.022, 3], 4);
    }
    // --- far maskesi: fasetli küçük kalkan (gövde renginde), siyah yüz, iki LED modül ve ayraç biçimli gündüz ışığı ---
    const A = [[0, 0.972, 0.583], [0.06, 0.963, 0.579], [0.112, 0.918, 0.574], [0.103, 0.862, 0.60], [0.06, 0.794, 0.618], [0, 0.784, 0.622]];
    const Bk = [[0, 0.996, 0.55], [0.074, 0.984, 0.544], [0.134, 0.922, 0.54], [0.12, 0.848, 0.565], [0.07, 0.774, 0.592], [0, 0.762, 0.596]];
    const Ck = [[0, 0.994, 0.488], [0.084, 0.978, 0.482], [0.134, 0.922, 0.478], [0.114, 0.846, 0.505], [0.07, 0.79, 0.54], [0, 0.782, 0.545]];
    const Ic = A.map((p) => [p[0] * 0.92, 0.876 + (p[1] - 0.876) * 0.92, p[2] - 0.008]);
    halkaKabuk(ustBoya, [Ic, A, Bk, Ck], yer, (h, i) => (h > 0 && i >= 3 ? 1 : -1));
    const yuzN = yon(birim([0, 0.19, 0.98])), orta = [0, 0.876, 0.593];
    y.ayar('#050607', M.PARLAK_SIYAH);
    for (const s of [1, -1]) for (let i = 0; i < 5; i++) { const p = [orta, Ic[i], Ic[i + 1]].map((q) => yer([s * q[0], q[1], q[2]])); y.ucgen(...(s > 0 ? [p[0], p[2], p[1]] : p), yuzN); }
    const rx = -0.19 + S.tirnak, fz = (yy) => 0.593 - (yy - 0.876) * 0.19;
    const modul = (yy, g, h) => {
      y.ayar('#1a1c20', M.SATEN); kutuM(y, yer([0, yy, fz(yy) + 0.001]), [g + 0.014, h + 0.012, 0.012], 0.004, [rx, 0, 0], 2);
      y.ayar('#dfe8f2', M.LENS, K.FAR); kutuM(y, yer([0, yy, fz(yy) + 0.006]), [g, h, 0.01], 0.004, [rx, 0, 0], 2);
      if (L >= 1) { y.ayar('#ffffff', M.LED, K.FAR); const n = g > 0.09 ? 3 : 2; for (let i = 0; i < n; i++) kutuM(y, yer([(i - (n - 1) / 2) * g / n, yy, fz(yy) + 0.0108]), [g / n * 0.55, h * 0.5, 0.0026], 0.0011, [rx, 0, 0], 1); }
    };
    modul(0.908, 0.118, 0.026); modul(0.846, 0.082, 0.024);
    for (const s of [1, -1]) {
      y.ayar('#f4f8ff', M.LED, K.GUNDUZ);
      supur(y, [[0.066, 0.95], [0.094, 0.914], [0.086, 0.866], [0.056, 0.812]].map(([x, yy]) => yer([s * x, yy, fz(yy) + 0.003])), () => [0.0036, 0.0036, 3], L >= 1 ? 6 : 4);
      farNoktalari.push({ x: s * 0.035, y: 0.89, z: 0.62 });
    }
    // küçük füme rüzgârlık (maskenin üstünde) ve göstergenin yuvası
    y.ayar('#0a0b0d', M.PARLAK_SIYAH);
    {
      const kes = [[0, 0.99, 0.562, 0.07], [0, 1.045, 0.558, 0.08], [0, 1.10, 0.543, 0.072], [0, 1.138, 0.525, 0.05]], n = [4, 6, 10][L];
      const p = (k, x) => [k[3] * x, k[1] - 0.004 * x * x, k[2] - 0.022 * x * x];
      for (let i = 0; i < 3; i++) for (let j = 0; j < n; j++) { const a = -1 + 2 * j / n, b = -1 + 2 * (j + 1) / n, q = [p(kes[i], a), p(kes[i], b), p(kes[i + 1], b), p(kes[i + 1], a)];
        const nn = (x, d) => yon(birim([x * 0.6 * d, 0.45 * d, 0.85 * d]));
        dortlu(y, ...q.map(yer), nn(a, 1), nn(b, 1), nn(b, 1), nn(a, 1)); dortlu(y, ...q.map((o) => yer([o[0], o[1], o[2] - 0.003])), nn(a, -1), nn(b, -1), nn(b, -1), nn(a, -1)); }
    }
    y.ayar('#0c0d0f', M.PLASTIK);
    const ge = new THREE.Euler().setFromQuaternion(dirQ.clone().multiply(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), new THREE.Vector3(...GOST_N))));
    kutuM(y, yer(ekle(GOST_M, GOST_N, -0.0135)), [0.146, 0.09, 0.022], 0.008, [ge.x, ge.y, ge.z]);
    supur(y, [yer(ekle(GOST_M, GOST_N, -0.02)), yer([0, 1.0, 0.44])], () => [0.03, 0.008, 3], 6);
  }

  // ============================ 5) SALINCAK ============================
  const PV = S.pivot, pv = (p) => [p[0] - PV[0], p[1] - PV[1], p[2] - PV[2]];
  {
    const y = salY;
    for (const s of [1, -1]) {
      y.ayar(ALU, M.ALU_MAT);
      supur(y, yumusakYol([[s * 0.126, 0.43, -0.15], [s * 0.134, 0.415, -0.36], [s * 0.131, 0.33, -0.70]], nB).map(pv), (t) => [kar(0.026, 0.019, t), kar(0.05, 0.032, t), 4], SEG);
      // üstte köprü kolu (muz biçimi)
      supur(y, yumusakYol([[s * 0.13, 0.455, -0.24], [s * 0.132, 0.485, -0.38], [s * 0.131, 0.43, -0.55], [s * 0.131, 0.355, -0.67]], nB).map(pv), () => [0.013, 0.017, 4], SEG);
      y.ayar('#1c1d20', M.ALU_MAT); y.yKutu(...pv([s * 0.131, S.rArka, S.arkaAks + 0.012]), 0.03, 0.045, 0.07, 0.008, 2);
      y.ayar(CELIK, M.ALU); silindir(y, pv([s * 0.146, S.rArka, S.arkaAks]), pv([s * 0.156, S.rArka, S.arkaAks]), 0.016, 6);
    }
    y.ayar(ALU, M.ALU_MAT); silindir(y, pv([-0.14, 0.43, -0.15]), pv([0.14, 0.43, -0.15]), 0.036, SEG + 2);
    y.yKutu(...pv([0, 0.41, -0.32]), 0.24, 0.045, 0.05, 0.015, 2);
    if (L >= 1) { // zincir (sol)
      const xz = 0.092, onD = [0.40, -0.07], rOn = 0.042, arD = [S.rArka, S.arkaAks], rAr = 0.103;
      const dz = arD[1] - onD[1], dy = arD[0] - onD[0], Ld = Math.hypot(dz, dy), nrm = [-dz / Ld, dy / Ld];
      for (const s of [1, -1]) {
        const a = [onD[0] + nrm[0] * s * rOn, onD[1] + nrm[1] * s * rOn], b = [arD[0] + nrm[0] * s * rAr, arD[1] + nrm[1] * s * rAr], n = L >= 2 ? 40 : 16;
        for (let i = 0; i < n; i++) { y.ayar(i % 2 ? '#3c3e42' : '#222326', M.ALU_MAT); supur(y, [pv([xz, kar(a[0], b[0], i / n), kar(a[1], b[1], i / n)]), pv([xz, kar(a[0], b[0], (i + 1) / n), kar(a[1], b[1], (i + 1) / n)])], () => [0.008, 0.0065, 4], 4, { yukari: [0, nrm[0] * s, nrm[1] * s], kapak: false }); }
      }
      y.ayar('#101113', M.PLASTIK); supur(y, [pv([0.094, 0.468, -0.2]), pv([0.096, 0.452, -0.42]), pv([0.096, 0.437, -0.62])], () => [0.014, 0.006, 4], 4); // zincir muhafazası
    }
    y.ayar(BRONZ, M.KALIPER); y.yKutu(...pv([-0.082, S.rArka - 0.1, S.arkaAks + 0.035]), 0.04, 0.05, 0.075, 0.012, 2);
    y.ayar('#1c1d20', M.ALU_MAT); supur(y, [pv([-0.09, S.rArka - 0.08, S.arkaAks + 0.06]), pv([-0.12, 0.37, -0.44])], () => [0.006, 0.012, 3], 4);
    // siyah arka çamurluk (iki kolla salıncağa bağlı)
    y.ayar('#141517', M.PLASTIK);
    for (const s of [1, -1]) for (const [z0, y0, a] of [[-0.36, 0.44, 0.62], [-0.50, 0.42, 1.08]]) supur(y, [pv([s * 0.128, y0, z0]), pv([s * 0.104, S.rArka + (S.rArka + 0.026) * Math.sin(a), S.arkaAks + (S.rArka + 0.026) * Math.cos(a)])], () => [0.005, 0.014, 3], 4);
    const nA = [5, 8, 14][L], rr = S.rArka + 0.026, ww = 0.104, nW = 4;
    const p = (a, q, d) => pv([ww * q, S.rArka + (rr + 0.012 * (1 - q * q) + d) * Math.sin(a), S.arkaAks + (rr + 0.012 * (1 - q * q) + d) * Math.cos(a)]);
    for (let i = 0; i < nA; i++) for (let j = 0; j < nW; j++) {
      const a0 = kar(0.42, 1.5, i / nA), a1 = kar(0.42, 1.5, (i + 1) / nA), q0 = -1 + 2 * j / nW, q1 = -1 + 2 * (j + 1) / nW;
      for (const g of [1, -1]) { const n = (a, q) => birim([q * 0.25 * g, Math.sin(a) * g, Math.cos(a) * g]), d = g > 0 ? 0 : -0.003; dortlu(y, p(a0, q0, d), p(a1, q0, d), p(a1, q1, d), p(a0, q1, d), n(a0, q0), n(a1, q0), n(a1, q1), n(a0, q1)); }
    }
  }

  // ============================ 6) YAN SEHPA, TEKERLER, BİRLEŞTİRME ============================
  const sehpaPivot = [0.13, 0.285, -0.06];
  const sehpaY = new Yigin(); sehpaY.ince = L >= 2;
  sehpaY.ayar('#1a1b1e', M.ALU_MAT);
  supur(sehpaY, [[0, 0, 0], [0, -0.27, 0]], (t) => [kar(0.011, 0.008, t), kar(0.011, 0.008, t), 2], 6);
  sehpaY.yKutu(0, -0.275, 0.012, 0.03, 0.01, 0.05, 0.004, 1);
  const onTekerY = tekerYigini(L, { R: S.rOn, tac: S.tacOn, lastikEn: 0.122, jantEn: 0.089, on: true, dudak: BRONZ });
  const arkaTekerY = tekerYigini(L, { R: S.rArka, tac: S.tacArka, lastikEn: 0.182, jantEn: 0.146, on: false, dudak: BRONZ });

  return motorBirlestir({
    ad: 'naked', sec, bilgi, mobil, sade, L, plakaYazi, mal: { lamba, boyaM, ayrM, camM },
    yigin: { boya, govde, ustY, altY, salY, onTekerY, arkaTekerY, sehpaY, camKose: [], ustBoya },
    olc: {
      onAks: S.onAks, arkaAks: S.arkaAks, rOn: S.rOn, rArka: S.rArka, rOrt: S.rOrt, tirnak: S.tirnak, dirO: S.dirO, pivot: S.pivot, aksY, catalOfs: S.catalOfs,
      tac: (S.tacOn + S.tacArka) / 2, goz: GOZ, sehpaPivot, sehpaAcik: [0.17, -0.221, 0.03], sehpaBoy: 0.28,
      plakaMerkez, plakaEgim, plakaBoyut: [0.18, 0.13], gostM: GOST_M, gostN: GOST_N, gostEbeveyn: 'dir',
      catalSinir: [-0.05, 0.1], salSinir: [-0.12, 0.17],
    },
    farNoktalari, stopNoktalari, elcikYerel, surusVarsayilan: NAKED_SURUS, sesProfili: 'naked',
    surucuDuzen: {
      sele: [0, 0.935, -0.25], basamak: [0.216, 0.37, -0.18], ayakYer: [0.34, 0.11, -0.04],
      egim: { pelvis: 0.18, spine_01: 0.24, spine_02: 0.13, spine_03: 0.08, neck_01: -0.32, head: -0.28 }, tuck: 0.14,
    },
  });
}
