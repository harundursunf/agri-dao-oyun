// Taşlıçay'ın doğu girişi ve çarşı istasyonu (kodla çizim). İki ayrı yapı grubu:
//   'taslicay_dogu'     : iki U gövdeli okul, güneş paneli tarlası, dört lojman ile kuzeyindeki dört küçük bina, dört katlı resmî görünümlü bina.
//   'taslicay_istasyon' : çarşıdaki akaryakıt istasyonu (sarı alınlı açık sundurma, arkasında koyu yeşil-mavi L yapı).
// Tabanlar, çatı biçimleri, duvar ve panel sıraları uydudan (14–20 piksel/m; dam kayması düşülmüş: kat başına 0,6 m batı, 0,55 m kuzey).
// Renkler uydudan ve ilçenin hava videosundan (yapılar orada uzakta, birkaç piksel): krem ve pembemsi duvar, kırmızı çatı, mavi panel, sarı alın ve sarı pano.
// Tahmin: bütün cepheler (pencere düzeni, kapılar, söveler), kat yükseklikleri, çatı eğimi, okul merdiveni ve rampalarının ayrıntısı, okul direğindeki bayrak,
// panel ayakları, çit ve duvar yükseklikleri; istasyonda pompaların yeri ve sayısı, doğu sırasındaki direkler, L yapının camlı yüzleri, panonun yeri (±3 m).
// Uyduda beton sahalarda pota görünmedi, çizilmedi. Resmî görünümlü binanın ne olduğu bilinmiyor: yazısız. İstasyonda marka, ad, logo yok.
// Duvarlı yerleşkeye (1460…1516, −97…−16) dokunulmaz.
//   DOGU | ISTASYON: { yer, veri(sehir), bos(x, z), kur(zemin, { mobil }) } — ilce.js'teki YAPILAR kaydının biçimi.
//   DOGU_DUZ: yükselti verisinin (30 m) yamaç sandığı okul ve istasyon düzlükleri; araclar/ilce/taslicay/duz.mjs'e eklenmek için (KIYI_DUZ gibi).
import * as THREE from './lib/three.module.js';
import { AYAR } from './sahne.js';
import { tuval, dokuYap, puruzDoku, bayrakCiz } from './stadyum.js';
import { cizilendeYuru } from './taslicay-yuru.js';

const AD = 'taslicay_dogu', AD_IST = 'taslicay_istasyon', SAC = 0.55, UST = [0, 1, 0], ALT = [0, -1, 0];
const icinde = (x, z, p) => { let c = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) if ((p[i][1] > z) !== (p[j][1] > z) && x < ((p[j][0] - p[i][0]) * (z - p[i][1])) / (p[j][1] - p[i][1]) + p[i][0]) c = !c; return c; };
const bir = (v) => Math.round(v * 10) / 10, kis = (t, a = 0, b = 1) => Math.min(b, Math.max(a, t)), yum = (a, b, v) => { const t = kis((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const kutusu = (p) => [Math.min(...p.map((q) => q[0])), Math.min(...p.map((q) => q[1])), Math.max(...p.map((q) => q[0])), Math.max(...p.map((q) => q[1]))];
const uzak = (x, z, P) => { let e = 1e9; for (let i = 1; i < P.length; i++) { const [a, b] = P[i - 1], dx = P[i][0] - a, dz = P[i][1] - b, t = kis(((x - a) * dx + (z - b) * dz) / (dx * dx + dz * dz || 1)); e = Math.min(e, Math.hypot(x - a - dx * t, z - b - dz * t)); } return e; };
// yerel çerçeve: başlangıç (dünya) ve u ekseninin açısı (derece); v ona dik (güneye)
const cerceve = (ox, oz, derece = 0) => { const c = Math.cos((derece * Math.PI) / 180), s = Math.sin((derece * Math.PI) / 180), D = (u, v) => [ox + c * u - s * v, oz + s * u + c * v]; D.ters = (x, z) => [(x - ox) * c + (z - oz) * s, (z - oz) * c - (x - ox) * s]; return D; };
const dik = (D, u0, u1, v0, v1) => [D(u0, v0), D(u1, v0), D(u1, v1), D(u0, v1)];

// ================= binalar =================
// blok: k dam saçağı [u0, u1, v0, v1], sirt mahyanın iki ucu [ua, va, ub, vb], h mahya yüksekliği; duvar saçaktan SAC kadar içeride.
// Mahyanın ucu saçağın üstündeyse o uç kalkan duvardır. kule: gövdenin üstüne çıkan parça [alt, üst] (saçağa göre).
const OKUL1 = { ad: 'okul1', D: cerceve(803.5, 58.85, -25.3), kat: 3, ky: 3.5, satir: 'okul', renk: '#efe8d9', cati: '#a02830', kapiYeri: [5, 0.5], blok: [
  { k: [0, 8.6, -25.6, 0], sirt: [4.3, -21.3, 4.3, -4.3], h: 2.7 }, { k: [29.2, 38, -25.6, 0], sirt: [33.6, -21.3, 33.6, -4.3], h: 2.7 },
  { k: [4.5, 33.5, -18.3, -0.7], sirt: [4.3, -9.5, 33.6, -9.5], h: 2.7 }, { k: [10, 29, -9.5, 4.4], sirt: [4.3, -9.5, 33.6, -9.5], h: 2.7 }] };
const OKUL2 = { ad: 'okul2', D: cerceve(850.3, 34.15, -23.5), kat: 3, ky: 3.5, satir: 'okul', renk: '#f0eadc', cati: '#a02830', kapiYeri: [34.5, 0], blok: [
  { k: [-1, 11.5, -23, 0], sirt: [5.25, -16.8, 5.25, -6.2], h: 3 }, { k: [8, 45, -21, -0.5], sirt: [5.25, -10.8, 47, -10.8], h: 3 }, { k: [42, 52, -17.5, -3.3], sirt: [47, -12.5, 47, -8.3], h: 3 },
  { k: [50, 61.5, -24.5, 6], sirt: [55.75, -18.7, 55.75, 0.2], h: 3 }, { k: [5.5, 14, -26, -14], sirt: [9.75, -21.8, 9.75, -11], h: 2.4 }, { k: [45, 56, -27, -20.5], sirt: [48.3, -23.75, 55.75, -23.75], h: 2.2 },
  { k: [49, 54.8, -2, 7], sirt: [51.9, 4, 51.9, -4], h: 1.6 }, { k: [7, 12, -4, 1.7], sirt: [9.5, -0.8, 9.5, -6], h: 1.3 }] };
const RESMI = { ad: 'resmi', D: cerceve(1641.3, -138.6, 1.9), kat: 4, ky: 3.4, satir: 'resmi', renk: '#ecdacb', cati: '#a92c33', kapiYeri: [10, 29], blok: [
  { k: [0, 27.5, 0, 19.5], sirt: [0, 9.75, 17.75, 9.75], h: 3.3 }, { k: [0, 27.5, 40, 59.5], sirt: [0, 49.75, 17.75, 49.75], h: 3.3 }, { k: [10, 28, 12, 47], sirt: [19, 9.75, 19, 49.75], h: 3.3 },
  { k: [15, 25.5, 10, 21], sirt: [20.2, 15.5, 20.3, 15.5], h: 2.2, kule: [-0.4, 2] }, { k: [15, 25.5, 37.7, 48.7], sirt: [20.2, 43.2, 20.3, 43.2], h: 2.2, kule: [-0.4, 2] }] };
const LOJ_BLOK = [{ k: [2.2, 27.5, 6, 22], sirt: [10.2, 14, 19.5, 14], h: 3 }, { k: [3.7, 26.3, 3.5, 23.5], sirt: [11.7, 13.5, 18.3, 13.5], h: 3 }];
const LOJ_BACA = [[7.5, 9.5], [22, 9.5], [7.5, 17], [22, 17], [11, 12.4], [18.6, 12.4]];
const LOJMAN = [[0, '#ebe8e0'], [40.3, '#e6d3c8'], [81.8, '#e8d6ca'], [122.2, '#e6d3c8']].map(([dx, renk], i) => ({ ad: 'lojman' + i, D: cerceve(1537.4 + dx, -31.8), kat: 4, ky: 2.95, satir: 'konut', renk, cati: '#8f3338', kapiYeri: [18, 26.5], blok: LOJ_BLOK, baca: LOJ_BACA }));
const KUCUK = [[1.5, 2.8, '#b5655e'], [28.2, 3, '#b5655e'], [1, 23.5, '#b1453c'], [27.9, 24, '#ac433c']].map(([u, v, cati], i) => ({ ad: 'kucuk' + i, D: cerceve(1536.2 + u, -98.9 + v), kat: 2, ky: 2.9, satir: 'konut', renk: '#e4dac8', cati, kapiYeri: [10, 11.5], blok: [{ k: [0, 20, 0, 11.2], sirt: [5.6, 5.4, 14.4, 5.4], h: 2.2 }], baca: [[4.6, 3.4], [15, 3.2]] }));
const BINALAR = [OKUL1, OKUL2, RESMI, ...LOJMAN, ...KUCUK];
const duvarK = (b) => [b.k[0] + SAC, b.k[1] - SAC, b.k[2] + SAC, b.k[3] - SAC];

// ================= yerleşkeler =================
// okulların ortak bahçesi: güneyde yola bakan duvar (kapı açıklığı var), kuzeyde istinat, batıda ince çit
const OKUL_GUNEY = [[[807.8, 91.4], [880, 58.3]], [[885.6, 55.9], [935.3, 32.6]]], OKUL_DOGU = [[935.3, 32.6], [927.5, 10], [917.5, -6.3], [906, -15], [894.4, -18.3]];
const OKUL_KUZEY = [[894.4, -18.3], [877.8, -18.9], [851.7, -2.2], [838, 6.7], [825.6, 13.9], [815.6, 20.6], [800, 25.5], [783.3, 31.1]], OKUL_BATI = [[783.3, 31.1], [795.6, 62], [807.8, 91.4]];
const OKUL_PARSEL = [...OKUL_GUNEY.flat(), ...OKUL_DOGU.slice(1), ...OKUL_KUZEY.slice(1), OKUL_BATI[1]];
const OKUL_AVLU = [[802, 67.8], [803, 60], [811, 55], [834, 43], [842, 41], [846, 34], [858, 27], [870, 24], [905, 7], [908.5, 18.5], [912, 25.6], [902, 39], [891, 46.7], [885.6, 55.2], [883, 57], [879.5, 58], [868, 52.2], [862, 59], [851, 62], [844.4, 55.6], [824.4, 65], [816.7, 66.7]];
const KAPI_YOL = [[880.2, 58.3], [885.4, 55.9], [887.8, 61], [882.4, 63.4]]; // bahçe kapısından yola
const OKUL_SAHA = dik(cerceve(823, 67.2, -25), 0, 22.8, 0, 13.2), KULUBE = dik(cerceve(886.3, 51.6, -25), 0, 4.4, 0, 3.6), DIREK = [868.3, 59.4];
// resmî görünümlü bina: beton avlu, kuzeyde beton saha, çevre duvarı (batı kapısı z −97…−91, yanında kulübe)
const RESMI_DUVAR = [[1594.6, -97], [1593.2, -165], [1596, -169], [1669, -169], [1672.5, -158.3], [1679.2, -123.3], [1684.6, -73.3], [1687, -49.6], [1597.4, -49.6], [1595, -91]];
const RESMI_PARSEL = RESMI_DUVAR, RESMI_AVLU = [[1595.4, -97], [1597, -141.2], [1637, -141.2], [1637.6, -72.6], [1597, -72.6], [1595.4, -91]], RESMI_SAHA = [[1603.1, -161.8], [1626.6, -161.8], [1626.6, -148], [1603.1, -148]], RESMI_YOL = [[1623.2, -148], [1626.4, -148], [1626.4, -141.2], [1623.2, -141.2]], RESMI_KULUBE = [[1597.6, -90.4], [1601.6, -90.4], [1601.6, -86], [1597.6, -86]];
const LOJ_ALAN = [[1536, -33], [1692, -33], [1692, -2.2], [1536, -2.2]], KUCUK_ALAN = [[1535, -99], [1587, -99], [1587, -62], [1535, -62]];
// ---- güneş paneli tarlası: sıra [batı ucu, doğu ucu, güney kenarı z] ----
const SIRA = [[1024.7, 1084.6, 28.9], [1004.1, 1088.6, 35], [987.9, 1072.1, 41.3], [970, 1054.1, 47.4], [957.9, 1042.1, 53.9], [935.9, 1032.3, 60], [924.9, 1021.3, 66.1], [914.1, 1010.3, 72.4], [914.1, 998.3, 78.7], [915.1, 986.6, 85], [915.9, 975.3, 91.1], [922.1, 957.4, 97.4], [922.1, 933.9, 103.6]];
const PANEL = { boy: 12, derin: 4.1, alt: 0.75, yuk: 2, modul: 12 };
const PANEL_CIT = [[904.8, 66], [925.7, 56.4], [957.9, 44.3], [970.7, 39.3], [1032, 19.7], [1075, 17.6], [1097.6, 18.4], [1098.4, 27.6], [1094.3, 34.6], [1087.9, 39.3], [1079, 43.6], [1046.4, 59.9], [1017.9, 77.1], [986.4, 91.4], [955, 101.8], [921.3, 108.6], [914, 90], [909, 78], [904.8, 66]]; // kuzeybatı köşesi 3,5 m güneyde: haritadaki yol burada uydudakinden 3–4 m güneyden geçiyor
const KONTEYNER = [[912, 74.8], [909.9, 67.9], [906.7, 68.8], [908.8, 75.8]], TRAFO = [[1088.4, 25.9], [1088.6, 22.7], [1097, 23], [1096.9, 26.2]];

// ================= istasyon =================
const SUN = { D: cerceve(271.1, 52, 2.3), en: 8.8, boy: 24.2, alt: 4.7, ust: 5.75 }; // sundurma: yerel u doğuya, v güneye
const L_YAPI = [[272.3, 46.4], [292.3, 46.4], [292.3, 61.2], [284.2, 61.2], [284.2, 52], [272.3, 52]], BARAKA = [[288.4, 61.9], [292.2, 61.9], [292.2, 65.2], [288.4, 65.2]];
const IST_AVLU = [[247.6, 46.6], [293.4, 46.2], [293.6, 78], [287, 78], [276.8, 78], [264, 75.4], [252, 73], [246, 71.8]], IST_ASFALT = [[280.4, 52.6], [284, 52.6], [284, 61.4], [288, 65.6], [292.6, 65.6], [291.5, 77.6], [280, 77.8]];
const ISTINAT = [[247.4, 45.3], [293.8, 44.7], [294, 61.5]], PANO = [290.6, 75.2];

// ================= düzlükler (duz.mjs) =================
const OF = cerceve(801.7, 57.2, -25.6), OKUL_TABAN = (u) => 1768 + 1.8 * kis(u / 110), OKUL_YOL = (u) => (u < 70 ? 1764 + (2.6 * (u + 8)) / 78 : 1766.6 + (1.7 * (u - 70)) / 61);
export const DOGU_DUZ = [
  { p: OKUL_PARSEL, kot: (x, z) => { const [u0, v] = OF.ters(x, z), u = kis(u0, -8, 131), a = OKUL_TABAN(u); return a + (OKUL_YOL(u) - a) * kis((v - 6) / 29); }, omuz: 1.5, solma: 17 },
  { p: [[247.4, 45.3], [293.8, 44.7], [294, 78.4], [264, 76.4], [246, 72.4]], kot: (x, z) => 1761.6 + (78 - z) * 0.02, omuz: 1, solma: 15 },
];

// ================= veri (dunyaKur'dan önce) =================
export const DOGU_YER = [{ x: 860, z: 30, r: 110 }, { x: 995, z: 62, r: 110 }, { x: 1612, z: -75, r: 130 }], ISTASYON_YER = [{ x: 275, z: 62, r: 35 }];
const alan = (p) => ({ p, k: kutusu(p) }), ALANLAR = { [AD]: [OKUL_PARSEL, PANEL_CIT, RESMI_PARSEL, LOJ_ALAN, KUCUK_ALAN].map(alan), [AD_IST]: [[...IST_AVLU.slice(0, 1), ...ISTINAT, ...IST_AVLU.slice(2)]].map(alan) };
const alanda = (ad, x, z) => ALANLAR[ad].some(({ p, k }) => x > k[0] && x < k[2] && z > k[1] && z < k[3] && icinde(x, z, p));
export const doguBos = (x, z) => x > 780 && x < 1695 && z > -172 && z < 112 && alanda(AD, x, z);
export const istasyonBos = (x, z) => x > 244 && x < 296 && z > 43 && z < 80 && alanda(AD_IST, x, z);
const TABAN = {
  [AD]: [...BINALAR.flatMap((b) => b.blok.filter((q) => !q.kule).map((q, i) => [`${b.ad}-${i}`, dik(b.D, ...duvarK(q))])), ...LOJMAN.map((b) => [b.ad + '-giris', dik(b.D, 13.4, 23.2, 22.5, 26.3)]), ['okul-kulube', KULUBE], ['resmi-kulube', RESMI_KULUBE], ['konteyner', KONTEYNER], ['trafo', TRAFO]],
  [AD_IST]: [['market', L_YAPI], ['baraka', BARAKA]],
};
const orta = (p) => { let x = 0, z = 0; for (let i = 0; i < p.length; i += 2) { x += p[i]; z += p[i + 1]; } return [(x * 2) / p.length, (z * 2) / p.length]; }, duz = (p) => p.flat().map(bir);
// yerine yenisi çizilen otomatik binalar yeriyle bulunur: ortası yeni tabanlardan birinin (2 m payla) içinde kalan
function devral(sehir, ad, sahte = []) {
  if (!Array.isArray(sehir?.binalar) || sehir.binalar.some((b) => b.ozel === ad)) return 0;
  const T = TABAN[ad].map(([, p]) => { const c = p.reduce((t, q) => [t[0] + q[0] / p.length, t[1] + q[1] / p.length], [0, 0]); return p.map(([x, z]) => { const l = Math.hypot(x - c[0], z - c[1]) || 1; return [x + ((x - c[0]) / l) * 2, z + ((z - c[1]) / l) * 2]; }); }), once = sehir.binalar.length;
  sehir.binalar = sehir.binalar.filter((b) => { if (b.ozel || !(b.p?.length >= 6)) return true; const [x, z] = orta(b.p); return !(T.some((p) => icinde(x, z, p)) || sahte.some((q) => Math.hypot(x - q[0], z - q[1]) < q[2])); });
  const n = once - sehir.binalar.length; if (!n) return 0; // başka ilçenin verisi: dokunma
  for (const [k, p] of TABAN[ad]) sehir.binalar.push({ id: `ozel-${ad}-${k}`, p: duz(p), kat: 0, tarihi: 0, osm: 0, ozel: ad });
  if (sehir.mahalleAgac) sehir.mahalleAgac = sehir.mahalleAgac.filter(([x, z]) => !alanda(ad, x, z)); return n;
}
const KAVAK = [[781.4, 20.6], [785.8, 20.4], [806.7, 13.9], [809.5, 13.8], [814.4, 11.4], [821, 8.6], [825, 6.8], [829, 5], [831.4, 3.2], [834.2, 2.6], [837.2, -2.4], [839.4, -3.2], [845.4, -11.6], [848, -12.2], [850.4, -12.8], [853, -13.2], [855.6, -13.6]]; // okulun kuzeyindeki hendek boyu (gölgelerinin dibi)
export function doguVeri(sehir) {
  const n = devral(sehir, AD, [[989.3, 83.4, 4]]); if (!n) return 0; // (989, 83): panellerin arasındaki sahte bina
  // okulun servis yolu bahçe kapısından geçsin; yolun ucundaki kavşak yerinde kalır
  const y = (sehir.yollar ?? []).find((q) => q.p?.length === 6 && Math.hypot(q.p[0] - 888.5, q.p[1] - 66.1) < 1 && Math.hypot(q.p[4] - 879, q.p[5] - 42) < 1); if (y) y.p = [y.p[0], y.p[1], 882.8, 57.1, 876.5, 45.5];
  // çizilen çevre duvarının ve lojman girişlerinin üstüne düşen otomatik duvarlar
  const ustte = (x, z) => (x > 1534 && x < 1692 && z > -4 && z < -0.4) || (z < -49 && z > -172 && uzak(x, z, RESMI_DUVAR) < 3); if (sehir.mahalleDuvar) sehir.mahalleDuvar = sehir.mahalleDuvar.flatMap((d) => { const p = d.p ?? d, L = []; let s = [], var_ = false; for (let i = 0; i < p.length; i += 2) if (ustte(p[i], p[i + 1])) { var_ = true; if (s.length > 2) L.push(s); s = []; } else s.push(p[i], p[i + 1]); if (!var_) return [d]; if (s.length > 2) L.push(s); return d.p ? L.map((q) => ({ ...d, p: q })) : L; });
  (sehir.mahalleAgac ??= []).push(...KAVAK.map(([x, z], i) => [x, z, 0, bir(7 + ((i * 7) % 5) * 0.6)]), ...[[803.4, 84], [805.2, 87.4], [807.2, 85]].map(([x, z], i) => [x, z, 0, 8 + i * 0.6]), ...[[829.4, 62.2, 2.6], [838.8, 74.4, 2.8], [899.8, 46.4, 3], [906.6, 43, 2.6], [913.4, 39.8, 3.2], [920.4, 36.6, 2.8]].map(([x, z, b]) => [x, z, 1, b]));
  const Z = (sehir.sehirZemin ??= []), ek = (p, t) => Z.push({ p: duz(p), t }); (sehir.agacOlculu ??= []).push(...ALANLAR[AD].map(({ p }) => duz(p)));
  ek(OKUL_PARSEL, 'toprak'); ek([[894, -17], [906, -14], [917, -6], [927, 10], [932, 26], [914, 24], [908, 6]], 'bahce'); ek([[838, 9], [851, 0], [857, 1], [850, 30], [843, 36]], 'bahce'); ek(OKUL_AVLU, 'otopark'); ek(PANEL_CIT, 'toprak'); ek(RESMI_PARSEL, 'toprak'); ek(RESMI_AVLU, 'otopark'); ek(LOJ_ALAN, 'toprak'); ek([[1536, -7], [1690, -7], [1690, 0], [1536, 0]], 'otopark'); ek(KUCUK_ALAN, 'toprak');
  (sehir.otoparkArac ??= []).push([842, 40.6, -0.3], [1639.6, -112.6, 1.6], ...[1549.6, 1552.6, 1558.8, 1589.6, 1593, 1600.2, 1637, 1667.6, 1670.4, 1673.4].map((x) => [x, -4, 0])); return n; // uyduda duran arabalar
}
export function istasyonVeri(sehir) {
  const n = devral(sehir, AD_IST, [[274.2, 63.7, 3], [285, 53.5, 5]]); if (!n) return 0; // sundurmanın kapalı kutusu ve arkasındaki L yapı
  const Z = (sehir.sehirZemin ??= []); Z.push({ p: duz(ALANLAR[AD_IST][0].p), t: 'otopark' }); (sehir.agacOlculu ??= []).push(duz(ALANLAR[AD_IST][0].p)); (sehir.otoparkArac ??= []).push([250.4, 66.4, 1.6], [261.4, 71, 0.3]); return n;
}

// ================= atlas =================
// Yatayda yinelenen şeritler: [üst piksel, boy]; okul, konut, resmî: 8 pencere gözü yan yana, bir kat yüksekliğinde. Duvar beyazdır, rengi köşe renginden gelir.
const AW = 2048, AH = 1536, SERIT = { okul: [0, 256], konut: [256, 256], resmi: [512, 256], panel: [768, 256], kenet: [1024, 64] };
const GOZ = { okul: { en: 3.3, kay: 3, p: () => [2.2, 0.95, 1.75] }, konut: { en: 3.2, kay: 4, p: (i) => [[1.7, 0.9, 1.4], [1.5, 0.9, 1.4], [0.7, 1.3, 0.95], [1.7, 0.9, 1.4]][i % 4] }, resmi: { en: 3.5, kay: 3, p: () => [1.7, 0.85, 1.9] } }; // göz eni; kay: katlar arası doku kayması (konutta 4: banyo pencereleri üst üste gelir); pencere [en, alt, boy] (m)
const HUCRE = { kapi: [0, 1168, 256, 256], pencere: [1078, 306, 148, 138], cam: [272, 1168, 512, 192], pompa: [800, 1168, 112, 192], pano: [928, 1168, 160, 352], okulYazi: [1104, 1168, 384, 112], bayrak: [1104, 1296, 192, 128], izgara: [1312, 1296, 128, 128], duz: [1520, 1168, 32, 32], lamba: [1568, 1168, 32, 32] };
const hu = (ad, s, t) => { const [x, y, w, h] = HUCRE[ad]; return [(x + 1.5 + (w - 3) * s) / AW, 1 - (y + 1.5 + (h - 3) * (1 - t)) / AH]; }, sv = (ad, t) => { const [y, h] = SERIT[ad]; return 1 - (y + 2 + (h - 4) * (1 - t)) / AH; };
const DUZ_UV = hu('duz', 0.5, 0.5), LAMBA_UV = hu('lamba', 0.5, 0.5);
const rast = (t) => () => { t = (Math.imul(t, 1664525) + 1013904223) >>> 0; return t / 4294967296; };
function atlasYap(mobil) {
  const k = mobil ? 0.5 : 1, [c, g] = tuval(AW * k, AH * k), [ci, e] = tuval((AW * k) / 2, (AH * k) / 2), r = rast(41); g.scale(k, k); e.scale(k / 2, k / 2); g.fillStyle = '#ffffff'; g.fillRect(0, 0, AW, AH); e.fillStyle = '#000'; e.fillRect(0, 0, AW, AH);
  const dol = (q, renk, x, y, w, h) => { q.fillStyle = renk; q.fillRect(x, y, w, h); };
  // pencere: ak doğrama, koyu cam, gök yansıması, perde; yanan pencere ikinci tuvale
  const pencere = (x, y, w, h, kanat, isik, perde) => {
    dol(g, 'rgba(70,60,50,0.35)', x - 3, y - 3, w + 6, h + 9); dol(g, '#f7f6f2', x, y, w, h); const u = 6, kw = (w - u) / kanat; for (let i = 0; i < kanat; i++) { const X = x + u + i * kw, W = kw - u, q = g.createLinearGradient(0, y, 0, y + h); q.addColorStop(0, '#93a9b8'); q.addColorStop(0.45, '#4b5b68'); q.addColorStop(1, '#2f3a43'); g.fillStyle = q; g.fillRect(X, y + u, W, h - 2 * u);
      if (perde) dol(g, `rgba(236,230,216,${perde})`, X, y + u, W * (i % 2 ? 0.5 : 0.7), h - 2 * u); dol(g, 'rgba(255,255,255,0.16)', X + W * 0.15, y + u, W * 0.18, h - 2 * u); if (isik) dol(e, isik, X, y + u, W, h - 2 * u); }
    dol(g, '#e4dfd4', x - 6, y + h, w + 12, 7); dol(g, 'rgba(60,52,44,0.28)', x - 4, y + h + 7, w + 8, 4);
  };
  for (const [ad, yuk, yanan] of [['okul', 3.5, 0.14], ['konut', 2.95, 0.42], ['resmi', 3.4, 0.16]]) { const [Y, H] = SERIT[ad], G = GOZ[ad], px = 256 / G.en, py = H / yuk;
    for (let i = 0; i < 240; i++) { const v = r(); dol(g, `rgba(${v < 0.5 ? '120,108,92' : '255,255,255'},${(r() * 0.05).toFixed(3)})`, r() * AW, Y + r() * H, 6 + r() * 46, 4 + r() * 30); }
    dol(g, 'rgba(90,80,66,0.20)', 0, Y + H - 3, AW, 3); dol(g, 'rgba(255,255,255,0.7)', 0, Y, AW, 4);
    for (let i = 0; i < 8; i++) { const [w, a, h] = G.p(i), X = i * 256 + 128 - (w * px) / 2, Yp = Y + H - (a + h) * py, isik = r() < yanan ? ['rgba(255,214,150,0.95)', 'rgba(255,232,196,0.85)'][i % 2] : null; if (ad === 'resmi') dol(g, 'rgba(120,96,80,0.13)', X - 12, Y, w * px + 24, H); pencere(X, Yp, w * px, h * py, w > 1.9 ? 3 : w > 1 ? 2 : 1, isik, ad === 'konut' ? 0.3 + r() * 0.5 : r() < 0.4 ? 0.35 : 0); } }
  // panel: iki sıra dikey modül (yatayda 16 modül), hücre çizgileri ve alüminyum çerçeve
  { const [Y, H] = SERIT.panel; dol(g, '#1d2c44', 0, Y, AW, H); for (let i = 0; i < 16; i++) for (let j = 0; j < 2; j++) { const X = i * 128, y = Y + j * 128, q = g.createLinearGradient(X, y, X + 128, y + 128), a = r() * 8; q.addColorStop(0, `rgb(${38 + a},${66 + a},${106 + a})`); q.addColorStop(1, `rgb(${22 + a},${40 + a},${72 + a})`); g.fillStyle = q; g.fillRect(X + 4, y + 4, 120, 120); g.fillStyle = 'rgba(150,176,206,0.28)'; for (let n = 1; n < 6; n++) g.fillRect(X + 4 + n * 20, y + 4, 1.4, 120); for (let n = 1; n < 10; n++) g.fillRect(X + 4, y + 4 + n * 12, 120, 1.2); g.strokeStyle = '#b9c2c9'; g.lineWidth = 4; g.strokeRect(X + 2, y + 2, 124, 124); } }
  { const [Y, H] = SERIT.kenet; for (let i = 0; i < 32; i++) { const X = i * 64; dol(g, i % 3 ? '#f4f4f4' : '#ececec', X, Y, 64, H); dol(g, 'rgba(0,0,0,0.30)', X, Y, 5, H); dol(g, 'rgba(255,255,255,0.9)', X + 5, Y, 3, H); } } // saç çatı kenedi
  { const [X, Y, W, H] = HUCRE.kapi; dol(g, '#e9e6de', X, Y, W, H); dol(g, '#5b4a3e', X + 14, Y + 14, W - 28, H - 14); for (const x of [X + 22, X + W / 2 + 4]) { const w = W / 2 - 26; dol(g, '#3a4650', x, Y + 22, w, 52); dol(g, '#75604f', x, Y + 82, w, H - 82); dol(g, '#33404a', x + 14, Y + 94, w - 28, 84); dol(g, 'rgba(200,216,226,0.35)', x + 18, Y + 98, 18, 76); dol(e, 'rgba(255,220,160,0.7)', x, Y + 22, w, 52); } dol(g, '#d8d4c8', X + W / 2 - 14, Y + 190, 6, 26); dol(g, '#d8d4c8', X + W / 2 + 8, Y + 190, 6, 26); }
  { const [X, Y, W, H] = HUCRE.cam; dol(g, '#dfe2e1', X, Y, W, H); for (let i = 0; i < 4; i++) { const x = X + 10 + i * 125, w = 117, q = g.createLinearGradient(0, Y, 0, Y + H); q.addColorStop(0, '#6f8794'); q.addColorStop(0.5, '#3d4a53'); q.addColorStop(1, '#59636a'); g.fillStyle = q; g.fillRect(x, Y + 12, w, H - 24); for (let j = 0; j < 3; j++) { dol(g, 'rgba(210,214,214,0.5)', x, Y + 74 + j * 34, w, 3); for (let n = 0; n < 9; n++) dol(g, ['#a8453a', '#4a7a9c', '#c2a24a', '#5b8a58', '#cfcabd'][(n * 3 + i + j) % 5], x + 6 + n * 12, Y + 56 + j * 34, 8, 18); } dol(g, 'rgba(255,255,255,0.14)', x + 12, Y + 12, 26, H - 24); dol(e, 'rgba(255,240,212,0.85)', x, Y + 12, w, H - 24); } }
  { const [X, Y, W, H] = HUCRE.pompa; dol(g, '#e8e9e6', X, Y, W, H); dol(g, '#e2b91f', X, Y, W, 26); dol(g, '#22282d', X + 12, Y + 36, W - 24, 46); dol(g, '#a9cdb0', X + 18, Y + 42, W - 36, 14); dol(g, '#a9cdb0', X + 18, Y + 62, W - 36, 12); dol(e, 'rgba(170,230,190,0.8)', X + 18, Y + 42, W - 36, 14); for (let i = 0; i < 3; i++) { dol(g, '#c9ccc9', X + 12 + i * 32, Y + 96, 24, 56); dol(g, ['#2f7a44', '#1d1f21', '#2f7a44'][i], X + 19 + i * 32, Y + 102, 10, 34); } dol(g, '#6c7276', X, Y + H - 18, W, 18); }
  { const [X, Y, W, H] = HUCRE.pano; dol(g, '#e6bd1c', X, Y, W, H); dol(e, 'rgba(230,186,40,0.75)', X, Y, W, H); for (const q of [g, e]) { const a = q === g ? '#f7f5ee' : '#fff', b = q === g ? '#3a3d3f' : '#000', x = X + 48, y = Y + 34; dol(q, a, X + 18, Y + 18, W - 36, 112); dol(q, b, x, y, 40, 80); dol(q, a, x + 7, y + 9, 26, 22); dol(q, b, x - 7, y + 74, 54, 8); q.strokeStyle = b; q.lineWidth = 6; q.beginPath(); q.moveTo(x + 40, y + 34); q.lineTo(x + 54, y + 34); q.lineTo(x + 54, y + 66); q.lineTo(x + 64, y + 66); q.lineTo(x + 64, y + 20); q.lineTo(x + 52, y + 8); q.stroke(); } for (let i = 0; i < 3; i++) { dol(g, '#22282d', X + 18, Y + 152 + i * 62, W - 36, 46); dol(e, '#000', X + 18, Y + 152 + i * 62, W - 36, 46); } } // pompa simgesi ve boş fiyat satırları
  { const [X, Y, W, H] = HUCRE.okulYazi; dol(g, '#f3f1ea', X, Y, W, H); g.strokeStyle = '#8c2228'; g.lineWidth = 6; g.strokeRect(X + 7, Y + 7, W - 14, H - 14); g.fillStyle = '#8c2228'; g.font = '700 82px "Barlow SC", Arial, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; if ('letterSpacing' in g) g.letterSpacing = '16px'; g.fillText('OKUL', X + W / 2 + 8, Y + H / 2 + 5); }
  { const [X, Y, W, H] = HUCRE.bayrak; g.save(); g.beginPath(); g.rect(X, Y, W, H); g.clip(); bayrakCiz(g, X, Y, H); g.restore(); }
  { const [X, Y, W, H] = HUCRE.izgara; dol(g, '#d5d8d8', X, Y, W, H); for (let j = 0; j < 12; j++) dol(g, '#8d9495', X + 8, Y + 8 + j * 10, W - 16, 4); }
  { const [a, b, w, h] = HUCRE.lamba; dol(g, '#fffaf0', a - 6, b - 6, w + 12, h + 12); dol(e, '#fff2d4', a - 6, b - 6, w + 12, h + 12); }
  const t = dokuYap(c), ti = dokuYap(ci); t.anisotropy = ti.anisotropy = mobil ? 2 : 8; return [t, ti];
}
function telDoku() { const [c, g] = tuval(128); g.clearRect(0, 0, 128, 128); g.strokeStyle = '#ffffff'; g.lineWidth = 3; g.beginPath(); for (let i = -4; i <= 8; i++) { g.moveTo(i * 32 - 32, -32); g.lineTo(i * 32 + 160, 160); g.moveTo(i * 32 + 32, -32); g.lineTo(i * 32 - 160, 160); } g.stroke(); return dokuYap(c); }
let ortak = null; // iki grup aynı malzemeleri kullanır
function malzemeler(mobil) {
  if (ortak?.mobil === mobil) return ortak; const mal = (o) => AYAR.malzeme?.('bina', o, THREE) ?? new THREE.MeshStandardMaterial({ roughness: 0.88, metalness: 0, ...o }), v = typeof document !== 'undefined', [renk, isik] = v ? atlasYap(mobil) : [null, null], puruz = v ? puruzDoku() : null;
  const zemin = mal({ vertexColors: true, map: puruz, polygonOffset: true, polygonOffsetFactor: 0, polygonOffsetUnits: -8 }), yapi = mal({ vertexColors: true, map: puruz }), atlas = mal({ vertexColors: true, map: renk, emissive: '#ffffff', emissiveMap: isik, emissiveIntensity: 0 }), tel = new THREE.MeshLambertMaterial({ vertexColors: true, map: v ? telDoku() : null, transparent: true, depthWrite: false, side: THREE.DoubleSide, opacity: 0.75 });
  atlas.roughness = 0.6; for (const m of [zemin, yapi, atlas, tel]) m.userData.outlineParameters = { visible: false }; return (ortak = { mobil, zemin, yapi, atlas, tel });
}

// ================= örme araçları =================
const _c = new THREE.Color();
class Orgu {
  constructor(olcek = 2.6) { this.p = []; this.n = []; this.c = []; this.u = []; this.i = []; this.k = 0; this.o = olcek; }
  // düzlemsel dışbükey çokgen; dis: dışarı yönü (yaklaşık). uv: köşe başına dizi ya da tek değer; yoksa düz izdüşüm
  cok(N, renk, dis, uv = null) {
    let nx = 0, ny = 0, nz = 0; for (let i = 0; i < N.length; i++) { const a = N[i], b = N[(i + 1) % N.length]; nx += (a[1] - b[1]) * (a[2] + b[2]); ny += (a[2] - b[2]) * (a[0] + b[0]); nz += (a[0] - b[0]) * (a[1] + b[1]); }
    const l = Math.hypot(nx, ny, nz); if (l < 1e-3) return; nx /= l; ny /= l; nz /= l; const cift = Array.isArray(uv?.[0]);
    if (nx * dis[0] + ny * dis[1] + nz * dis[2] < 0) { N = [...N].reverse(); if (cift) uv = [...uv].reverse(); nx = -nx; ny = -ny; nz = -nz; }
    _c.set(renk); const yat = Math.abs(ny) > 0.7; N.forEach((q, i) => { this.p.push(q[0], q[1], q[2]); this.n.push(nx, ny, nz); this.c.push(_c.r, _c.g, _c.b); const t = cift ? uv[i] : uv ?? [(yat ? q[0] : q[0] * nz - q[2] * nx) / this.o, (yat ? q[2] : q[1]) / this.o]; this.u.push(t[0], t[1]); });
    for (let i = 1; i + 1 < N.length; i++) this.i.push(this.k, this.k + i, this.k + i + 1); this.k += N.length;
  }
  ag(malzeme, ad, golge) {
    const [x0, z0, x1, z1] = this.p.reduce((t, v, i) => (i % 3 === 0 ? [Math.min(t[0], v), t[1], Math.max(t[2], v), t[3]] : i % 3 === 2 ? [t[0], Math.min(t[1], v), t[2], Math.max(t[3], v)] : t), [1e9, 1e9, -1e9, -1e9]), O = [Math.round((x0 + x1) / 2), Math.round(this.p[1]), Math.round((z0 + z1) / 2)], p = new Float32Array(this.p.length); for (let i = 0; i < p.length; i++) p[i] = this.p[i] - O[i % 3];
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); for (const [k, L, b] of [['normal', this.n, 3], ['color', this.c, 3], ['uv', this.u, 2]]) g.setAttribute(k, new THREE.BufferAttribute(new Float32Array(L), b));
    g.setIndex(new THREE.BufferAttribute(this.k > 65535 ? new Uint32Array(this.i) : new Uint16Array(this.i), 1)); g.computeBoundingBox(); g.computeBoundingSphere(); const m = new THREE.Mesh(g, malzeme); m.name = ad; m.position.set(...O); m.castShadow = golge; m.receiveShadow = malzeme !== ortak?.tel; return m;
  }
}

function kurucu(zemin, mobil, yollar) {
  const B = { mobil, engel: [], yuru: [], basamak: [], lamba: [], Z: new Orgu(3.2), G: new Orgu(), A: new Orgu(), T: new Orgu(1) };
  const iz = zemin.yakin ?? { x0: -2600, z0: -3000, dx: 16, dz: 16 }, Y = (B.Y = (x, z) => zemin.y(x, z)); // zemin.y çizilen üçgenlerle birebir (köşegen kuzeydoğu–güneybatı)
  // kaplama: arazinin 7 cm üstünde, yola yaklaşınca yolun yüzeyine çıkar
  const yola = (x, z) => { let e = 1e9; for (const y of yollar) if (x > y.k[0] - 12 && x < y.k[2] + 12 && z > y.k[1] - 12 && z < y.k[3] + 12) e = Math.min(e, uzak(x, z, y.p) - y.g / 2); return e; };
  B.kalk = (x, z) => 0.07 + 0.27 * (1 - yum(0, 6, yola(x, z)));
  const kes = (q, f) => { const o = []; for (let i = 0; i < q.length; i++) { const a = q[i], b = q[(i + 1) % q.length], da = f(a), db = f(b); if (da >= 0) o.push(a); if ((da > 0 && db < 0) || (da < 0 && db > 0)) { const t = da / (da - db); o.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]); } } return o; };
  B.ser = (P, renk, ek = 0) => { // çokgeni arazinin üçgenlerine kesip üstüne serer
    const [x0, z0, x1, z1] = kutusu(P), at = ([x, z]) => [x, Y(x, z) + B.kalk(x, z) + ek, z];
    for (let i = Math.floor((x0 - iz.x0) / iz.dx); i <= Math.floor((x1 - iz.x0) / iz.dx); i++) for (let j = Math.floor((z0 - iz.z0) / iz.dz); j <= Math.floor((z1 - iz.z0) / iz.dz); j++) { const X = iz.x0 + i * iz.dx, Z = iz.z0 + j * iz.dz; let q = kes(kes(kes(kes(P, (p) => p[0] - X), (p) => X + iz.dx - p[0]), (p) => p[1] - Z), (p) => Z + iz.dz - p[1]); if (q.length < 3) continue;
      const kose = (p) => (p[0] - X) / iz.dx + (p[1] - Z) / iz.dz - 1; for (const y of [1, -1]) { const s = kes(q, (p) => -y * kose(p)); if (s.length < 3) continue; const V = s.map((p) => new THREE.Vector2(...p)); for (const t of THREE.ShapeUtils.triangulateShape(V, [])) B.Z.cok(t.map((n) => at(s[n])), renk, UST); } }
    const k = kutusu(P); B.yuru.push((x, z) => (x > k[0] && x < k[2] && z > k[1] && z < k[3] && icinde(x, z, P) ? Y(x, z) + B.kalk(x, z) + ek : null));
  };
  // cephe çerçevesi: a, b dünya noktaları, ic yapının içinden bir nokta. F(s sağa, y kot, o dışarı); dışarıdan bakınca s sağa artar
  B.yuz = (a, b, ic) => { let L = Math.hypot(b[0] - a[0], b[1] - a[1]), dx = (b[0] - a[0]) / L, dz = (b[1] - a[1]) / L; if ((ic[0] - a[0]) * -dz + (ic[1] - a[1]) * dx > 0) { a = b; dx = -dx; dz = -dz; } const F = (s, y, o = 0) => [a[0] + dx * s - dz * o, y, a[1] + dz * s + dx * o]; F.L = L; F.n = [-dz, 0, dx]; F.d = [dx, 0, dz]; F.e = [-dx, 0, -dz]; F.g = [dz, 0, -dx]; return F; };
  B.dort = (F, s0, s1, y0, y1, o) => [F(s0, y0, o), F(s1, y0, o), F(s1, y1, o), F(s0, y1, o)];
  B.levha = (F, s0, s1, y0, y1, o, renk) => B.G.cok(B.dort(F, s0, s1, y0, y1, o), renk, F.n);
  B.resim = (F, s0, s1, y0, y1, o, ad, renk = '#ffffff') => B.A.cok(B.dort(F, s0, s1, y0, y1, o), renk, F.n, [hu(ad, 0, 0), hu(ad, 1, 0), hu(ad, 1, 1), hu(ad, 0, 1)]);
  B.kutu = (F, s0, s1, y0, y1, o0, o1, renk, { on = true, arka = false, uc = true, ust = true, alt = false, ustRenk = renk } = {}) => {
    const q = (L, d, r = renk) => B.G.cok(L.map((v) => F(...v)), r, d); if (on) q([[s0, y0, o1], [s1, y0, o1], [s1, y1, o1], [s0, y1, o1]], F.n); if (arka) q([[s0, y0, o0], [s1, y0, o0], [s1, y1, o0], [s0, y1, o0]], F.g);
    if (uc) { q([[s0, y0, o0], [s0, y0, o1], [s0, y1, o1], [s0, y1, o0]], F.e); q([[s1, y0, o0], [s1, y0, o1], [s1, y1, o1], [s1, y1, o0]], F.d); } if (ust) q([[s0, y1, o0], [s1, y1, o0], [s1, y1, o1], [s0, y1, o1]], UST, ustRenk); if (alt) q([[s0, y0, o0], [s1, y0, o0], [s1, y0, o1], [s0, y0, o1]], ALT);
  };
  // çokgen tabanlı prizma (dünya köşeleri)
  B.prizma = (P, y0, y1, renk, { ust = renk, alt = null } = {}) => { const c = P.reduce((t, p) => [t[0] + p[0] / P.length, t[1] + p[1] / P.length], [0, 0]); P.forEach((p, i) => { const F = B.yuz(p, P[(i + 1) % P.length], c); B.levha(F, 0, F.L, y0, y1, 0, renk); }); if (ust) B.G.cok(P.map(([x, z]) => [x, y1, z]), ust, UST); if (alt) B.G.cok(P.map(([x, z]) => [x, y0, z]), alt, ALT); };
  B.boru = (p, q, r, renk, m = mobil ? 3 : 6, r2 = r) => { const d = [0, 1, 2].map((e) => q[e] - p[e]), l = Math.hypot(...d) || 1, t = d.map((v) => v / l), a = Math.abs(t[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0]; let u = [t[1] * a[2] - t[2] * a[1], t[2] * a[0] - t[0] * a[2], t[0] * a[1] - t[1] * a[0]]; const lu = Math.hypot(...u); u = u.map((v) => v / lu); const w = [t[1] * u[2] - t[2] * u[1], t[2] * u[0] - t[0] * u[2], t[0] * u[1] - t[1] * u[0]], n = (k) => { const s = ((k + 0.5) / m) * 6.28318; return [0, 1, 2].map((e) => u[e] * Math.cos(s) + w[e] * Math.sin(s)); };
    for (let k = 0; k < m; k++) { const a1 = n(k), b1 = n(k + 1); B.G.cok([p.map((v, e) => v + a1[e] * r), p.map((v, e) => v + b1[e] * r), q.map((v, e) => v + b1[e] * r2), q.map((v, e) => v + a1[e] * r2)], renk, n(k + 0.5)); } };
  B.dikme = (x, z, y0, y1, r, renk) => B.boru([x, y0, z], [x, y1, z], r, renk, 4);
  // araziye uyan bahçe duvarı; istinat: arkadaki (kuzeydeki) toprak yüksekse duvar onun üstüne çıkar
  B.duvar = (P, h, kal, renk, { harpusta = '#cbc5b8', paye = 0, istinat = null, engel = true } = {}) => { for (let i = 1; i < P.length; i++) { const p = P[i - 1], q = P[i], ic = istinat ?? [p[0] - (q[1] - p[1]), p[1] + (q[0] - p[0])], F = B.yuz(p, q, ic), n = Math.max(1, Math.ceil(F.L / (mobil ? 12 : 6))), k = kal / 2, dip = (s) => { const a = F(s, 0, 0); return Y(a[0], a[2]); }, tepe = (s) => { if (!istinat) return dip(s) + h; const a = F(s, 0, 1.6), b = F(s, 0, -0.6); return Math.max(dip(s) + h, Y(a[0], a[2]) + 0.7, Y(b[0], b[2]) + h); };
      for (let j = 0; j < n; j++) { const a = (F.L * j) / n, b = (F.L * (j + 1)) / n, ya = dip(a) - 0.5, yb = dip(b) - 0.5, ta = tepe(a), tb = tepe(b); for (const [o, d] of [[k, F.n], [-k, F.g]]) B.G.cok([F(a, ya, o), F(b, yb, o), F(b, tb, o), F(a, ta, o)], renk, d); const e = k + (mobil ? 0 : 0.05); if (!mobil) for (const [o, d] of [[e, F.n], [-e, F.g]]) B.G.cok([F(a, ta, o), F(b, tb, o), F(b, tb + 0.1, o), F(a, ta + 0.1, o)], harpusta, d); const u = mobil ? 0 : 0.1; B.G.cok([F(a, ta + u, -e), F(b, tb + u, -e), F(b, tb + u, e), F(a, ta + u, e)], harpusta, UST); }
      for (const [s, d] of [[0, F.e], [F.L, F.d]]) B.G.cok([F(s, dip(s) - 0.5, -k), F(s, dip(s) - 0.5, k), F(s, tepe(s), k), F(s, tepe(s), -k)], renk, d);
      if (paye && !mobil) { const m = Math.max(1, Math.round(F.L / paye)); for (let j = 0; j <= m; j++) { const s = (F.L * j) / m; B.kutu(F, s - k - 0.08, s + k + 0.08, dip(s) - 0.4, tepe(s) + 0.22, -k - 0.08, k + 0.08, renk, { arka: true, ustRenk: harpusta }); } } if (engel) B.engel.push([...p, ...q, k + 0.05]); } };
  B.telCit = (P, h, renk = '#9aa09f') => { for (let i = 1; i < P.length; i++) { const p = P[i - 1], q = P[i], F = B.yuz(p, q, [p[0] - (q[1] - p[1]), p[1] + (q[0] - p[0])]), n = Math.max(1, Math.round(F.L / (mobil ? 9 : 3))), y = (s) => { const a = F(s, 0, 0); return Y(a[0], a[2]); };
    for (let j = 0; j < n; j++) { const a = (F.L * j) / n, b = (F.L * (j + 1)) / n, ya = y(a), yb = y(b), c = F(a, 0, 0); B.T.cok([F(a, ya + 0.05), F(b, yb + 0.05), F(b, yb + h), F(a, ya + h)], renk, F.n, [[a / 0.7, 0], [b / 0.7, 0], [b / 0.7, h / 0.7], [a / 0.7, h / 0.7]]); B.boru([c[0], ya - 0.3, c[2]], [c[0], ya + h + 0.08, c[2]], 0.035, '#8b9291', mobil ? 3 : 4); if (!mobil) B.boru(F(a, ya + h), F(b, yb + h), 0.02, '#8b9291', 3); } B.engel.push([...p, ...q, 0.08]); } };
  // yUst kotundan araziye inen merdiven (s0…s1); iki yanında korkuluk duvarı
  B.merdiven = (F, s0, s1, yUst, o0, { yan = true, renk = '#c4bfb2' } = {}) => { const yer = (o) => { const a = F((s0 + s1) / 2, 0, o); return Y(a[0], a[2]) + 0.05; }; let n = Math.max(1, Math.ceil((yUst - yer(o0 + 1)) / 0.17)); n = Math.min(40, Math.max(1, Math.ceil((yUst - yer(o0 + n * 0.3)) / 0.17))); const os = o0 + n * 0.3, yA = Math.min(yer(os), yUst - 0.1), m = mobil ? 1 : n, H = (yUst - yA) / n;
    if (m === 1) B.G.cok([F(s0, yUst, o0), F(s1, yUst, o0), F(s1, yA, os), F(s0, yA, os)], renk, UST); else for (let i = 0; i < n; i++) { const y = yUst - i * H, o = o0 + i * 0.3; B.G.cok([F(s0, y, o), F(s1, y, o), F(s1, y, o + 0.3), F(s0, y, o + 0.3)], renk, UST); B.G.cok(B.dort(F, s0, s1, y - H - (i === n - 1 ? 0.3 : 0), y, o + 0.3), '#aca698', F.n); }
    if (yan) for (const [a, b] of [[s0 - 0.25, s0], [s1, s1 + 0.25]]) { const Q = [[o0, yUst + 0.8], [os, yA + 0.8], [os, yA - 0.6], [o0, yA - 0.6]]; B.G.cok(Q.map(([o, y]) => F(a, y, o)), '#e8e4da', F.e); B.G.cok(Q.map(([o, y]) => F(b, y, o)), '#e8e4da', F.d); B.G.cok([F(a, Q[0][1], o0), F(b, Q[0][1], o0), F(b, Q[1][1], os), F(a, Q[1][1], os)], '#d5d0c4', UST); B.levha(F, a, b, yA - 0.6, yA + 0.8, os, '#e8e4da'); const p = F((a + b) / 2, 0, o0), q = F((a + b) / 2, 0, os); B.engel.push([p[0], p[2], q[0], q[2], 0.15]); }
    B.egim(F, s0, s1, o0, os, yUst, yA); return os; };
  // yürünen eğik yüzey: o0'da y0, o1'de y1
  B.egim = (F, s0, s1, o0, o1, y0, y1) => { const p = F(0, 0, 0); B.basamak.push(kutusu([[s0, o0], [s1, o0], [s1, o1], [s0, o1]].map(([s, o]) => { const v = F(s, 0, o); return [v[0], v[2]]; }))); B.yuru.push((x, z) => { const s = (x - p[0]) * F.d[0] + (z - p[2]) * F.d[2], o = (x - p[0]) * F.n[0] + (z - p[2]) * F.n[2]; return s >= s0 && s <= s1 && o >= o0 && o <= o1 ? y0 + ((y1 - y0) * (o - o0)) / (o1 - o0 || 1) : null; }); };
  B.sahanlik = (F, s0, s1, o0, o1, y, renk = '#c4bfb2') => { const a = F(s0, 0, o1), b = F(s1, 0, o1); B.kutu(F, s0, s1, Math.min(Y(a[0], a[2]), Y(b[0], b[2])) - 0.5, y, o0, o1, '#b5afa2', { ustRenk: renk }); B.egim(F, s0, s1, o0, o1, y, y); };
  return B;
}

// ================= bina =================
function cati(B, D, k, y, sirt, h, renk, kalkan) { // kırma çatı; mahya ucu saçakta ise o yüz kalkan duvar
  const [u0, u1, v0, v1] = k, [ua, va, ub, vb] = sirt, n = (u, v, e = 0) => { const [x, z] = D(u, v); return [x, y + e, z]; }, yon = (u, v) => { const [a, b] = D(0, 0), [x, z] = D(u, v); return [x - a, 0, z - b]; }, p = n(ua, va, h), q = n(ub, vb, h), yatay = Math.abs(ub - ua) >= Math.abs(vb - va);
  const yuz = (N, L, dis, dik_) => { const uv = L.map(([u, v, t]) => [(dik_ ? v : u) / 12.8, sv('kenet', t ? 0.9 : 0.1)]); B.A.cok(N, renk, dis, uv); }, yk = (d) => [d[0], 1e-3, d[2]];
  const uc = (a, b, t, T, dis, saça) => { if (saça) { const e = D(0, 0), i = [(e[0] + dis[0]) - e[0], (e[1] + dis[2]) - e[1]], l = Math.hypot(...i), g = ([x, yy, z]) => [x - (i[0] / l) * SAC, yy, z - (i[1] / l) * SAC]; B.G.cok([g(n(...a)), g(n(...b)), g(t)], kalkan, dis); } else yuz([n(...a), n(...b), t], [a, b, [...T, 1]], yk(dis), yatay); };
  if (yatay) { yuz([n(u0, v0), n(u1, v0), q, p], [[u0, v0], [u1, v0], [ub, vb, 1], [ua, va, 1]], [0, 1, 0], false); yuz([n(u0, v1), n(u1, v1), q, p], [[u0, v1], [u1, v1], [ub, vb, 1], [ua, va, 1]], [0, 1, 0], false); uc([u0, v0], [u0, v1], p, [ua, va], yon(-1, 0), Math.abs(ua - u0) < 0.01); uc([u1, v0], [u1, v1], q, [ub, vb], yon(1, 0), Math.abs(ub - u1) < 0.01); }
  else { const [a, b] = va < vb ? [p, q] : [q, p], [A, C] = va < vb ? [[ua, va], [ub, vb]] : [[ub, vb], [ua, va]]; for (const u of [u0, u1]) yuz([n(u, v0), n(u, v1), b, a], [[u, v0], [u, v1], [...C, 1], [...A, 1]], [0, 1, 0], true); uc([u0, v0], [u1, v0], a, A, yon(0, -1), false); uc([u0, v1], [u1, v1], b, C, yon(0, 1), false); }
  // saçak alnı ve altı
  const K = [n(u0, v0), n(u1, v0), n(u1, v1), n(u0, v1)], c = D((u0 + u1) / 2, (v0 + v1) / 2); K.forEach((a, i) => { const b = K[(i + 1) % 4], F = B.yuz([a[0], a[2]], [b[0], b[2]], c); B.levha(F, 0, F.L, y - 0.24, y + 0.02, 0, '#e3ded3'); }); B.G.cok(K.map((a) => [a[0], y - 0.24, a[2]]), '#d6d0c4', ALT);
  if (!B.mobil) B.boru([p[0], p[1] + 0.02, p[2]], [q[0], q[1] + 0.02, q[2]], 0.11, renk, 5); // mahya kapağı
}
// duvarın öbür blokların içinde kalmayan parçaları: [s0, s1] (yerel eksen boyunca)
function acik(L, sabit, a, b, yatay, kendi) { let P = [[a, b]]; for (const q of L) { if (q === kendi || !!q.kule !== !!kendi.kule) continue; const w = duvarK(q), [c0, c1, s0, s1] = yatay ? [w[2], w[3], w[0], w[1]] : [w[0], w[1], w[2], w[3]]; if (!(sabit > c0 + 1e-6 && sabit < c1 - 1e-6)) continue; P = P.flatMap(([x, y]) => [[x, Math.min(y, s0)], [Math.max(x, s1), y]].filter(([m, n]) => n - m > 0.05 && m >= x - 1e-6 && n <= y + 1e-6)); } return P; }
function binaCiz(B, b) {
  const { D, kat, ky, satir, renk } = b, { mobil } = B, G = GOZ[satir], kot = []; for (const q of b.blok) if (!q.kule) { const w = duvarK(q); for (const u of [w[0], (w[0] + w[1]) / 2, w[1]]) for (const v of [w[2], (w[2] + w[3]) / 2, w[3]]) kot.push(B.Y(...D(u, v))); }
  const en = Math.max(...kot), al = Math.min(...kot), kapi = B.Y(...D(...b.kapiYeri)), Y0 = en - al < 2 ? en + 0.15 : Math.max(kapi + 0.6, en - 2.2), H = Y0 + kat * ky, dip = al - 0.7; Object.assign(b, { Y0, H, kot: [al, en] });
  b.blok.forEach((q, bi) => {
    const [u0, u1, v0, v1] = duvarK(q), c = D((u0 + u1) / 2, (v0 + v1) / 2), yan = [[u0, u1, v0, true], [u0, u1, v1, true], [v0, v1, u0, false], [v0, v1, u1, false]];
    yan.forEach(([a, e, sabit, yatay], yi) => { for (const [s0, s1] of acik(b.blok, sabit + (yi % 2 ? 0.02 : -0.02), a, e, yatay, q)) {
      const F = yatay ? B.yuz(D(s0, sabit), D(s1, sabit), c) : B.yuz(D(sabit, s0), D(sabit, s1), c), L = F.L; if (q.kule) { B.levha(F, 0, L, H + q.kule[0], H + q.kule[1], 0, renk); continue; }
      const kacis = L < 1.7, n = Math.max(1, Math.round(L / G.en)), g = L / n; B.levha(F, 0, L, dip, Y0, 0.05, '#a9a196'); if (!mobil) B.G.cok([F(0, Y0, 0), F(L, Y0, 0), F(L, Y0, 0.05), F(0, Y0, 0.05)], '#c5beb1', UST); // subasman
      for (let j = 0; j < kat; j++) { const y = Y0 + j * ky, i0 = (bi * 3 + yi * 5 + j * G.kay) % 8, uv = kacis ? null : [[i0 / 8, sv(satir, 0)], [(i0 + n) / 8, sv(satir, 0)], [(i0 + n) / 8, sv(satir, 1)], [i0 / 8, sv(satir, 1)]]; B.A.cok(B.dort(F, 0, L, y, y + ky, 0), renk, F.n, uv ?? DUZ_UV);
        if (mobil) continue; if (j) B.kutu(F, 0, L, y - 0.09, y + 0.05, 0, 0.05, '#ddd5c6', { uc: false }); if (kacis) continue; for (let i = 0; i < n; i++) { const [w, a0, h] = G.p((i0 + i) % 8), m = (i + 0.5) * g, wy = (w / 2) * (g / G.en) + 0.1; B.kutu(F, m - wy, m + wy, y + a0 - 0.09, y + a0, 0, 0.12, '#e9e4d9'); B.kutu(F, m - wy, m + wy, y + a0 + h, y + a0 + h + 0.12, 0, 0.09, '#e9e4d9', { alt: true, ust: false }); } }
      if (!mobil && L > 6) B.boru(F(0.25, H - 0.3, 0.1), F(0.25, Y0 - 0.2, 0.1), 0.05, '#d9d4c9', 4); // yağmur borusu
    } });
    cati(B, D, q.k, q.kule ? H + q.kule[1] : H, q.sirt, q.h, b.cati, renk);
  });
  for (const [u, v] of b.baca ?? []) { const [x, z] = D(u, v), y = H + 0.8; B.prizma([[x - 0.35, z - 0.28], [x + 0.35, z - 0.28], [x + 0.35, z + 0.28], [x - 0.35, z + 0.28]], y, H + 3.9, '#c9b8a8', { ust: '#5d564f' }); }
}
// kapı, sahanlık, merdiven ve saçak: F duvarın çerçevesi, s kapının ortası
function giris(B, F, s, Y0, { en = 2.2, derin = 1.8, yari = 1.8, sacak = 1.6, mer = true } = {}) {
  B.resim(F, s - en / 2, s + en / 2, Y0, Y0 + 2.6, 0.04, 'kapi'); B.sahanlik(F, s - yari, s + yari, 0, derin, Y0 - 0.03); if (mer) B.merdiven(F, s - yari + 0.25, s + yari - 0.25, Y0 - 0.03, derin); B.kutu(F, s - yari, s + yari, Y0 + 2.95, Y0 + 3.13, 0, sacak, '#d8d1c3', { alt: true });
}

// ================= grup: doğu girişi =================
function doguCiz(B, L) { // B: okul ve panel tarafı, L: lojman tarafı
  const { mobil } = B, BET = '#bdb5a2', SAHA = '#d3c7ab';
  for (const b of [OKUL1, OKUL2]) binaCiz(B, b); for (const b of [RESMI, ...LOJMAN, ...KUCUK]) binaCiz(L, b);
  // ---- okul 1: iki kanadın güney ucunda sahanlık, merdiven ve rampa ----
  { const { D, Y0 } = OKUL1, y = Y0 - 0.03; for (const [a, e, m0, m1, r0, r1, k] of [[1.4, 10.4, 7.8, 10, 1.6, 3.4, 5.6], [28.6, 36.6, 28.9, 31, 34.4, 36.2, 32.6]]) { const F = B.yuz(D(a, -SAC), D(e, -SAC), D((a + e) / 2, -9)), s = (u) => u - a, d = 3.4; B.resim(F, s(k) - 1.1, s(k) + 1.1, Y0, Y0 + 2.6, 0.04, 'kapi'); B.sahanlik(F, 0, s(e), 0, d, y); B.merdiven(F, s(m0), s(m1), y, d);
      B.kutu(F, s(k) - 2, s(k) + 2, Y0 + 2.95, Y0 + 3.13, 0, 2.2, '#d8d1c3', { alt: true }); for (const q of [-1.8, 1.8]) B.boru(F(s(k) + q, Y0, 2), F(s(k) + q, Y0 + 2.95, 2), 0.07, '#dfe1df', 4);
      { const p = F((s(r0) + s(r1)) / 2, 0, d + 5.4), yA = B.Y(p[0], p[2]) + 0.06, S0 = s(r0), S1 = s(r1); B.G.cok([F(S0, y, d), F(S1, y, d), F(S1, yA, d + 5.4), F(S0, yA, d + 5.4)], '#cdc7b9', UST); for (const [q, n] of [[S0, F.e], [S1, F.d]]) for (const [o, m] of [[0, n], [0.14, n.map((v) => -v)]]) { const t = q === S0 ? q - 0.14 + o : q + 0.14 - o; B.G.cok([F(t, y + 0.7, d), F(t, yA + 0.7, d + 5.4), F(t, yA - 0.5, d + 5.4), F(t, yA - 0.5, d)], '#ece8de', m); } for (const q of [S0 - 0.07, S1 + 0.07]) { const a = F(q, 0, d), b = F(q, 0, d + 5.4); B.engel.push([a[0], a[2], b[0], b[2], 0.08]); } B.egim(F, S0, S1, d, d + 5.4, y, yA); } } } // rampa
  // ---- okul 2: önde uzun alçak saçak, geniş merdiven, tabela ----
  { const { D, Y0 } = OKUL2, F = B.yuz(D(24.9, -1.05), D(44.4, -1.05), D(34, -10)), y = Y0 - 0.03, s = (u) => u - 24.9; B.G.cok([F(0, Y0 + 3.75, 0), F(F.L, Y0 + 3.75, 0), F(F.L, Y0 + 3.2, 1.9), F(0, Y0 + 3.2, 1.9)], '#7f2229', UST); B.levha(F, 0, F.L, Y0 + 3.02, Y0 + 3.22, 1.9, '#e3ded3'); B.G.cok([F(0, Y0 + 3.02, 0), F(F.L, Y0 + 3.02, 0), F(F.L, Y0 + 3.02, 1.9), F(0, Y0 + 3.02, 1.9)], '#d6d0c4', ALT); for (const [q, n] of [[0, F.e], [F.L, F.d]]) B.G.cok([F(q, Y0 + 3.02, 0), F(q, Y0 + 3.02, 1.9), F(q, Y0 + 3.22, 1.9), F(q, Y0 + 3.75, 0)], '#e3ded3', n);
    for (let i = 0; i <= 5; i++) B.boru(F((F.L * i) / 5 + (i ? (i === 5 ? -0.2 : 0) : 0.2), Y0 - 0.1, 1.7), F((F.L * i) / 5 + (i ? (i === 5 ? -0.2 : 0) : 0.2), Y0 + 3.02, 1.7), 0.09, '#dfe1df', 4), B.engel.push([0, 0.01].flatMap((e) => { const p = F((F.L * i) / 5 + (i ? (i === 5 ? -0.2 : 0) : 0.2) + e, 0, 1.7); return [p[0], p[2]]; }).concat(0.12)); B.sahanlik(F, 0, F.L, 0, 2, y); B.merdiven(F, s(30.8), s(38.2), y, 2); for (const u of [33, 36]) B.resim(F, s(u) - 1.2, s(u) + 1.2, Y0, Y0 + 2.7, 0.04, 'kapi'); B.resim(F, s(34.5) - 2, s(34.5) + 2, Y0 + 4.05, Y0 + 5.2, 0.13, 'okulYazi'); B.kutu(F, s(34.5) - 2.03, s(34.5) + 2.03, Y0 + 4.02, Y0 + 5.23, 0, 0.12, '#d8d4c9', { alt: true }); }
  // ---- okul bahçesi ----
  B.ser(OKUL_AVLU, BET); B.ser(KAPI_YOL, BET, 0.01); B.ser(OKUL_SAHA, SAHA, 0.05);
  for (const p of OKUL_GUNEY) B.duvar(p, 1.7, 0.3, '#d9cfb8', { paye: 6 }); B.duvar(OKUL_DOGU, 1.6, 0.26, '#d3c8b0'); B.duvar(OKUL_KUZEY, 2.2, 0.45, '#d8d0bd', { istinat: [850, 30] }); B.telCit(OKUL_BATI, 1.5);
  { const a = OKUL_GUNEY[0][1], b = OKUL_GUNEY[1][0]; for (const [p, q, r] of [[a, [a[0] - 1.9, a[1] - 3.6], 0], [b, [b[0] - 1.6, b[1] - 3.4], 0]]) { const F = B.yuz(p, q, [p[0] - 5, p[1]]), y = B.Y(...p); void r; for (let i = 0; i <= (mobil ? 4 : 12); i++) { const s = 0.1 + ((F.L - 0.2) * i) / (mobil ? 4 : 12); B.boru(F(s, y + 0.15), F(s, y + 1.65), 0.018, '#46505a', 3); } for (const h of [0.2, 1.6]) B.boru(F(0.05, y + h), F(F.L, y + h), 0.03, '#46505a', 4); B.engel.push([...p, ...q, 0.08]); B.dikme(...p, y - 0.4, y + 2.1, 0.24, '#d9cfb8'); } } // açık duran iki kanat
  { const y = Math.max(...KULUBE.map((p) => B.Y(...p))) + 0.1; B.prizma(KULUBE, y - 1, y + 2.5, '#ebe4d4', { ust: null }); const c = [888.9, 52.4]; B.G.cok(KULUBE.map(([x, z]) => [x + (x - c[0]) * 0.12, y + 2.5, z + (z - c[1]) * 0.12]), '#d6d0c4', ALT); KULUBE.forEach((p, i) => { const q = KULUBE[(i + 1) % 4], g = ([x, z]) => [x + (x - c[0]) * 0.12, y + 2.5, z + (z - c[1]) * 0.12], d = [(p[0] + q[0]) / 2 - c[0], 1, (p[1] + q[1]) / 2 - c[1]]; B.A.cok([g(p), g(q), [c[0], y + 3.5, c[1]]], '#a8323a', d, DUZ_UV); }); const F = B.yuz(KULUBE[0], KULUBE[3], c); B.resim(F, 1, 2.5, y + 0.8, y + 2.15, 0.03, 'pencere'); }
  { const [x, z] = DIREK, y = B.Y(x, z), h = 8; B.boru([x, y - 0.3, z], [x, y + h, z], 0.06, '#e4e6e6', mobil ? 3 : 6, 0.04); B.engel.push([x, z, x + 0.01, z, 0.12]); const m = mobil ? 1 : 4, f = (t) => [x + 0.05 + t * 1.95, z + Math.sin(t * 5.2) * 0.16 * t], Yb = y + h - 0.15; for (let i = 0; i < m; i++) { const a = i / m, b = (i + 1) / m, [xa, za] = f(a), [xb, zb] = f(b), N = [[xa, Yb - 1.4 - a * 0.2, za], [xb, Yb - 1.4 - b * 0.2, zb], [xb, Yb - b * 0.2, zb], [xa, Yb - a * 0.2, za]]; for (const d of [1, -1]) B.A.cok(N, '#ffffff', [0, 0, d], [hu('bayrak', a, 0), hu('bayrak', b, 0), hu('bayrak', b, 1), hu('bayrak', a, 1)]); } }

  // ================= güneş paneli tarlası =================
  // her tabla iki ucundaki arazi kotuna oturur; güney kenarı alçak, kuzeyi yüksek (uyduda 26° dolayı)
  for (const [xa, xb, zs] of SIRA) { const n = Math.max(1, Math.round((xb - xa) / PANEL.boy)), g = (xb - xa) / n, zk = zs - PANEL.derin, zm = (zs + zk) / 2; for (let i = 0; i < n; i++) {
    const x0 = xa + i * g + 0.08, x1 = xa + (i + 1) * g - 0.08, pay = Math.max(0, ...[x0, (x0 + x1) / 2, x1].map((x) => { const t = (x - x0) / (x1 - x0), y = B.Y(x0, zm) * (1 - t) + B.Y(x1, zm) * t; return Math.max(B.Y(x, zs) - y, B.Y(x, zk) - y - PANEL.yuk); })), ya = B.Y(x0, zm) + PANEL.alt + pay, yb = B.Y(x1, zm) + PANEL.alt + pay, at = (x, t, e = 0) => { const q = (x - x0) / (x1 - x0); return [x, ya + (yb - ya) * q + PANEL.yuk * t + e, zs - PANEL.derin * t]; };
    const N = [at(x0, 0), at(x1, 0), at(x1, 1), at(x0, 1)], u = ((i * 5) % 16) / 16, w = Math.round(g) / 16; B.A.cok(N, '#ffffff', [0, 1, 0.5], [[u, sv('panel', 0)], [u + w, sv('panel', 0)], [u + w, sv('panel', 1)], [u, sv('panel', 1)]]); B.G.cok(N.map(([x, y, z]) => [x, y - 0.05, z]), '#8f979c', [0, -1, -0.5]);
    if (!mobil) { for (const t of [0, 1]) B.G.cok([at(x0, t, -0.05), at(x1, t, -0.05), at(x1, t), at(x0, t)], '#c3cacf', [0, 0, t ? -1 : 1]); for (const t of [0.22, 0.78]) B.boru(at(x0 + 0.1, t, -0.11), at(x1 - 0.1, t, -0.11), 0.05, '#a4abae', 4); }
    for (const q of mobil ? [0.25, 0.75] : [0.08, 0.36, 0.64, 0.92]) { const x = x0 + (x1 - x0) * q; if (mobil) { const p = at(x, 0.5, -0.05); B.boru([x, B.Y(x, p[2]) - 0.3, p[2]], p, 0.07, '#8b9295', 3); } else { const a = at(x, 0.2, -0.12), b = at(x, 0.8, -0.12); for (const p of [a, b]) B.boru([x, B.Y(x, p[2]) - 0.3, p[2]], p, 0.05, '#9aa1a4', 4); B.boru(a, b, 0.045, '#9aa1a4', 4); B.boru([x, B.Y(x, b[2]) + 0.35, b[2]], at(x, 0.45, -0.12), 0.03, '#9aa1a4', 3); } } B.engel.push([x0, zm, x1, zm, 1.9]); } }
  B.telCit(PANEL_CIT, 2); for (const [P, h] of [[KONTEYNER, 2.7], [TRAFO, 2.8]]) { const y = Math.max(...P.map((p) => B.Y(...p))) + 0.12, c = P.reduce((t, p) => [t[0] + p[0] / 4, t[1] + p[1] / 4], [0, 0]); B.prizma(P, y - 0.9, y, '#aca598', { ust: null }); B.prizma(P, y, y + h, '#eceeec', { ust: '#f1f2f0' }); const F = B.yuz(P[0], P[1], c); B.resim(F, F.L * 0.2, F.L * 0.45, y + 0.9, y + 1.8, 0.03, 'izgara'); B.levha(F, F.L * 0.6, F.L * 0.82, y + 0.05, y + 2.1, 0.03, '#b9c1c2'); }

  // ================= lojman tarafı =================
  for (const b of LOJMAN) { const { D, Y0 } = b, P = dik(D, 13.4, 23.2, 22.4, 26.3), c = D(18.3, 24), y = Math.min(...P.map((p) => L.Y(...p))) - 0.6; L.prizma(P, y, Y0, '#a9a196', { ust: null }); const G3 = [[0, 1], [1, 2], [2, 3], [3, 0]].slice(1).map(([i, j]) => L.yuz(P[i], P[j], c)); for (const F of G3) L.levha(F, 0, F.L, Y0, Y0 + 3.05, 0, b.renk); const Q = dik(D, 13.2, 23.4, 22.4, 26.6), F = G3[1]; L.prizma(Q, Y0 + 3.05, Y0 + 3.3, '#e4ddd0', { ust: '#d6ccba', alt: '#d6d0c4' }); // önde tek katlı, düz damlı giriş
    for (const s of [1.6, F.L - 1.6]) L.resim(F, s - 0.75, s + 0.75, Y0 + 0.95, Y0 + 2.35, 0.03, 'pencere'); L.resim(F, F.L / 2 - 1.1, F.L / 2 + 1.1, Y0, Y0 + 2.6, 0.04, 'kapi'); L.sahanlik(F, F.L / 2 - 1.7, F.L / 2 + 1.7, 0, 1, Y0 - 0.03); L.merdiven(F, F.L / 2 - 1.4, F.L / 2 + 1.4, Y0 - 0.03, 1, { yan: false }); }
  for (const b of KUCUK) { const F = L.yuz(b.D(SAC, 11.2 - SAC), b.D(20 - SAC, 11.2 - SAC), b.D(10, 4)); giris(L, F, F.L / 2, b.Y0, { yari: 1.5, derin: 1.4, sacak: 1.3, en: 1.6, mer: true }); }
  { const { D, Y0 } = RESMI, F = L.yuz(D(10.55, 24.5), D(10.55, 33.5), D(18, 29)), E = L.yuz(D(27.45, 26), D(27.45, 33), D(18, 29)), S = L.yuz(D(13.7, 58.95), D(21.2, 58.95), D(18, 50)); // batıda derin saçaklı ana giriş, doğuda ve güneyde küçük kapı
    L.kutu(F, 0, F.L, Y0 + 3.2, Y0 + 3.75, 0, 5.8, '#eadfd2', { alt: true, ustRenk: '#d9d2c5' }); L.sahanlik(F, 0, F.L, 0, 5.4, Y0 - 0.03); L.merdiven(F, 0.6, F.L - 0.6, Y0 - 0.03, 5.4); for (const s of [0.5, F.L / 3, (F.L * 2) / 3, F.L - 0.5]) { L.kutu(F, s - 0.2, s + 0.2, Y0 - 0.05, Y0 + 3.2, 4.7, 5.1, '#e6dccf', { arka: true, ust: false }); const p = F(s, 0, 4.9); L.engel.push([p[0], p[2], p[0] + 0.01, p[2], 0.25]); } for (const s of [F.L / 2 - 1.4, F.L / 2 + 1.4]) L.resim(F, s - 1.2, s + 1.2, Y0, Y0 + 2.8, 0.04, 'kapi');
    giris(L, E, E.L / 2, Y0, { yari: 2.4, derin: 2.4, sacak: 2 }); giris(L, S, S.L / 2, Y0, { yari: 2.4, derin: 1.6, sacak: 1.4 }); }
  L.ser(RESMI_AVLU, BET); L.ser(RESMI_SAHA, SAHA, 0.05); L.ser(RESMI_YOL, BET, 0.01); L.duvar(RESMI_DUVAR, 1.8, 0.28, '#d5cbb6', { paye: 7 });
  { const y = Math.max(...RESMI_KULUBE.map((p) => L.Y(...p))) + 0.1; L.prizma(RESMI_KULUBE, y - 0.8, y + 2.5, '#ebe0d2', { ust: null }); L.prizma(RESMI_KULUBE.map(([x, z]) => [x + (x < 1599 ? -0.3 : 0.3), z + (z < -88 ? -0.3 : 0.3)]), y + 2.5, y + 2.72, '#9c3238', { alt: '#d6d0c4' }); L.resim(L.yuz(RESMI_KULUBE[0], RESMI_KULUBE[1], [1599.6, -88]), 1.25, 2.75, y + 0.8, y + 2.15, 0.03, 'pencere'); }
}

// ================= grup: istasyon =================
function istasyonCiz(B) {
  const { mobil } = B, { D, en, boy, alt, ust } = SUN; B.ser(IST_AVLU, '#c2b79f'); B.ser(IST_ASFALT, '#8c9087', 0.02);
  const kot = dik(D, 0, en, 0, boy).map((p) => B.Y(...p)), Y0 = Math.max(...kot), c = D(en / 2, boy / 2), K = dik(D, 0, en, 0, boy), at = (u, v, y) => { const [x, z] = D(u, v); return [x, y, z]; };
  // sundurma: sarı alın, üstünde ince ak çizgi, altı beyaz tavan ve lambalar; dam altı parça (biri saydam yeşilimsi, biri gri)
  K.forEach((p, i) => { const F = B.yuz(p, K[(i + 1) % 4], c); B.A.cok(B.dort(F, 0, F.L, Y0 + alt, Y0 + ust - 0.14, 0), '#e4bb17', F.n, DUZ_UV); B.levha(F, 0, F.L, Y0 + ust - 0.14, Y0 + ust, 0, '#f1ecd2'); }); B.G.cok(K.map(([x, z]) => [x, Y0 + alt, z]), '#e9e8e2', ALT);
  { const v = [0, 4.9, 8.1, 12.2, 16.2, 20.4, boy], r = ['#a9c0b6', '#6fa39a', '#b3c4c0', '#6fa39a', '#c0c2bd', '#74a8a0']; for (let i = 0; i < 6; i++) B.A.cok([at(0.12, v[i], Y0 + ust - 0.1), at(en - 0.12, v[i], Y0 + ust - 0.1), at(en - 0.12, v[i + 1], Y0 + ust - 0.1), at(0.12, v[i + 1], Y0 + ust - 0.1)], r[i], UST, [[0, sv('kenet', 0.1)], [en / 12.8, sv('kenet', 0.1)], [en / 12.8, sv('kenet', 0.9)], [0, sv('kenet', 0.9)]]); }
  for (const v of [0.9, 8.4, 15.9, 23.3]) for (const u of [0.5, en - 0.5]) { const [x, z] = D(u, v), y = B.Y(x, z); B.prizma(dik(D, u - 0.16, u + 0.16, v - 0.16, v + 0.16), y - 0.4, Y0 + alt, '#eceeec', { ust: null }); B.prizma(dik(D, u - 0.24, u + 0.24, v - 0.24, v + 0.24), y - 0.4, y + 0.55, '#d8b32a'); B.engel.push([x, z, x + 0.01, z, 0.26]); }
  for (const v of [4.5, 12, 19.6]) for (const u of [2.4, en - 2.4]) { B.A.cok([at(u - 0.6, v - 0.3, Y0 + alt - 0.02), at(u + 0.6, v - 0.3, Y0 + alt - 0.02), at(u + 0.6, v + 0.3, Y0 + alt - 0.02), at(u - 0.6, v + 0.3, Y0 + alt - 0.02)], '#ffffff', ALT, LAMBA_UV); B.lamba.push(at(u, v, Y0 + alt - 0.1)); }
  // pompa adaları (yeri tahmin): beton ada, iki yüzlü pompa, uçta koruma demiri
  for (const v of [12, 19.4]) { const u = en / 2, y = Math.max(B.Y(...D(u, v - 1.9)), B.Y(...D(u, v + 1.9))) + 0.24; B.prizma(dik(D, u - 0.55, u + 0.55, v - 1.9, v + 1.9), y - 0.7, y, '#cfcabd', { ust: '#d8d4c8' }); const P = dik(D, u - 0.28, u + 0.28, v - 0.55, v + 0.55), pc = D(u, v); P.forEach((p, i) => { const F = B.yuz(p, P[(i + 1) % 4], pc); if (i % 2) B.resim(F, 0, F.L, y, y + 1.85, 0, 'pompa'); else B.levha(F, 0, F.L, y, y + 1.85, 0, '#dcdedb'); }); B.G.cok(P.map(([x, z]) => [x, y + 1.85, z]), '#d8b32a', UST);
    for (const s of [-1.6, 1.6]) { const a = D(u - 0.35, v + s), b = D(u + 0.35, v + s); B.boru([a[0], y, a[1]], [a[0], y + 0.8, a[1]], 0.045, '#d8b32a', 4); B.boru([b[0], y, b[1]], [b[0], y + 0.8, b[1]], 0.045, '#d8b32a', 4); B.boru([a[0], y + 0.8, a[1]], [b[0], y + 0.8, b[1]], 0.045, '#d8b32a', 4); } const a = D(u, v - 1.7), b = D(u, v + 1.7); B.engel.push([...a, ...b, 0.5]);
    if (!mobil) for (const [s, t] of [[1, 0.2], [-1, -0.2]]) { const p = (o, h, q) => at(u + s * o, v + q, y + h); B.boru(p(0.3, 1.2, t), p(0.46, 0.7, t + 0.1), 0.018, '#1d1f21', 4); B.boru(p(0.46, 0.7, t + 0.1), p(0.3, 0.42, t + 0.22), 0.018, '#1d1f21', 4); } }
  // ---- arkadaki L yapı: koyu yeşil-mavi kırma sac çatı, krem duvar, avluya bakan camlı yüzler ----
  { const y = Math.max(...L_YAPI.map((p) => B.Y(...p))) + 0.15, dip = Math.min(...L_YAPI.map((p) => B.Y(...p))) - 0.6, h = 3.3, W = cerceve(0, 0), KR = '#ddd8ca', DAM = '#2f625f'; const K1 = [271.7, 292.9, 45.8, 52.6], K2 = [283.6, 292.9, 45.8, 61.8];
    L_YAPI.forEach((p, i) => { const q = L_YAPI[(i + 1) % 6], m = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2], yon = [[0, 1], [-1, 0], [0, -1], [1, 0], [0, -1], [1, 0]][i], F = B.yuz(p, q, [m[0] + yon[0], m[1] + yon[1]]); B.levha(F, 0, F.L, dip, y, 0.04, '#a39c8f'); B.levha(F, 0, F.L, y, y + h, 0, KR); if (i === 3 || i === 4) { const n = Math.max(1, Math.round(F.L / 5.5)); for (let k = 0; k < n; k++) B.resim(F, (F.L * k) / n + 0.5, (F.L * (k + 1)) / n - 0.5, y + 0.1, y + 2.5, 0.04, 'cam'); if (!mobil) B.kutu(F, 0.2, F.L - 0.2, y + 2.6, y + 2.75, 0, 0.7, '#eceae2', { alt: true }); } if (i === 2) B.resim(F, F.L / 2 - 1.1, F.L / 2 + 1.1, y, y + 2.4, 0.04, 'kapi'); });
    cati(B, W, K1, y + h, [275.1, 49.2, 288.25, 49.2], 1.5, DAM, KR); cati(B, W, K2, y + h, [288.25, 49.2, 288.25, 57.1], 1.5, DAM, KR); }
  { const y = Math.max(...BARAKA.map((p) => B.Y(...p))) + 0.1; B.prizma(BARAKA, y - 0.8, y + 2.3, '#e6e2d8', { ust: null }); const [a, b, e, f] = BARAKA, k = 0.3; B.A.cok([[a[0] - k, y + 2.65, a[1] - 0.05], [b[0] + k, y + 2.65, b[1] - 0.05], [e[0] + k, y + 2.25, e[1] + k], [f[0] - k, y + 2.25, f[1] + k]], '#96504a', UST, [[0, sv('kenet', 0.9)], [0.35, sv('kenet', 0.9)], [0.35, sv('kenet', 0.1)], [0, sv('kenet', 0.1)]]); B.levha(B.yuz(e, f, [290, 63]), -k, 3.8 + k, y + 2.13, y + 2.25, k, '#7d443f'); B.resim(B.yuz(f, a, [290, 63]), 0.8, 2.4, y + 0.02, y + 2.05, 0.03, 'kapi'); }
  // ---- arkadaki istinat duvarı ve sarı pano (simge ve boş satırlar) ----
  B.duvar(ISTINAT, 1.6, 0.4, '#cfc5b0', { istinat: [275, 62] });
  { const [x, z] = PANO, y = B.Y(x, z), F = B.yuz([x - 0.25, z - 1.2], [x - 0.25, z + 1.2], [x, z]), G = B.yuz([x + 0.25, z - 1.2], [x + 0.25, z + 1.2], [x, z]); B.kutu(F, 0, 2.4, y - 0.4, y + 0.7, -0.5, 0, '#c9c3b5', { arka: true }); B.kutu(F, 0, 2.4, y + 0.7, y + 6, -0.5, 0, '#dcb21a', { on: false, alt: true }); for (const q of [F, G]) B.resim(q, 0, 2.4, y + 0.7, y + 6, 0, 'pano'); B.engel.push([x, z - 1.2, x, z + 1.2, 0.35]); }
}

// ================= kurulum =================
let YOLLAR = { [AD]: [], [AD_IST]: [] }; // kaplamanın yola yumuşak çıkması için (veri okur, kur kullanır)
const yolSec = (sehir, ad) => { const K = ALANLAR[ad].map((a) => a.k); return (sehir?.yollar ?? []).filter((y) => y.p?.length >= 4 && !y.k && y.s !== 'yaya').map((y) => { const p = Array.from({ length: y.p.length / 2 }, (_, i) => [y.p[i * 2], y.p[i * 2 + 1]]); return { g: y.g, p, k: kutusu(p) }; }).filter((y) => K.some((k) => y.k[0] < k[2] + 20 && y.k[2] > k[0] - 20 && y.k[1] < k[3] + 20 && y.k[3] > k[1] - 20)); };
function kurulum(ad, zemin, mobil, ciz, kume) {
  const grup = new THREE.Group(), M = malzemeler(mobil), K = kume.map(() => kurucu(zemin, mobil, YOLLAR[ad])); grup.name = ad; ciz(...K); let ucgen = 0;
  const ekle = (o, m, n, golge) => { if (!o.k) return; const a = o.ag(m, `${ad}_${n}`, golge && !mobil); if (m === M.tel) a.renderOrder = 2; grup.add(a); ucgen += o.i.length / 3; };
  // telefonda iki kümenin zemini tek ağ: çizim azalsın
  const birlestir = (L) => { const o = L[0]; for (const q of L.slice(1)) { for (const k of ['p', 'n', 'c', 'u']) for (const v of q[k]) o[k].push(v); for (const v of q.i) o.i.push(v + o.k); o.k += q.k; } return [o]; }; (mobil ? birlestir(K.map((B) => B.Z)) : K.map((B) => B.Z)).forEach((o, i) => ekle(o, M.zemin, 'zemin' + (i ? i + 1 : ''), false));
  K.forEach((B, i) => { ekle(B.G, M.yapi, 'yapi' + (i ? i + 1 : ''), true); ekle(B.A, M.atlas, 'atlas' + (i ? i + 1 : ''), true); ekle(B.T, M.tel, 'tel', false); });
  grup.userData.lambalar = K.flatMap((B) => B.lamba.map((p) => p.map(bir))); grup.updateMatrixWorld(true); grup.traverse((o) => { o.matrixAutoUpdate = false; });
  // ---- çarpışma ve yürünen yüzey ----
  const engel = K.flatMap((B) => B.engel), yuru = K.flatMap((B) => B.yuru), KT = ALANLAR[ad].map(({ k }) => [k[0] - 8, k[1] - 8, k[2] + 8, k[3] + 8]), icte = (x, z) => KT.some((k) => x > k[0] && x < k[2] && z > k[1] && z < k[3]), H = 8, kova = new Map();
  engel.forEach(([a, b, c, d, r], i) => { for (let p = Math.floor((Math.min(a, c) - r - 0.2) / H); p <= Math.floor((Math.max(a, c) + r + 0.2) / H); p++) for (let q = Math.floor((Math.min(b, d) - r - 0.2) / H); q <= Math.floor((Math.max(b, d) + r + 0.2) / H); q++) { const k = p * 65536 + q; if (!kova.has(k)) kova.set(k, []); kova.get(k).push(i); } });
  const yuruY = (x, z) => { let en = null; for (const f of yuru) { const y = f(x, z); if (y !== null && (en === null || y > en)) en = y; } return en; }, eskiY = zemin.yuzeyY, eskiE = zemin.engelMi;
  if (eskiY) zemin.yuzeyY = (x, z, ...k) => { const e = eskiY.call(zemin, x, z, ...k); if (!icte(x, z)) return e; const y = yuruY(x, z); return y === null ? e : Math.max(e, y); };
  zemin.engelMi = (x, z, ...k) => { if (icte(x, z)) for (const i of kova.get(Math.floor(x / H) * 65536 + Math.floor(z / H)) ?? []) { const [a, b, c, d, r] = engel[i], dx = c - a, dz = d - b, t = kis(((x - a) * dx + (z - b) * dz) / (dx * dx + dz * dz || 1)); if (Math.hypot(a + dx * t - x, b + dz * t - z) < r + 0.1) return true; } return eskiE ? eskiE.call(zemin, x, z, ...k) : false; };
  cizilendeYuru(zemin, { traverse: (f) => grup.children.filter((o) => o.name.includes('_zemin')).forEach(f), updateMatrixWorld() {} }, KT); cizilendeYuru(zemin, grup, K.flatMap((B) => B.basamak)); // avlu döşemesi ve basamaklar
  const geceAyarla = (g = 0) => { M.atlas.emissiveIntensity = Math.round(g * 20) / 22; }; geceAyarla(0);
  return { grup, geceAyarla, engel, yuruY, sayi: { cizim: grup.children.length, ucgen: Math.round(ucgen), lamba: grup.userData.lambalar.length } };
}
export const doguKur = (zemin, { mobil = false } = {}) => kurulum(AD, zemin, mobil, doguCiz, [0, 1]);
export const istasyonKur = (zemin, { mobil = false } = {}) => kurulum(AD_IST, zemin, mobil, istasyonCiz, [0]);
export const DOGU = { yer: DOGU_YER, veri: (sehir) => { const n = doguVeri(sehir); if (n) YOLLAR[AD] = yolSec(sehir, AD); return n; }, bos: doguBos, kur: doguKur };
export const ISTASYON = { yer: ISTASYON_YER, veri: (sehir) => { const n = istasyonVeri(sehir); if (n) YOLLAR[AD_IST] = yolSec(sehir, AD_IST); return n; }, bos: istasyonBos, kur: istasyonKur };
// denetim betiği (araclar/taslicay-dogu-dene.mjs)
export const DOGU_OLCU = { AD, AD_IST, BINALAR, TABAN, ALANLAR, SIRA, PANEL, PANEL_CIT, SUN, L_YAPI, OKUL_PARSEL, OKUL_AVLU, OKUL_SAHA, RESMI_DUVAR, icinde };
