// Patnos'un batı giriş koridorundaki (Tutak yolu ilçe takı öncesi ve ışıklı kavşak – otogar arası) gerçek ticari ve ulaşım sahaları:
//   1) İlçe takı öncesi akaryakıt ve dinlenme istasyonu (OSM n6183394874: -3530, -1760)
//   2) Batı giriş toptancı hali, kantar ve tır garajı (ilce.js hal: -2485, -912)
//   3) Batı bulvar akaryakıt istasyonu (ilce.js akaryakit: -1998, -782)
// Marka, şirket ya da kişi adı kullanılmaz; yalnız genel iş kolu yazıları ("AKARYAKIT", "OTOGAZ · LPG", "TOPTANCI HALİ").
import { bolumKur, icinde, bir, SICAK, SOGUK } from './eleskirt-ortak.js';
import { cerceve, dunya, yuz } from './tutak-ortak.js';
import { istasyon, direkliLevha, bufe, telCit, paletli, varil, lastik } from './kavsak-yapi.js';
import { aracKoy, kalipBosalt } from './kavsak-arac.js';
import { levhaKur, yazi, dolgu } from './tutak-levha.js';

const TAK_BENZIN = [[-3546, -1750], [-3512, -1720], [-3495, -1738], [-3528, -1770]];
const HAL_SAHA = [[-2516, -928], [-2456, -904], [-2446, -874], [-2506, -898]];
const BATI_BENZIN = [[-2016, -781], [-1976, -766], [-1971, -782], [-2011, -796]];
// güney girişindeki iki istasyon: Temmuz 2024 sokak kayıtları (no 361, 376) ve uydu; pompa sayısı, levha direği ve kuzeydekinin saçak rengi TAHMİN
const D280_BENZIN = [[-614.1, 1094.4], [-594, 1110.7], [-608.9, 1129.1], [-629, 1112.8]];
const GUNEY_BENZIN = [[-1215, 1870.3], [-1185, 1881.2], [-1197.9, 1912], [-1230, 1900.3]];
const ALANLAR = [TAK_BENZIN, HAL_SAHA, BATI_BENZIN, D280_BENZIN, GUNEY_BENZIN];

export const CEVRE_YER = [
  { ad: 'tak öncesi istasyon', x: -3525, z: -1748, r: 65 },
  { ad: 'toptancı hali ve tır sahası', x: -2482, z: -902, r: 70 },
  { ad: 'batı bulvar istasyonu', x: -1995, z: -780, r: 55 },
  { ad: 'güney anayol istasyonu', x: -611, z: 1111, r: 40 },
  { ad: 'güney giriş istasyonu', x: -1206, z: 1891, r: 45 },
];

export const cevreBos = (x, z) => ALANLAR.some((P) => icinde(x, z, P)) || Math.hypot(x + 3550, z + 1742) < 2.2;

export function cevreVeri(sehir) {
  if (!Array.isArray(sehir?.yollar) || sehir.patnosCevre || !sehir.yollar.some((y) => y.ad === 'Patnos - Tutak Yolu')) return 0;
  const once = sehir.binalar?.length ?? 0;
  if (sehir.binalar) sehir.binalar = sehir.binalar.filter((b) => b.ozel || !b.p || !cevreBos(b.p[0], b.p[1]));
  const duz = (P) => P.flat().map(bir);
  (sehir.sehirZemin ??= []).push(...ALANLAR.map((P) => ({ p: duz(P), t: 'otopark' })));
  if (sehir.mahalleAgac) sehir.mahalleAgac = sehir.mahalleAgac.filter(([x, z]) => !cevreBos(x, z));
  // istasyonun önünü kapatan bahçe duvarı kalkar: ucu ya da ortası alana 3 m'den yakınsa
  const onde = (x, z) => [D280_BENZIN, GUNEY_BENZIN].some((P) => [[0, 0], [3, 0], [-3, 0], [0, 3], [0, -3]].some(([a, c]) => icinde(x + a, z + c, P)));
  if (Array.isArray(sehir.mahalleDuvar)) sehir.mahalleDuvar = sehir.mahalleDuvar.filter((D) => { if (!Array.isArray(D)) return true; for (let i = 0; i < D.length; i += 2) if (onde(D[i], D[i + 1]) || (i && onde((D[i] + D[i - 2]) / 2, (D[i + 1] + D[i - 1]) / 2))) return false; return true; });
  (sehir.otoparkArac ??= []).push(
    [-3518, -1742, 0.75], [-3514, -1738, 0.75],
    [-1986, -782, 0.36], [-1982, -780.5, 0.36],
  );
  sehir.patnosCevre = true;
  return ALANLAR.length + (once - (sehir.binalar?.length ?? 0));
}

function aydinlatma(B, x, z, d0) {
  const dl = Math.hypot(...d0) || 1, e = [d0[0] / dl, d0[1] / dl], y = B.Y(x, z), G = B.mobil ? B.A : B.M, u = [x + e[0] * 1.8, y + 9.2, z + e[1] * 1.8];
  B.boru([x, y - 0.4, z], [x, y + 8.3, z], 0.1, '#7f878a', { r2: 0.06, m: B.mobil ? 4 : 7, G });
  B.boru([x, y + 8.3, z], u, 0.05, '#7f878a', { m: 4, G });
  B.kutu(u[0], u[2], 0.38, 0.13, u[1] - 0.05, u[1] + 0.05, '#eff2ec', { U: e, alt: true, gece: [SOGUK, 0.95] });
  B.engel.push([x, z, x + 0.01, z, 0.2]); B.lamba.push([u[0], u[1] - 0.1, u[2]]);
}

function takBenzinCiz(B, L) {
  const M0 = B.M; if (B.mobil) B.M = B.A; B.levha = [];
  B.yama(TAK_BENZIN, 0.08, '#9d9a92', { adim: 10 });
  const W = cerceve([-3524, -1748], 43);
  istasyon(B, W, [-8, -5.2, 8, 5.2], {
    h: 5.1, alin: ['#1e7858', '#ecebe4'], yazi: 'akaryakit', yuz: [0, 2],
    direk: [[-5.8, -3.3], [5.8, -3.3], [-5.8, 3.3], [5.8, 3.3]],
    ada: [[-3, 0], [3, 0]],
  });
  bufe(B, [-3516, -1756], 43, { en: 3.6, boy: 2.3, renk: '#dcd8cf', h: 3.1 });
  direkliLevha(B, [-3550, -1742], 133, [[7.2, 9.8, 2.6, 'akaryakit'], [4.3, 6.9, 2.6, 'otogaz']], { ara: 0.65, h: 10.1, r: 0.12 });
  aracKoy(B, 'otobus', -3507, -1733, 43, { renk: '#e8e8e3', serit: '#27517a', serit2: '#c2572b' });
  aracKoy(B, 'tir', -3534, -1761, 43, { renk: '#dedcd5', kasa: 'sac', kasaRenk: '#9c9e9b' });
  aydinlatma(B, -3538, -1747, [0.68, -0.73]);
  for (const q of B.levha) L.push(q);
  B.M = M0;
}

function halCiz(B, L) {
  const M0 = B.M; if (B.mobil) B.M = B.A; B.levha = [];
  B.yama(HAL_SAHA, 0.08, '#a49f94', { adim: 10 });
  telCit(B, [[-2505, -898], [-2447, -875], [-2456, -903]], { h: 1.7 });
  { // açık raylı giriş kapısı ve dikmeleri
    for (const [px, pz] of [[-2496, -920], [-2486, -916]]) { const gy = B.Y(px, pz); B.kutu(px, pz, 0.2, 0.2, gy - 0.3, gy + 2.0, '#8d887e'); B.engel.push([px, pz, px + 0.01, pz, 0.25]); }
    const ky = B.Y(-2481, -914); B.kutu(-2481, -914, 4.6, 0.06, ky + 0.12, ky + 1.75, '#3b5d4f', { U: [0.93, 0.37] }); B.engel.push([-2485.5, -915.8, -2476.5, -912.2, 0.15]);
  }
  // Kantar ve toptancı hali binası
  const W = cerceve([-2478, -892], 21), P = dunya(W, [-8.5, -4.2, 8.5, 4.2]), y = B.Y(-2478, -892);
  B.kutu(-2478, -892, 8.4, 4.1, y - 0.4, y + 4.1, '#e1dbcd', { U: W.U, ustRenk: '#99322f' });
  B.kutu(...W(0, 5.1), 8.6, 1.4, y + 3.3, y + 3.55, '#60686c', { U: W.U, alt: true });
  const F = yuz(P[0], P[1]);
  B.levha.push({ F, s: [3.5, 13.5], y: [y + 3.05, y + 3.95], o: 0.06, no: 'hal' });
  B.engel.push([...W(-8, 0), ...W(8, 0), 4.2]);
  // İstifli kasalar ve iş araçları
  paletli(B, [-2464, -891], 21, 'kutu'); paletli(B, [-2461.8, -890.2], 21, 'kutu'); paletli(B, [-2466.2, -891.8], 21, 'briket');
  varil(B, [-2491, -897], 4);
  aracKoy(B, 'tir', -2501, -913, 21, { renk: '#2f567d', kasa: 'branda', kasaRenk: '#d8d6ce' });
  aracKoy(B, 'kamyon', -2468, -903, -159, { renk: '#e4e2da', kasa: 'acik', kasaRenk: '#3d694b', yuk: 1 });
  aracKoy(B, 'dorse', -2495, -903, 21, { kasa: 'acik', renk: '#8c3730', yuk: 1 });
  aracKoy(B, 'kepce', -2456, -887, -65, { renk: '#d99e1e' });
  aydinlatma(B, -2511, -916, [0.36, -0.93]); aydinlatma(B, -2458, -901, [-0.36, 0.93]);
  for (const q of B.levha) L.push(q);
  B.M = M0;
}

function batiBenzinCiz(B, L) {
  const M0 = B.M; if (B.mobil) B.M = B.A; B.levha = [];
  B.yama(BATI_BENZIN, 0.08, '#9f9c94', { adim: 8 });
  const W = cerceve([-1996, -779], 21);
  istasyon(B, W, [-7.8, -5, 7.8, 5], {
    h: 5.0, alin: ['#1a5d96', '#ecebe5'], yazi: 'akaryakit', yuz: [2, 0],
    direk: [[-5.6, -3.2], [5.6, -3.2], [-5.6, 3.2], [5.6, 3.2]],
    ada: [[-2.8, 0], [2.8, 0]],
  });
  bufe(B, [-1994, -788.5], 21, { en: 3.2, boy: 1.9, renk: '#dad6cd', h: 3.0 });
  direkliLevha(B, [-2012, -773], 111, [[6.8, 9.3, 2.4, 'akaryakit'], [4.1, 6.6, 2.4, 'otogaz']], { ara: 0.6, h: 9.5, r: 0.11 });
  aracKoy(B, 'kamyon', -1980, -775, 21, { renk: '#e2e1dc', kasa: 'tank', kasaRenk: '#c8cdd0' });
  lastik(B, [-2004, -789], 4);
  aydinlatma(B, -1976, -770, [-0.35, -0.94]);
  for (const q of B.levha) L.push(q);
  B.M = M0;
}

// güney girişindeki istasyonlar: iki sıra pompalı geniş sundurma, yol kenarında yüksek levha
function yolBenzinCiz(B, L, { alan, o, aci, r, h, alin, dam, levha: [lx, lz, la], arac }) {
  const M0 = B.M; if (B.mobil) B.M = B.A; B.levha = [];
  B.yama(alan, 0.08, '#a39f95', { adim: 8 });
  const W = cerceve(o, aci), [u, v] = [r[2] - 2.2, r[3] - 1.8];
  istasyon(B, W, r, { h, alin, dam, yazi: 'akaryakit', yuz: [0, 2], direk: [[-u, -v], [u, -v], [-u, v], [u, v]], ada: [[-u * 0.5, 0], [u * 0.5, 0]] });
  direkliLevha(B, [lx, lz], la, [[7, 9.6, 2.5, 'akaryakit'], [4.2, 6.7, 2.5, 'otogaz']], { ara: 0.62, h: 9.9, r: 0.12 });
  for (const [ad, x, z, a, ek] of arac) aracKoy(B, ad, x, z, a, ek);
  for (const q of B.levha) L.push(q);
  B.M = M0;
}

function levhaDonustur(L) {
  return L.map((q) => ({
    F: q.F, s: q.s, y: q.y, o: q.o ?? 0.03,
    px: [384, 128],
    ciz: (g, w, h) => {
      if (q.no === 'otogaz') {
        dolgu(g, '#206845', 0, 0, w, h); g.strokeStyle = '#edf1ee'; g.lineWidth = 6; g.strokeRect(8, 8, w - 16, h - 16);
        yazi(g, 'OTOGAZ · LPG', w / 2, h * 0.53, 56, '#f4f7f5', { en: w - 36 });
      } else if (q.no === 'hal') {
        dolgu(g, '#283f34', 0, 0, w, h); g.strokeStyle = '#e5dfcc'; g.lineWidth = 6; g.strokeRect(8, 8, w - 16, h - 16);
        yazi(g, 'TOPTANCI HALİ', w / 2, h * 0.53, 54, '#f4f0e4', { en: w - 32 });
      } else {
        dolgu(g, '#16568a', 0, 0, w, h); g.strokeStyle = '#eff2f4'; g.lineWidth = 6; g.strokeRect(8, 8, w - 16, h - 16);
        yazi(g, 'AKARYAKIT', w / 2, h * 0.53, 62, '#f5f7f8', { en: w - 36 });
      }
    },
  }));
}

export function cevreKur(zemin, { mobil = false } = {}) {
  const hamLevha = [];
  const R = bolumKur('patnos_cevre', [
    ['tak', [-3525, -1748], (B) => takBenzinCiz(B, hamLevha)],
    ['hal', [-2240, -840], (B) => { halCiz(B, hamLevha); batiBenzinCiz(B, hamLevha); }],
    ['guney', [-908, 1500], (B) => { // iki istasyon tek parçada: çizim bütçesi
      yolBenzinCiz(B, hamLevha, { alan: D280_BENZIN, o: [-607.4, 1106.3], aci: 39, r: [-11, -5.9, 11, 5.9], h: 5.2, alin: ['#1a5d96', '#ecebe5'], dam: '#c9cac4', levha: [-630.4, 1110.8, 44], arac: [] });
      yolBenzinCiz(B, hamLevha, { alan: GUNEY_BENZIN, o: [-1205, 1889.2], aci: 23, r: [-12.2, -8, 12.2, 8], h: 5.6, alin: ['#b5303a', '#ecebe4'], dam: '#a98f7f', levha: [-1186.7, 1896, 26], arac: [['tir', -1222, 1893, -67, { renk: '#e2e1dc', kasa: 'branda', kasaRenk: '#c9c6bd' }]] });
    }],
  ], zemin, mobil);
  kalipBosalt();
  const f = (x, z) => (ALANLAR.some((P) => icinde(x, z, P)) ? zemin.y(x, z) + 0.08 : null);
  f.yer = [[-3524, -1748], [-2482, -902], [-1996, -779], [-611, 1111], [-1206, 1891]]; R.yuruY = f;
  const L = levhaDonustur(hamLevha);
  return L.length ? levhaKur(R, 'patnos_cevre', [-2650, -1150], zemin, L, { mobil, en: 1152, boy: 1152 }) : R;
}
export const CEVRE_OLCU = { YURU: [[[-2502, -920], [-2486, -906]], [[-3538, -1750], [-3520, -1735]]] };
