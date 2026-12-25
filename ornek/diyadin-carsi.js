// Diyadin çarşısı: Ağrı yolundan doğuya giden taş döşeli yürüme sokağı (x −43…286, araya x≈131'de asfalt sokak girer) ve çarşının tabelaları.
// Kaynak: uydu (sokağın boyu, eni, uzun saksı bölmelerinin ve şemsiyelerin yeri) ve Harun'un 2026 çarşı videoları (altıgen parke, krem şerit ve bantlar, iki kollu direk, halka banklı
// saksı, kare ağaç yeri, yağmur oluğu, banklar, çöp kutuları, kavşaktaki tezgâh ve kulübe, renkli binalar): hangi saniyede ne var ciktilar/ilce-video/diyadin/VIDEO-NOTLARI.md. Hiçbir kare oyunda yok.
// Videoda görülen kesim x 28…125 ve 145…187. Tahmin: bunun dışındaki direk, bank ve halka saksıların yeri; x > 187 şemsiyelerin altında ne olduğu; dükkânların çoğunun iş kolu; ağaç boyları;
// sokağın en batısının (x < 28) da arabaya kapalı olduğu (uyduda saksılar yolun ortasında duruyor). Tabelalar genel iş kolu; gerçek işletme adı yok.
//   s: eksen boyunca batıdan doğuya metre. v: eksenin güneyine metre (− kuzey).
//   carsiVeri(sehir): dunyaKur'dan önce, bir kez. Sokağı 'yaya' yapar, yan sokakları döşemenin kenarında keser, ağaçları ekler, dükkân tabelalarını bu modüle alır.
//   carsiKur(zemin, { mobil }) → { grup, geceAyarla, engel, sayi }.  carsiBos(x, z): döşemenin içi (ot, kaya, ağaç konmaz).
import * as THREE from './lib/three.module.js';
import { AYAR, binaDizini } from './sahne.js';
import { Orgu, yuzey } from './makine-orgu.js';
import { caddeTabelalari } from './cadde-tabela.js';
import { dukkanOnuKur } from './sokak-esya.js';
import { varsayilanTanim } from './bina.js';
import { kapiOnunde } from './merkez-cephe.js';
import { sabitAracEkle } from './arac-engel.js';
import { tuval, dokuYap } from './stadyum.js';

export const CARSI_YER = { ad: 'Diyadin çarşısı', x: 120, z: 12, r: 190 };
// ---------------- eksen ve döşemenin kenarları ----------------
export const EKSEN = [[-48.3, 27.3], [-0.6, 25], [42, 23.1], [84, 20.9], [113, 20.1], [130.3, 16.9], [145, 12.9], [165, 12.1], [200, 8], [230, 2.8], [258, -5], [273, -8.9], [292, -11.9]];
const N = EKSEN.length, UZ = [0], BAS = -43.2, SON = 286.2;
for (let i = 1; i < N; i++) UZ.push(UZ[i - 1] + Math.hypot(EKSEN[i][0] - EKSEN[i - 1][0], EKSEN[i][1] - EKSEN[i - 1][1]));
const ara = (T, x) => { let i = 1; while (i < T.length - 1 && T[i][0] < x) i++; const [a, p] = T[i - 1], [b, q] = T[i]; return p + (q - p) * Math.min(1, Math.max(0, (x - a) / (b - a))); };
const sX = (x) => ara(EKSEN.map((q, i) => [q[0], UZ[i]]), x), YONU = EKSEN.map((_, i) => { const a = EKSEN[Math.max(0, i - 1)], b = EKSEN[Math.min(N - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; });
export function carsiNokta(s, v = 0) { // (s, v) → { x, z, tx, tz }; t doğuya
  let i = 1; while (i < N - 1 && UZ[i] < s) i++; const t = (s - UZ[i - 1]) / (UZ[i] - UZ[i - 1]), u = Math.min(1, Math.max(0, t)), [ax, az] = YONU[i - 1], [bx, bz] = YONU[i]; let tx = ax + (bx - ax) * u, tz = az + (bz - az) * u; const l = Math.hypot(tx, tz); tx /= l; tz /= l;
  return { x: EKSEN[i - 1][0] + (EKSEN[i][0] - EKSEN[i - 1][0]) * t - tz * v, z: EKSEN[i - 1][1] + (EKSEN[i][1] - EKSEN[i - 1][1]) * t + tx * v, tx, tz };
}
export function carsiSv(x, z) { // carsiNokta'nın tersi: yakın parçadan başlar, iki adımda yerine oturur
  let d = Infinity, s = 0; for (let i = 1; i < N; i++) { const [ax, az] = EKSEN[i - 1], l = UZ[i] - UZ[i - 1], tx = (EKSEN[i][0] - ax) / l, tz = (EKSEN[i][1] - az) / l, t = Math.max(0, Math.min(l, (x - ax) * tx + (z - az) * tz)), q = Math.hypot(x - ax - tx * t, z - az - tz * t); if (q < d) { d = q; s = UZ[i - 1] + t; } }
  let v = 0; for (let k = 0; k < 4; k++) { const q = carsiNokta(s), dx = x - q.x, dz = z - q.z; v = dz * q.tx - dx * q.tz; const h = dx * q.tx + dz * q.tz; if (Math.abs(h) < 0.003) break; s = Math.min(UZ[N - 1], Math.max(0, s + h * 0.9)); }
  return [s, v];
}
// Döşemenin kuzey ve güney kenarı [eksendeki x, eksenden uzaklık]: dükkân cepheleri (mahalle verisinden ölçüldü), aralarında düz geçer
const KUZEY = [[-48, 4.8], [-38, 4.9], [-36, 5.35], [-27, 5.2], [-20, 4.9], [-17, 5.9], [-5, 5.5], [6, 5.2], [17.6, 5], [18, 14.4], [28.2, 14.1], [28.6, 5], [36, 5], [47.5, 4.9], [48, 5.4], [57, 4.8], [65.5, 4.8], [67, 5.1], [81, 5], [87.4, 4.8], [106.8, 4.8], [107.4, 5.6], [116, 5.6], [118, 5.1], [121, 4.6], [126, 4.9], [134, 6.4], [138, 5.7], [142, 5], [144, 4.9], [153, 4.9], [157, 5.2], [169, 5.5], [175, 5.3], [183, 5.6], [184.5, 5.3], [192, 6], [205.4, 6.9], [207, 7.3], [218, 7.4], [230, 7], [236, 6.2], [244, 5.1], [250, 4.7], [258, 5.3], [264, 5.1], [273, 4.8], [274.4, 5.8], [282, 5], [283.5, 6], [292, 6]];
const GUNEY = [[-48, 8.2], [-42, 8.3], [-34.5, 8.1], [-33, 7.4], [-16, 8], [-6, 7.6], [5, 6.2], [8, 5.7], [13, 5.3], [18, 4.9], [23, 5.1], [27, 5.3], [32, 5.3], [38, 5.6], [45, 6.2], [54, 6.8], [60, 7], [80, 6.5], [87, 5.6], [92, 5.8], [104, 6], [115, 5.9], [117, 6.2], [122.5, 7.1], [128, 7.5], [136, 13], [148, 13.6], [165, 12], [168, 11.4], [176, 10.8], [184, 11.1], [188, 11.4], [193, 11.5], [197, 12.4], [200.6, 11.8], [203, 10.9], [214, 10.8], [217.5, 11], [219, 10.4], [221, 10.2], [228, 9.8], [240, 10.1], [255, 10.5], [266, 10.2], [274, 10.4], [282, 10.2], [292, 9]];
// Asfalt sokak (x≈131) ve kaldırımı: döşeme bu iki çizgide [z, x] durur
// (yolun kenarından 1,76 m: kaldırımın dış kenarı 1,8 m; açık kalırsa arada 0,6 m'lik hendek olur)
const KAV_B = [[0, 123.05], [8, 123.9], [14, 124.75], [17, 124.82], [18.5, 125.06], [20, 125.76], [25, 128.4], [31, 131.67], [40, 136.96]], KAV_D = [[0, 132.85], [8, 134.05], [14, 135.2], [17, 136.66], [20, 138.24], [25, 141.02], [31, 144.45], [40, 149.8]];
// [yola bakan yüz: +1 doğuda, −1 batıda, dört köşe (kuzeybatı, kuzeydoğu, güneydoğu, güneybatı)]
const YAMA = [[-1, [132.6, 10.35], [134.8, 10.35], [135.1, 13.3], [133, 13.3]], [1, [125, 11.5], [126.68, 11.5], [126.86, 13.35], [125, 13.35]], [1, [124.8, 13.3], [126.86, 13.3], [126.3, 14.05], [124.8, 14.2]]];
const kenarN = (s) => ara(KUZEY, xS(s)), kenarS = (s) => ara(GUNEY, xS(s)), xS = (s) => ara(UZ.map((u, i) => [u, EKSEN[i][0]]), s);
const parcada = (x, z) => (x < BAS || x > SON ? -1 : x < ara(KAV_B, z) ? 0 : x > ara(KAV_D, z) ? 1 : -1);
const kutuda = (x, z) => x > BAS - 1 && x < SON + 1 && z > -20 && z < 38;
const doseli = (x, z, pay = 0) => { if (!kutuda(x, z) || parcada(x, z) < 0) return null; const [s, v] = carsiSv(x, z); return v > -kenarN(s) - pay && v < kenarS(s) + pay ? [s, v] : null; }; // pay: çizilen döşeme kenarı 25 cm aşar
export const carsiBos = (x, z) => !!doseli(x, z);
// Güney dükkânlarının önü sokakla aynı kotta; arada beton yağmur oluğu var (güney kenarından OLUK m içeride). Döşemenin deseni gölgelendiricide (dosemeGolgelendirici).
export const KAL_Y = 0; const OLUK = 2.15;

// ---------------- yerleşim (dünya konumu; uydudan) ----------------
// Uzun bölmeler: alçak beton bordür, çim, çalı [x0, z0, x1, z1]; ağaçlar [x, boy]
export const SAKSI = [[-39.3, 26.9, -34, 26.6], [-15.6, 27, -8, 26.8], [16, 24.3, 28.5, 23.8], [88.6, 20.4, 93.4, 20.3], [160.5, 15.8, 169.6, 14.7], [172.5, 14.2, 180, 13], [189, 11.7, 197.5, 10.8], [201.7, 9.6, 214.2, 8.3], [217.6, 7.1, 225, 5.8], [234.5, 2.9, 244, 1.3], [246.4, 0.4, 256.6, -1.8], [260, -2.9, 272.6, -6]];
const SEN = 0.62; // bölmenin yarı eni
// Direk, saksı ve ağaçların dizildiği hat (eksenden uzaklık): batı parçasında iki krem şeridin ortası, doğuda uydudaki bölmelerin çizgisi
const HAT = [[-44, -0.3], [128, -0.3], [136, 3.2], [160, 3.4], [180, 3], [189, 2.5], [290, 2.5]];
const hatZ = (x) => { const q = SAKSI.find((k) => x >= k[0] && x <= k[2]); return q ? q[1] + ((q[3] - q[1]) * (x - q[0])) / (q[2] - q[0]) : carsiNokta(sX(x), ara(HAT, x)).z; };
export const DIREK = [-25.6, -5.5, 12.4, 29.6, 42.6, 61, 76.6, 94.8, 113.6, 146.6, 159.4, 182, 199.6, 215.9, 232.6, 245.2, 258.3, 273.7];
export const HALKA = [[54.6, 'agac', 4.6], [70.5, 'mor'], [85.6, 'agac', 5.8], [104.6, 'kuru'], [171.05, 'cim'], [186, 'agac', 5]]; // halka banklı yuvarlak saksı: [x, içindeki, (ağaç boyu)]
export const KARE = [[65.2, 6.3], [81.4, 0]]; // kare ağaç yeri: [x, ağaç boyu]
const AGAC = [[-37.8, 4.6], [-11, 5], [19, 5.2], [26, 4.8], [91.4, 5.6], [167.6, 4.8], [175.4, 5.8], [191.5, 5.4], [195.6, 4.9], [204, 5.6], [208.6, 5.9], [212.6, 5.2], [220.2, 5.3], [236.8, 5.7], [240.4, 5.9], [249, 5.6], [254.2, 5.1], [263, 5.4], [269.4, 5.6], ...HALKA.filter((q) => q[2]).map((q) => [q[0], q[2]]), ...KARE.filter((q) => q[1])];
const B = '#ece7dd', PB = '#ead0c8', PE = '#ee8d95', MA = '#416f9f', KI = '#c84c46';
// Şemsiyeler (uydu; videoda artık olmayanlar çıktı): [x, z, renk, altındaki]
export const SEMSIYE = [[-23, 26.6, PB, 'cay'], [-19, 27.6, PB, 'cay'], [146.2, 21.2, B, 'tezgah'], [209.3, 2.5, PB, 'tezgah'], [222.9, -0.5, PB, 'cay'], [227.4, -1.3, B, 'cay'], [234.8, -1.9, B, 'tezgah'], [227.6, 6.8, PE, 'cay'], [231.6, 6.2, PE, 'cay'], [275, -12.6, PB, 'tezgah'], [279.2, -12.9, PB, 'tezgah'], [276.6, -6, MA, 'tezgah'], [280.6, -6.6, MA, 'tezgah'], [281, -2.4, KI, 'tezgah']];
// [tür, x, z, (ek dönüş), (ayar)]: önü sokağın ortasına bakar; z yoksa eşya hattında, sokak boyunca
export const ESYA = [
  ...DIREK.map((x) => ['direk', x]), ...HALKA.map(([x, ne]) => ['halka', x, undefined, 0, ne]), ...[24.6, 210.8, 242.4].map((x) => ['uzun', x]), ['uzun', 122.2, 22.9], ['kapali', 155.2],
  ['manav', 125.2, 23.8], ['kulube', 139.9, 14.8], ['araba', 232.8, 2.9, 0.15, 1], ['araba', 185.6, 15.2, -0.1, 2], ['araba', 12.6, 26.6, 0.1, 0],
  ['bank', 76.6, 19.9, Math.PI], ['bank', 94.8, 19.2, Math.PI], ['bank', 113.6, 18.7, Math.PI], ['bank', 113.6, 20.7, Math.PI], ['bank', 42.6, 21.7, Math.PI], ['bank', 177.2, 12.2, 0, 1], ['bank', 165.6, 14, 0, 1], ['bank', 247.6, 2.6], ['bank', 262.5, -1], ['bank', 21, 25.8], ['bank', -5.6, 27.9],
  ['cop', 77.9, 21.7], ['cop', 96.2, 20.9], ['cop', 102.7, 21.2], ['cop', 44.1, 23.2], ['cop', 183.6, 12.9], ['cop', 246.6, 1.9], ['yesil', 175.2, 12.6], ['yesil', 62.4, 23], ['yesil', 201, 11.8],
  ['tabure', 246, 4.7, 0.4], ['tabure', 246.9, 4.6, -0.2], ['tabure', 192.6, 17.4, 0.3], ['tabure', 193.4, 17.1, 1.1], ['tabure', 71.4, 25.4, 0.5],
  ['kovalar', 228.4, 11.9], ['kovalar', 177, 20.2], ['levha', 246.8, 6.2, 0.4], ['levha', 104, 24.8, -0.3], ['bisiklet', 63.4, 25.6, 1.3], ...[[54.5, 17.9], [148.7, 8.4], [206.8, 17.1], [242, 8.5]].map(([x, z]) => ['kasalar', x, z]),
];

// ---------------- videodan tanınan binalar ----------------
// Kat ve renk 2026 videolarından; yer uydudan (dam sırası ve aralarındaki geçit). Yalnız dört yön: K kuzey, G güney, B batı, D doğu.
// [içindeki nokta, { kat, cephe, on: dükkânlı yüz, sagir: penceresiz yüz, bol: iki yapıya ayır, … }]; öbür alanlar bina.js tanımı
const BEJ = '#cdbfa4', KOYU = '#5d3a34';
export const BINA = [
  [[48.6, 34], { kat: 4, cephe: '#aa9d55', on: 'K', sagir: 'B', sagirRenk: '#8f8c86', catiRenk: '#8e2f2e', tabelaRenk: '#b3222a', dukkanlar: ['ECZANE'], balkon: false, pAralik: 3.2 }], // zeytin sarısı
  [[35, 33], { kat: 2, on: 'K', dukkanlar: ['ZÜCCACİYE', 'GİYİM'] }],
  [[70, 34], { bol: [[59, 28.8, 66.6, 28.25, 67.6, 41.5, 61.7, 42.3], [66.6, 28.25, 79.6, 27.3, 79.7, 39.8, 67.6, 41.5]] }],
  [[63, 34], { kat: 3, cephe: '#e3e0d8', on: 'K', cati: 'kirma', catiRenk: KOYU, dukkanlar: ['TEKSTİL'] }], [[73, 34], { kat: 2, cephe: '#c9b089', on: 'K', cati: 'kirma', catiRenk: KOYU, dukkanlar: ['FOTOĞRAF', 'OTEL'] }],
  [[90, 30], { kat: 2, cephe: '#bda27b', on: 'K', balkon: false, catiRenk: KOYU, dukkanlar: ['TERZİ'] }],
  [[108, 28], { bol: [[93.4, 26.1, 123.4, 25.6, 123.4, 30.1, 118.4, 30.6, 117.6, 35.6, 104.4, 40.1, 104.4, 36.2, 93.4, 34.8], [93.4, 34.8, 104.4, 36.2, 104.1, 63.6, 87.9, 63.5, 87.5, 36.1]] }],
  [[108, 28], { kat: 1, cephe: BEJ, on: 'K', cati: 'besik', tasma: 1, silme: false, dYuk: 3.4 }],
  [[112, 7], { kat: 5, cephe: '#e39c58', on: 'G', cati: 'kirma', catiRenk: KOYU, balkon: true, bAralik: 3, korkuluk: '#a9cbb4' }], // turuncu
  [[123, 11], { cephe: '#a86c4c' }], [[122.5, 4], { cephe: '#a86c4c' }],
  [[138, -3], { kat: 5, cephe: '#66a99f', on: 'G', cati: 'duz', balkon: true, bAralik: 3, korkuluk: '#5b978e' }], // camgöbeği
  [[150, 0], { kat: 5, cephe: '#c9a792', on: 'G', cati: 'duz', sagir: 'D', sagirRenk: '#8d877f', balkon: true, bAralik: 2, korkuluk: '#bb9a86' }],
  [[159, 1], { dukkanlar: ['KIRTASİYE'] }], [[152, 30], { kat: 2, cephe: '#8db4cb', on: 'KB', cati: 'duz', silme: true, silmeRenk: '#e2e8ea', pEn: 1.7, pBoy: 1.5, pAralik: 2.1, balkon: false }], // mavi-beyaz
  // eski tanıtım filmine bakıp verilmiş renkler: aynı yapılar yukarıda asıl yerinde, burada uydudaki gibi soluk kalır
  [[260, -20], { cephe: '#c9c3b5', korkuluk: '#bdb7a9' }], [[269, -19], { cephe: '#d3cab6' }], [[210, 26], { cephe: BEJ, korkuluk: '#c0b297' }],
];
// oyunun renk ayarı doygunluğu ~1,6 katına çıkarıyor (cd-v2 görüntüsünden ölçüldü): videodaki renk görünsün diye boya o kadar soluk verilir
const soluk = (h) => { const c = new THREE.Color(h), l = 0.2126 * c.r + 0.7152 * c.g + 0.0722 * c.b, f = (v) => l + (v - l) / 1.6; return '#' + c.setRGB(f(c.r), f(c.g), f(c.b)).getHexString(); };
const kapsar = (p, x, z) => { let ic = false; for (let i = 0, j = p.length - 2; i < p.length; j = i, i += 2) if (p[i + 1] > z !== p[j + 1] > z && x < ((p[j] - p[i]) * (z - p[i + 1])) / (p[j + 1] - p[i + 1]) + p[i]) ic = !ic; return ic; };
const yuzler = (p, yon) => { let A = 0; const n = p.length / 2, L = []; for (let i = 0; i < n; i++) { const j = (i + 1) % n; A += p[i * 2] * p[j * 2 + 1] - p[j * 2] * p[i * 2 + 1]; } for (let i = 0; i < n; i++) { const j = (i + 1) % n, dx = p[j * 2] - p[i * 2], dz = p[j * 2 + 1] - p[i * 2 + 1], l = Math.hypot(dx, dz), k = A > 0 ? 1 : -1, nx = (dz / l) * k, nz = (-dx / l) * k; if (l > 2.5 && [...yon].some((q) => ({ K: -nz, G: nz, D: nx, B: -nx })[q] > 0.75)) L.push(i); } return L; };
function binaDuzelt(sehir) { let n = 0; for (const [[x, z], { bol, on, sagir, ...ayar }] of BINA) { const i = (sehir.binalar ?? []).findIndex((b) => Array.isArray(b.p) && typeof b.p[0] === 'number' && b.ek && kapsar(b.p, x, z)); if (i < 0) continue; const b = sehir.binalar[i]; n++;
  if (bol) { sehir.binalar.splice(i, 1, ...bol.map((p, k) => ({ ...b, id: b.id + (k ? 'b' : ''), p, ek: { ...b.ek } }))); continue; }
  Object.assign(b.ek, ayar); for (const k of ['cephe', 'korkuluk']) if (ayar[k]) b.ek[k] = soluk(ayar[k]); if (ayar.cephe) b.ek.zemin = '#' + new THREE.Color(b.ek.cephe).multiplyScalar(0.8).getHexString(); if (ayar.kat) { b.kat = ayar.kat; b.ek.tur = 'apartman'; b.ek.filiz = false; } if (sagir) b.ek.sagir = yuzler(b.p, sagir);
  if (on) { b.dukkan = true; Object.assign(b.ek, { dukkan: true, onYuz: yuzler(b.p, on), caddeTabela: 1, levha: -1, tabelaRenk: b.ek.tabelaRenk ?? '#3a3b3d' }); } } return n; }

// ---------------- veri ----------------
// Yürüme sokağındaki dükkânlar (genel iş kolu; sıra tahmin, videoda sokağın güneyinde bir kasap var)
const IS = ['KASAP', 'BERBER', 'LOKANTA', 'MANAV', 'GİYİM', 'ÇAY EVİ', 'ZÜCCACİYE', 'KURUYEMİŞ', 'AYAKKABI', 'MARKET', 'TELEFON', 'TERZİ', 'FIRIN', 'TEKSTİL', 'NALBUR', 'ÇOCUK GİYİM', 'KUYUMCU', 'HALI · PERDE', 'KIRTASİYE', 'TAVUK DÖNER', 'TOPTAN GIDA', 'ECZANE'];
let AGIZ = []; // araba yolunun döşemede bittiği yerler: [x, z, enine yön, yolun eni]
let DUKKAN = null; // carsiVeri'nin topladığı dükkânlı binalar ve çevredeki evlerin dizini
const ONU = { MARKET: 616, 'TOPTAN GIDA': 616, NALBUR: 960, BOYA: 960, 'HALI · PERDE': 960, FIRIN: 1120 }; // sokak-esya.js'teki dükkân önü eşyalarının üçgeni
const cift = (y) => (Array.isArray(y.n) ? y.n : Array.from({ length: (y.p?.length ?? 0) / 2 }, (_, i) => [y.p[i * 2], y.p[i * 2 + 1]])), yaz = (y, P) => (Array.isArray(y.n) ? { ...y, n: P } : { ...y, p: P.flatMap(([x, z]) => [Math.round(x * 100) / 100, Math.round(z * 100) / 100]) });
const kirp = (Q) => { let L = Q, d = 0; for (let u = 0; u < 2; u++) { if (L.length > 1 && carsiBos(...L[0])) { let j = 0; while (j < L.length - 1 && carsiBos(...L[j + 1])) j++; if (j >= L.length - 1) return null; const [a, b] = [L[j], L[j + 1]], l = Math.hypot(b[0] - a[0], b[1] - a[1]); let t = 0; while (t < l && carsiBos(a[0] + ((b[0] - a[0]) * t) / l, a[1] + ((b[1] - a[1]) * t) / l)) t += 0.1; t = Math.min(l, t + 0.05); L = [[a[0] + ((b[0] - a[0]) * t) / l, a[1] + ((b[1] - a[1]) * t) / l], ...L.slice(j + 1)]; d = 1; } L = [...L].reverse(); } return d ? L : Q; }; // ucu döşemenin içinde kalan çizgi kenarda kesilir; bütünüyle içerideyse null
const agacYeri = ([x, boy]) => [x, hatZ(x), 1, boy];
export function carsiVeri(sehir) {
  if (!Array.isArray(sehir?.yollar) || sehir.diyadinCarsi) return 0; const k = sehir.yollar.findIndex((y) => { const P = cift(y); return P.length > 8 && [[165, 12.1], [-76, 31]].every(([x, z]) => P.some((q) => Math.hypot(q[0] - x, q[1] - z) < 5)); }); if (k < 0) return 0;
  binaDuzelt(sehir);
  // sokak: batı ucu (Ağrı yoluna) ve doğu ucu asfalt kalır; aradaki iki parça yaya yolu. Yaya yolunun ekseni saksı sırasının iki yanında yürüme payı bıraksın diye biraz güneyde
  let P = cift(sehir.yollar[k]); const Y = sehir.yollar[k]; if (P[0][0] > P.at(-1)[0]) P = [...P].reverse(); const hat = (x0, x1, v) => { const L = [], a = sX(x0), b = sX(x1), n = Math.round((b - a) / 7); for (let i = 0; i <= n; i++) { const q = carsiNokta(a + ((b - a) * i) / n, v); L.push([q.x, q.z]); } return L; };
  const bati = P.filter((q) => q[0] < -47), dogu = P.filter((q) => q[0] > 291), yaya = (L, g) => ({ ...yaz(Y, L), s: 'yaya', g, ...(Y.n ? { gen: g } : {}) });
  bati.push([BAS - 0.2, 27.05]); { const q = carsiNokta(sX(SON + 0.2)); dogu.unshift([q.x, q.z]); }
  sehir.yollar.splice(k, 1, yaz(Y, bati), yaya(hat(-38.5, 118, 0.5), 6.4), yaya(hat(142.5, 282, 2.6), 9.6), yaz(Y, dogu));
  // döşemenin içinde biten yan sokaklar döşemenin kenarında kesilir
  sehir.yollar.forEach((y, i) => { if (i >= k && i < k + 4) return; const Q = cift(y), L = kirp(Q); if (L && L !== Q) sehir.yollar[i] = yaz(y, L); });
  // sokağı kesen caddede eni değişen iki yol 21 derecelik dirsekte uç uca geliyor, dışında üçgen bir boşluk kalıyordu: ortak uç dirseğin 3,5 m gerisine alınır
  { const D = [130.33, 16.85], uc = (q) => Math.hypot(q[0] - D[0], q[1] - D[1]) < 0.5, L = []; sehir.yollar.forEach((y, i) => { let Q = cift(y); if (Q.length < 2 || !(uc(Q[0]) || uc(Q.at(-1)))) return; const ters = uc(Q.at(-1)); if (ters) Q = [...Q].reverse(); L.push({ y, i, Q, ters }); });
    const [A, B] = L.sort((a, b) => a.Q[1][1] - b.Q[1][1]); if (L.length === 2 && A.Q[1][1] < D[1] - 4 && B.Q[1][1] > D[1]) { const [x, z] = A.Q[1], l = Math.hypot(x - D[0], z - D[1]), N = [D[0] + ((x - D[0]) * 3.5) / l, D[1] + ((z - D[1]) * 3.5) / l], koy = (o, Q) => { sehir.yollar[o.i] = yaz(o.y, o.ters ? Q.reverse() : Q); }; koy(A, [N, ...A.Q.slice(1)]); koy(B, [N, ...B.Q]); } }
  // otomatik duvar taraması saksı sıralarını ve gölge çizgilerini de duvar sanmış: döşemenin üstünde duvar yok
  if (sehir.mahalleDuvar) sehir.mahalleDuvar = sehir.mahalleDuvar.flatMap((d) => { const p = d.p ?? d, Q = cift({ p }), L = kirp(Q); if (L === Q && !Q.some((q) => carsiBos(...q))) return [d]; if (!L || L.some((q) => carsiBos(...q)) || Math.hypot(L[0][0] - L.at(-1)[0], L[0][1] - L.at(-1)[1]) < 1.5) return []; const y = L.flat(); return [d.p ? { ...d, p: y } : y]; });
  if (sehir.mahalleAgac) sehir.mahalleAgac = sehir.mahalleAgac.filter((a) => !carsiBos(a[0], a[1])); if (sehir.otoparkArac) sehir.otoparkArac = sehir.otoparkArac.filter((a) => !carsiBos(a[0], a[1]));
  (sehir.mahalleAgac ??= []).push(...AGAC.map(agacYeri));
  // tabelalar: Diyadin'de orta refüj olmadığı için sokak.js cadde tabelası çizmez; dükkânlı binaların tabelası bu modülde (caddeTabela 0: iki kez çizilmesin)
  const yakin = (sehir.binalar ?? []).filter((b) => Array.isArray(b.p) && typeof b.p[0] === 'number' && Math.hypot(b.p[0] - 60, b.p[1]) < 700), L = []; let n = 0;
  for (const b of yakin) { const E = b.ek; if (!E?.caddeTabela || !E.dukkan || !Array.isArray(E.onYuz)) continue; const m = b.p.length / 2, [s, v] = carsiSv(b.p.reduce((t, q, i) => t + (i % 2 ? 0 : q), 0) / m, b.p.reduce((t, q, i) => t + (i % 2 ? q : 0), 0) / m); if (Math.abs(v) < 26 && !E.dukkanlar) { const i = Math.round(s / 6) * 5 + (v > 0 ? 0 : 3); E.dukkanlar = [0, 1, 2, 3].map((q) => IS[(i + q * 7) % IS.length]); } L.push({ ...varsayilanTanim(b), ...E, taban: b.p, ek: E }); E.caddeTabela = 0; E.tabelaVar = Math.hypot(b.p[0] - 40, b.p[1] + 10) < 270 ? 1 : 2; n++; }
  AGIZ = []; for (const y of sehir.yollar) { if (y.s === 'yaya') continue; const Q = cift(y), uz = (a) => (q) => Math.hypot(q[0] - a[0], q[1] - a[1]) > 0.3; for (const [a, b] of [[Q[0], Q.find(uz(Q[0]))], [Q.at(-1), Q.findLast(uz(Q.at(-1)))]]) { if (!b) continue; const l = Math.hypot(a[0] - b[0], a[1] - b[1]) || 1, tx = (a[0] - b[0]) / l, tz = (a[1] - b[1]) / l; if (carsiBos(a[0] + tx, a[1] + tz)) AGIZ.push([a[0] + tx * 0.75, a[1] + tz * 0.75, -tz, tx, y.g]); } }
  DUKKAN = { liste: L, dizin: binaDizini(yakin) }; sehir.diyadinCarsi = true; return n + 1;
}

// yalnız araclar/diyadin-studyo.mjs (VERI=carsiStudyoVeri): stüdyonun kaba evlerinde dükkân bilgisi yok, tabelalar görünsün diye parça dosyasından okunur
export async function carsiStudyoVeri(sehir) {
  const D = await (await fetch('/veri/diyadin/mahalle/carsi.json')).json(), S = { yollar: sehir.yollar, binalar: D.parcalar.flatMap((q) => q.binalar.map((b, i) => ({ id: `g-${q.id}-${i}`, p: b.p, kat: b.kat, dukkan: !!b.dukkan, ek: { ...b, p: undefined, mahalle: D.ad } }))) }; carsiVeri(S); sehir.yollar = S.yollar;
}

// ---------------- eşya çizimleri: +Z ön, taban y = 0 ----------------
const R = {}, r = (h) => (R[h] ??= yuzey(h, 0.6, 0, 0)), PI = Math.PI, DIK = [0, 0, 0, 0, 0, PI / 2], sf = { pah: 0 }, LACI = '#323a47', GRI = '#8b9094', AHSAP = '#8a6644', KUM = '#c8a468';
const rast = (t) => () => { t = (Math.imul(t, 1664525) + 1013904223) >>> 0; return t / 4294967296; };
const MEYVE = ['#c8372c', '#e08a24', '#4f8f35', '#d9b52f', '#7a2f52', '#a9c04a', '#b8462e'];
const kasa = (o, x, y, z, renk) => { o.kutu(r('#a98455'), 0.5, 0.16, 0.34, [x, y + 0.08, z], sf); o.kutu(r(renk), 0.44, 0.1, 0.28, [x, y + 0.17, z], { pah: 0, bic: (a, b, c) => (b > 0 ? [-a * 0.07, 0, -c * 0.05] : [0, 0, 0]) }); };
const tabure = (o, x, z, y = 0) => o.yer([x, 0, z, 0, y, 0], () => { o.kutu(r(KUM), 0.33, 0.05, 0.33, [0, 0.43, 0], sf); if (o.az) o.kutu(r('#a98a56'), 0.3, 0.4, 0.3, [0, 0.2, 0], sf); else { for (const [a, b] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) o.kutu(r(KUM), 0.055, 0.41, 0.055, [a * 0.145, 0.205, b * 0.145], { pah: 0, bic: (_, h) => (h < 0 ? [a * 0.02, 0, b * 0.02] : [0, 0, 0]) }); o.kutu(r('#b8955c'), 0.29, 0.07, 0.29, [0, 0.375, 0], sf); } });
const teker = (o, x, z, R0 = 0.3) => { const K = r('#232527'); if (o.az) { o.silindir(K, R0, 0.05, 12, [x, R0, z, 0, PI / 2, 0], sf); return; } o.torna(K, [[-0.025, R0 - 0.05], [-0.025, R0], [0.025, R0], [0.025, R0 - 0.05], [-0.025, R0 - 0.05]], 12, [x, R0, z, 0, PI / 2, 0]); for (let i = 0; i < 3; i++) o.kutu(r('#8f9498'), R0 * 1.84, 0.022, 0.018, [x, R0, z, 0, 0, (i * PI) / 3], sf); };
const cita = (o, y, A, B, k) => { const dx = B[0] - A[0], dy = B[1] - A[1]; o.kutu(y, Math.hypot(dx, dy) + k * 0.5, k, k, [(A[0] + B[0]) / 2, (A[1] + B[1]) / 2, 0, 0, 0, Math.atan2(dy, dx)], sf); }; // telefonda boru yerine
const ot = (o, ad, x, y, z, en, boy, a0) => { for (let k = 0; k < 2; k++) { const a = a0 + (k * PI) / 2, c = Math.cos(a) * en, s = Math.sin(a) * en; o.kart(ad, [x - c, y, z - s], [x + c, y, z + s], [x + c, y + boy, z + s], [x - c, y + boy, z - s], [0, 1, 0]); } }; // çapraz iki yaprak kartı
const morAgac = (o, rs, y0) => { // koyu kızıl yapraklı süs eriği: kısa gövde, çevresinde yaprak kartları
  o.cubuk(r('#4a382c'), [0, y0 - 0.1, 0], [0.04, y0 + 1.15, 0.02], 0.055, 0.035, 5, true); const a0 = rs() * PI; for (let i = 0; i < (o.az ? 3 : 5); i++) { const a = a0 + (i * PI) / (o.az ? 3 : 5), c = Math.cos(a) * 1.15, s = Math.sin(a) * 1.15, y = y0 + 0.5 + (i % 2) * 0.12; o.kart('mor', [-c, y, -s], [c, y, s], [c, y + 1.85, s], [-c, y + 1.85, -s], [0, 1, 0]); }
};
const CIZ = {
  direk(o) { // iki kollu direk: X sokağın enine, Z sokak boyunca. Kalın taban ve altın halkaları, çift boru, V kafes, ay yıldızlı madalyon, uçta düz armatür
    const D = r(LACI), A = r('#b8913c'), m = o.az, n = m ? 6 : 8; o.yer([0, 0, 0, 0, PI / 8, 0], () => { o.dikey(r('#23262e'), 0.2, 1.72, n, 0, 0.9, 0, sf); if (m) o.kutu(A, 0.36, 0.08, 0.36, [0, 1.79, 0, 0, PI / 8, 0], sf); else { o.dikey(A, 0.235, 0.09, n, 0, 0.045, 0, sf); o.dikey(A, 0.225, 0.08, n, 0, 1.79, 0, sf); } });
    for (const a of m ? [0, PI] : [0, PI / 2, PI, -PI / 2]) o.yer([0, 0, 0, 0, a, 0], () => { const e = m ? 0.215 : 0.192; o.kart('yazi', [-0.075, 0.2, e], [0.075, 0.2, e], [0.075, 1.68, e], [-0.075, 1.68, e], [0, 0, 1]); });
    if (m) o.kutu(D, 0.2, 3.5, 0.11, [0, 3.55, 0], sf);
    o.iki((q) => { if (!m) q.dikey(D, 0.055, 3.5, 6, 0.056, 3.55, 0, sf); const Y = [[0.056, 5.28, 0], [0.12, 5.75, 0], [0.31, 6.3, 0], [0.62, 6.8, 0], [1.05, 7.18, 0], [1.5, 7.36, 0]]; if (m) { cita(q, D, Y[0], Y[2], 0.085); cita(q, D, Y[2], Y[5], 0.075); } else q.boru(D, Y, 0.045, 5, 8);
      q.kutu(r('#17191d'), 0.46, 0.06, 0.17, [1.66, 7.4, 0, 0, 0, 0.12], sf); q.isik.kutu(r('#fff0d2'), 0.36, 0.014, 0.12, [1.67, 7.364, 0, 0, 0, 0.12], sf); if (!m) { q.isik.cubuk(r('#ffb43a'), [0.03, 5.36, 0], [0.1, 5.86, 0], 0.02, 0.02, 3, true); q.isik.cubuk(r('#ffb43a'), [0.1, 5.86, 0], [0.3, 6.34, 0], 0.02, 0.02, 3, true); } });
    o.kart('kafes', [-0.36, 5.3, 0], [0.36, 5.3, 0], [0.36, 6.38, 0], [-0.36, 6.38, 0], [0, 0, 1]); if (!m) o.silindir(r('#8f1520'), 0.285, 0.07, 14, [0, 6.42, 0, 0, PI / 2, 0], sf);
    for (const a of [0, PI]) o.yer([0, 6.42, 0, 0, a, 0], () => o.kart('ay', [-0.3, -0.3, 0.041], [0.3, -0.3, 0.041], [0.3, 0.3, 0.041], [-0.3, 0.3, 0.041], [0, 0, 1]));
  },
  halka(o, ne, rs) { // beton çanak, çevresinde ahşap çıtalı halka bank
    const BE = r('#cfc8b8'), m = o.az, n = m ? 12 : 30; o.torna(BE, m ? [[0, 0.7], [0.56, 0.8], [0.56, 0.62]] : [[0, 0.66], [0.3, 0.76], [0.5, 0.81], [0.57, 0.78], [0.57, 0.66], [0.46, 0.62]], m ? 16 : 20, DIK); o.dikey(r('#5b5038'), 0.64, 0.02, m ? 8 : 12, 0, 0.47, 0, sf); if (!m) o.dikey(r('#8f897d'), 0.98, 0.34, 14, 0, 0.17, 0, sf);
    const N1 = [0, 1, 0], C = ['#b98f66', '#a97f58', '#c49a70', '#ae8860']; for (let i = 0; i < n; i++) { const a = ((i + (m ? 0 : 0.06)) * 2 * PI) / n, b = ((i + (m ? 1 : 0.94)) * 2 * PI) / n, P = (t, R0, y) => [Math.cos(t) * R0, y, Math.sin(t) * R0], d = P((a + b) / 2, 1, 0), t = r(C[(i * 5) % 4]); o.dort(P(a, 0.82, 0.42), P(b, 0.82, 0.42), P(b, 1.33, 0.42), P(a, 1.33, 0.42), N1, N1, N1, N1, t); o.dort(P(a, 1.33, 0.42), P(b, 1.33, 0.42), P(b, 1.33, 0.36), P(a, 1.33, 0.36), d, d, d, d, t); }
    if (!m) o.torna(r('#4a3a2a'), [[0.35, 0.84], [0.35, 1.3], [0.4, 1.3], [0.4, 0.84]], 14, DIK);
    if (ne === 'mor') morAgac(o, rs, 0.45); else for (let i = 0, k = m ? 2 : ne === 'agac' ? 3 : 5; i < k; i++) { const a = rs() * 6.3, q = 0.12 + rs() * 0.3; ot(o, ne === 'kuru' ? 'kuru' : 'cali', Math.cos(a) * q, 0.44, Math.sin(a) * q, ne === 'kuru' ? 0.42 : 0.3, ne === 'kuru' ? 0.75 : 0.34, rs() * PI); }
  },
  cop(o) { // sekizgen beton çöp kutusu, yanlarında ahşap pano
    const m = o.az; o.yer([0, 0, 0, 0, PI / 8, 0], () => { o.dikey(r('#cbbfa9'), 0.36, 0.86, 8, 0, 0.43, 0, sf); if (!m) o.dikey(r('#3b352c'), 0.24, 0.01, 8, 0, 0.866, 0, sf); }); if (!m) for (let i = 0; i < 4; i++) o.yer([0, 0, 0, 0, (i * PI) / 2, 0], () => o.kutu(r('#8a5f3d'), 0.2, 0.54, 0.02, [0, 0.42, 0.335], sf));
  },
  yesil(o) { // yeşil plastik çöp kutusu
    const Y = r('#1f6b3a'), t = o.az ? 0.43 : 0.5; o.kutu(Y, 0.54, t * 2 - (o.az ? 0 : 0.14), 0.6, [0, t, 0], { pah: 0, bic: (a, b, c) => (b < 0 ? [-a * 0.16, 0, -c * 0.16] : [0, 0, 0]) }); o.kutu(r('#185a30'), 0.6, 0.07, 0.68, [0, 0.965, 0.01, 0.05], sf); if (!o.az) for (const x of [-0.24, 0.24]) o.silindir(r('#1b1d1f'), 0.1, 0.05, 8, [x, 0.1, -0.26, 0, 0, 0], sf);
  },
  kapali(o) { o.dikey(r('#7f7d78'), 0.25, 0.1, 8, 0, 0.05, 0, sf); o.dikey(r('#d9dadb'), 0.026, 1.1, 5, 0, 0.6, 0, sf); o.dikey(r('#e4e0d6'), 0.2, 1.6, 7, 0, 1.85, 0, { pah: 0, r2: 0.05 }); }, // kapalı şemsiye
  kulube(o) { // kavşağın doğusundaki krem kulübe: camlı, eğimli saç çatılı
    const C = r('#d9cba6'); o.kutu(C, 1.7, 2.05, 1.5, [0, 1.025, 0], sf); for (const a of [0, PI / 2, -PI / 2]) o.yer([0, 0, 0, 0, a, 0], () => o.kutu(r('#33424c'), 1.05, 0.8, 0.02, [0, 1.42, a ? 0.855 : 0.755], sf)); o.kutu(r('#a7abad'), 2.1, 0.34, 1.9, [0, 2.22, 0], { pah: 0, bic: (a, b, c) => (b > 0 ? [-a * 0.55, 0, -c * 0.55] : [0, 0, 0]) }); if (!o.az) o.kutu(r('#8c7f63'), 0.7, 1.75, 0.02, [0.4, 0.9, -0.755], sf);
  },
  manav(o, _, rs) { // köşedeki sebze-meyve tezgâhı: basamaklı kasalar, çizgili tente
    const m = o.az, k = Math.floor(rs() * 7); for (let j = 0; j < 3; j++) { o.kutu(r('#5b6b78'), 3.1, 0.3 + j * 0.24, 0.36, [0, 0.15 + j * 0.12, 0.38 - j * 0.38], sf); for (let i = 0; i < (m ? 3 : 6); i++) if (m) o.kutu(r(MEYVE[(i * 2 + j * 3 + k) % 7]), 0.98, 0.16, 0.3, [-1.02 + i * 1.02, 0.38 + j * 0.24, 0.38 - j * 0.38], sf); else { const x = -1.29 + i * 0.516, y = 0.3 + j * 0.24, z = 0.38 - j * 0.38; o.kutu(r(j % 2 ? '#2f5f9a' : '#1f3f6f'), 0.49, 0.15, 0.34, [x, y + 0.075, z], sf); o.kutu(r(MEYVE[(i * 2 + j * 3 + k) % 7]), 0.43, 0.09, 0.28, [x, y + 0.17, z], sf); } }
    for (const x of [-1.6, 1.6]) for (const z of m ? [0.6] : [0.6, -0.55]) o.kutu(r('#9aa0a3'), 0.045, z > 0 ? 2.1 : 2.4, 0.045, [x, z > 0 ? 1.05 : 1.2, z], sf); for (let i = 0; i < (m ? 1 : 7); i++) o.kutu(r(m ? '#d8c9c4' : i % 2 ? '#e9e4da' : '#b8382f'), m ? 3.4 : 0.486, 0.03, 1.5, [m ? 0 : -1.458 + i * 0.486, 2.25, 0.02, 0.22], sf);
  },
  uzun(o) { // gri uzun direk: tepesinde iki projektör, bir kamera kutusu
    const G = r(GRI), m = o.az; o.torna(G, [[0, 0.16], [0.03, 0.16], [0.03, 0.095], [8.6, 0.055], [8.62, 0]], m ? 6 : 9, DIK); o.kutu(G, 1.1, 0.06, 0.06, [0, 8.2, 0], sf);
    for (const s of [1, -1]) { o.kutu(r('#6d7276'), 0.36, 0.28, 0.14, [s * 0.5, 8.05, 0.12, 0.5], sf); if (!m) o.isik.kutu(r('#f4f1e6'), 0.3, 0.22, 0.01, [s * 0.5, 8.016, 0.182, 0.5], sf); } if (!m) { o.kutu(r('#dadcdc'), 0.12, 0.12, 0.3, [0, 7.4, 0.2, 0.25], sf); o.kutu(r('#b9bdbf'), 0.3, 0.42, 0.18, [0, 1.6, 0.14], sf); }
  },
  semsiye(o, renk) { // sekiz dilimli pazar şemsiyesi, sarkan etek
    const n = 8, R0 = 1.72, y0 = 2.34, y1 = 2.86, C = r(renk), A = r('#' + new THREE.Color(renk).multiplyScalar(0.62).getHexString()), p = (i, k, y) => [Math.cos((i * PI * 2) / n + PI / 8) * k, y, Math.sin((i * PI * 2) / n + PI / 8) * k];
    for (let i = 0; i < n; i++) { const a = p(i, R0, y0), b = p(i + 1, R0, y0), t = [0, y1, 0], am = p(i + 0.5, 0.3, 0.95), h = (q) => [q[0] * 0.3 / R0, 0.95, q[2] * 0.3 / R0], ters = (q) => q.map((w) => -w), d = p(i + 0.5, 1, 0), e = (q) => [q[0] * 1.01, y0 - 0.2, q[2] * 1.01]; o.uc(t, a, b, [0, 1, 0], h(a), h(b), C); o.uc(t, a, b, ters(am), ters(am), ters(am), A); o.dort(a, b, e(b), e(a), d, d, d, d, C); if (!o.az) o.dort(a, b, e(b), e(a), ters(d), ters(d), ters(d), ters(d), A); }
    if (o.az) { o.kutu(r('#d9dadb'), 0.045, 2.84, 0.045, [0, 1.42, 0], sf); o.kutu(r('#7f7d78'), 0.42, 0.1, 0.42, [0, 0.05, 0], sf); } else { o.dikey(r('#d9dadb'), 0.026, 2.86, 6, 0, 1.43, 0, sf); o.dikey(r('#7f7d78'), 0.25, 0.1, 10, 0, 0.05, 0, sf); } if (!o.az) for (let i = 1; i < n; i += 2) o.cubuk(r('#c3c5c6'), p(i, R0 * 0.55, (y0 + y1) / 2 - 0.05), [0, 2.1, 0], 0.008, 0.008, 3, true);
  },
  cay(o, _, rs) { // alçak masa, çevresinde plastik tabureler
    o.kutu(r('#e2ddd0'), 0.72, 0.035, 0.72, [0.42, 0.62, 0.3], sf); for (const [a, b] of o.az ? [[0, 0]] : [[1, 1], [1, -1], [-1, 1], [-1, -1]]) o.kutu(r('#cfc9ba'), o.az ? 0.1 : 0.045, 0.6, o.az ? 0.1 : 0.045, [0.42 + a * 0.3, 0.3, 0.3 + b * 0.3], sf);
    for (const [x, z, y] of [[-0.3, 0.42, 0.2], [0.98, 0.72, 0.5], [0.4, -0.42, -0.1], [0.62, 1, 0.3]].slice(0, o.az ? 2 : 4)) tabure(o, x, z, y + rs() * 0.3); if (!o.az) for (const [x, z] of [[0.24, 0.42], [0.58, 0.16]]) o.dikey(r('#a5391c'), 0.022, 0.07, 5, x, 0.67, z, { pah: 0, r2: 0.028 });
  },
  tezgah(o, _, rs) { // ayaklı tahta tezgâh, üstünde kasalar
    o.yer([0, 0, 0.42], () => { o.kutu(r(AHSAP), 1.9, 0.05, 0.95, [0, 0.72, 0], sf); if (o.az) for (const x of [-0.86, 0.86]) o.kutu(r('#6d5036'), 0.06, 0.7, 0.84, [x, 0.35, 0], sf); else { for (const x of [-0.86, 0.86]) for (const z of [-0.4, 0.4]) o.kutu(r('#6d5036'), 0.06, 0.7, 0.06, [x, 0.35, z], sf); o.kutu(r('#54705c'), 1.86, 0.34, 0.015, [0, 0.54, 0.47], sf); } const k = Math.floor(rs() * 7); if (o.az) for (let i = 0; i < 3; i++) o.kutu(r(MEYVE[(i * 2 + k) % 7]), 0.56, 0.18, 0.8, [-0.62 + i * 0.62, 0.83, 0], sf); else for (let i = 0; i < 3; i++) for (let j = 0; j < 2; j++) kasa(o, -0.6 + i * 0.6, 0.745 + (j ? 0 : 0.08), j ? 0.22 : -0.22, MEYVE[(i * 2 + j * 3 + k) % 7]); });
  },
  araba(o, tur, rs) { // dört ince tekerli, üstü düz el arabası; boyu X'te
    const A = r('#6f573c'); for (const x of [-0.62, 0.62]) for (const z of [-0.44, 0.44]) teker(o, x, z); if (!o.az) for (const x of [-0.62, 0.62]) o.kutu(r('#3a3d40'), 0.04, 0.04, 0.88, [x, 0.3, 0], sf); if (!o.az) for (const x of [-0.62, 0.62]) for (const z of [-0.36, 0.36]) o.kutu(r('#3a3d40'), 0.045, 0.36, 0.045, [x, 0.5, z], sf); else o.kutu(r('#3a3d40'), 1.3, 0.3, 0.6, [0, 0.52, 0], sf);
    o.kutu(A, 1.95, 0.06, 1.0, [0, 0.7, 0], sf); if (!o.az) for (const s of [1, -1]) o.kutu(r('#57442f'), 1.97, 0.1, 0.03, [0, 0.74, s * 0.5], sf); if (!o.az) o.boru(r('#3a3d40'), [[0.95, 0.72, -0.38], [1.32, 0.94, -0.36], [1.32, 0.94, 0.36], [0.95, 0.72, 0.38]], 0.018, 5, 9, true);
    if (tur === 1) { o.kutu(r('#e2c227'), 1.5, 0.24, 0.8, [-0.1, 0.85, 0], sf); if (!o.az) for (let i = 0; i < 4; i++) o.kutu(r(MEYVE[(i * 3) % 7]), 0.3, 0.1, 0.34, [-0.62 + i * 0.36, 1.0, (i % 2 ? 0.16 : -0.14), 0, rs(), 0], sf); } else if (tur === 0) for (let i = 0; i < (o.az ? 2 : 6); i++) kasa(o, -0.6 + (i % 3) * 0.58, 0.73, i > 2 ? 0.22 : -0.22, MEYVE[(i * 3 + 1) % 7]); else o.kutu(r('#bfb6a4'), 1.1, 0.12, 0.7, [0.1, 0.79, 0.05, 0, 0.1, 0], sf);
  },
  bank(o, tur) { // 0: beton ayaklı ahşap bank · 1: kızıl boyalı, demir ayaklı bank
    const D = r(tur ? '#26282b' : '#c9c1b1'), T = r(tur ? '#7e3127' : '#b38a62'), T2 = r(tur ? '#8b392d' : '#a57c55'), m = o.az; if (m) { o.kutu(T, 1.8, 0.05, 0.46, [0, 0.44, 0.02], sf); o.kutu(T2, 1.8, 0.32, 0.04, [0, 0.72, -0.28, -0.22], sf); } else { for (let i = 0; i < 4; i++) o.kutu(i % 2 ? T2 : T, 1.8, 0.04, 0.1, [0, 0.45, -0.15 + i * 0.12], sf); for (const y of [0.62, 0.77]) o.kutu(T, 1.8, 0.11, 0.035, [0, y, -0.25 - (y - 0.62) * 0.27, -0.22], sf); }
    for (const x of [-0.7, 0.7]) if (tur) { for (const z of m ? [0] : [0.17, -0.22]) o.kutu(D, 0.05, 0.43, 0.05, [x, 0.215, z], sf); if (!m) o.kutu(D, 0.04, 0.42, 0.04, [x, 0.65, -0.3, -0.22], sf); } else o.kutu(D, 0.11, 0.43, 0.56, [x, 0.215, -0.02], { pah: 0, bic: (a, b, c) => (b > 0 ? [0, 0, -c * 0.35] : [0, 0, 0]) });
  },
  tabure(o) { tabure(o, 0, 0); },
  duba(o) { if (o.az) return o.kutu(r('#aca696'), 0.21, 0.72, 0.21, [0, 0.36, 0], sf); o.dikey(r('#b9b2a3'), 0.13, 0.62, 8, 0, 0.31, 0, sf); o.dikey(r('#8b9094'), 0.13, 0.12, 8, 0, 0.68, 0, { pah: 0, r2: 0.07 }); }, // araba yolunun döşemeye açıldığı ağızda beton duba (yer ve biçim tahmin: araba orada duruyor, nedeni görünsün)
  kovalar(o) { // plastik leğen ve kovalar
    const C = ['#c93a34', '#2f6fb0', '#3f9a57', '#e3e1d8', '#d98a2b', '#c65a8a'], n = o.az ? 7 : 10; for (let i = 0; i < (o.az ? 4 : 6); i++) { const x = -0.95 + i * (o.az ? 0.62 : 0.38), z = i % 2 ? 0.16 : -0.08; if (i % 3 === 1) for (let k = 0; k < (o.az ? 1 : 3); k++) o.dikey(r(C[(i + k) % 6]), 0.2, 0.13, n, x, 0.065 + k * 0.05, z, { pah: 0, r2: 0.26 }); else { o.dikey(r(C[(i * 2) % 6]), 0.12, 0.28, n, x, 0.14, z, { pah: 0, r2: 0.16 }); if (!o.az) o.dikey(r('#2a2c2e'), 0.145, 0.004, n, x, 0.283, z, sf); } }
  },
  kasalar(o, _, rs) { const k = Math.floor(rs() * 7); for (let i = 0; i < 3; i++) kasa(o, -0.52 + i * 0.52, i === 1 ? 0.17 : 0, 0, MEYVE[(i * 2 + k) % 7]); o.kutu(r('#8d6f4c'), 0.5, 0.17, 0.34, [0, 0.085, 0], sf); },
  levha(o) { for (const s of [1, -1]) o.yer([0, 0, 0, 0, s > 0 ? 0 : PI, 0], () => o.yer([0, 0.5, 0.17, -0.24], () => { o.kutu(r('#2a2c2e'), 0.58, 1.0, 0.03, [0, 0, 0], sf); o.kart('levha', [-0.26, -0.46, 0.017], [0.26, -0.46, 0.017], [0.26, 0.46, 0.017], [-0.26, 0.46, 0.017], [0, 0, 1]); })); },
  bisiklet(o) { // boyu Z'de
    const F = r('#2b4f86'), K = r('#1c1e20'), T = [[0, 0.33, 0.52], [0, 0.33, -0.5]]; for (const t of T) { o.geo(K, new THREE.TorusGeometry(0.31, 0.018, 4, 16), [...t, 0, PI / 2, 0]); for (let i = 0; i < 3; i++) o.kutu(r('#a9adaf'), 0.006, 0.6, 0.006, [...t, (i * PI) / 3], sf); }
    const c = (a, b, k = 0.015) => o.cubuk(F, a, b, k, k, 5, true); c([0, 0.31, -0.06], [0, 0.78, -0.2]); c([0, 0.31, -0.06], [0, 0.74, 0.34]); c([0, 0.72, -0.18], [0, 0.8, 0.32]); c(T[1], [0, 0.31, -0.06], 0.012); c(T[1], [0, 0.72, -0.18], 0.01); c(T[0], [0, 0.92, 0.32], 0.014); o.kutu(K, 0.5, 0.025, 0.025, [0, 0.95, 0.3], sf); o.kutu(K, 0.13, 0.05, 0.24, [0, 0.83, -0.22], sf);
  },
};
// yürüyeni ve arabayı durduran taban: [yarı en (X), yarı boy (Z), yükseklik, merkez x, merkez z]
export const TABAN = { direk: [0.23, 0.23, 6], halka: [1.16, 1.16, 0.6], cop: [0.36, 0.36, 0.9], yesil: [0.32, 0.36, 1], kapali: [0.26, 0.26, 2.4], kulube: [0.92, 0.82, 2.4], manav: [1.66, 0.66, 2.3], uzun: [0.17, 0.17, 6], cay: [0.92, 1.02, 0.7, 0.34, 0.29], tezgah: [0.96, 0.5, 1, 0, 0.42], semsiye: [0.26, 0.26, 2.2], araba: [1.16, 0.51, 1, 0.17, 0], bank: [0.92, 0.32, 0.9, 0, -0.05], tabure: [0.18, 0.18, 0.46], duba: [0.13, 0.13, 0.75], kovalar: [1.12, 0.38, 0.4, -0.05, 0.03], kasalar: [0.8, 0.19, 0.4], levha: [0.3, 0.32, 1.05], bisiklet: [0.26, 0.86, 1] };
const SUSLU = new Set(['bisiklet', 'levha', 'kovalar', 'kasalar', 'tabure']); // telefonda konmaz

// ---------------- kuruluş ----------------
export function carsiKur(zemin, { mobil = false } = {}) {
  const grup = new THREE.Group(), KOK = [CARSI_YER.x, zemin.y(CARSI_YER.x, CARSI_YER.z), CARSI_YER.z]; grup.name = 'diyadin_carsi'; grup.position.set(...KOK);
  // döşemenin kotu: oyunun yaya yolunun (sokak.js: yol yüzeyi + 0,04) 8 cm üstü
  const dosemeY = (x, z) => Math.max(zemin.y(x, z) + 0.48, zemin.yolYuzey?.y(x, z) ?? -Infinity) + 0.12, eskiY = zemin.yuzeyY;
  const kot = (x, z) => { return doseli(x, z) ? dosemeY(x, z) : eskiY ? eskiY.call(zemin, x, z) : zemin.y(x, z); };
  const G = new Orgu(), L = new Orgu(), K = { p: [], n: [], u: [], i: [] }, V = new THREE.Vector3(), eskiSade = Orgu.sade, engel = [], lambalar = [], turU = {};
  G.az = mobil; G.isik = L;
  G.kart = (ad, a, b, c, d, nrm, u = [0, 1]) => { // atlas hücresi (saydam yaprak, parmaklık, boyalı bordür, yazı): a b c d çevre sırasıyla sol alttan
    const [x, y, w, h] = HUCRE[ad], k = K.p.length / 3, U0 = (x + 1 + (w - 2) * u[0]) / AW, U1 = (x + 1 + (w - 2) * u[1]) / AW, v1 = 1 - (y + 1) / AH, v0 = 1 - (y + h - 1) / AH; V.set(...nrm).applyMatrix3(G.NM).normalize(); const P = [a, b, c, d].map((q) => new THREE.Vector3(...q).applyMatrix4(G.M)); for (const q of P) { K.p.push(q.x, q.y, q.z); K.n.push(V.x, V.y, V.z); } K.u.push(U0, v0, U1, v0, U1, v1, U0, v1);
    const f = P[1].clone().sub(P[0]).cross(P[2].clone().sub(P[0])).dot(V) < 0; K.i.push(...(f ? [k, k + 2, k + 1, k, k + 3, k + 2] : [k, k + 1, k + 2, k, k + 2, k + 3]));
  };
  const yer0 = G.yer.bind(G); G.yer = (t, fn, olcek) => yer0(t, (o) => { const M = L.M, NM = L.NM; L.M = G.M.clone(); L.NM = G.NM.clone(); fn(o); L.M = M; L.NM = NM; }, olcek); // ışık parçaları aynı yerde
  const ekle = (tur, x, z, ek = 0, ayar = null, i = 0, yonu = null) => {
    if (mobil && SUSLU.has(tur)) return; const [s, v] = carsiSv(x, z), q = carsiNokta(s), yon = yonu ?? (v > 0 ? Math.atan2(q.tz, -q.tx) : Math.atan2(-q.tz, q.tx)) + ek, y = kot(x, z) - 0.005, [a, b, h, cx = 0, cz = 0] = TABAN[tur], c = Math.cos(yon), n = Math.sin(yon);
    const u0 = G.ucgen; G.yer([x - KOK[0], y - KOK[1], z - KOK[2], 0, yon, 0], (o) => CIZ[tur](o, ayar, rast(i * 7919 + 17))); (turU[tur] ??= [0, 0])[0]++; turU[tur][1] += G.ucgen - u0; if (a > 0) { engel.push({ tur, s, v, x: x + cx * c + cz * n, z: z - cx * n + cz * c, c, n, a, b, y }); sabitAracEkle(grup, { x: x - KOK[0], z: z - KOK[2], yon, kutu: { cx, cz, hx: a, hz: b, ymin: y - KOK[1] - 0.2, ymax: y - KOK[1] + h } }); }
    if (tur === 'direk') for (const k of mobil ? [1] : [1, -1]) lambalar.push([x + c * 1.67 * k, y + 7.34, z - n * 1.67 * k]); // ışık havuzu ve hale kol uçlarında
  };
  const bolme = (x0, z0, x1, z1, yari, H1, renk, no, ne) => { // bordürlü bölme: beton çerçeve, çim ya da toprak, çalılar
    const l = Math.hypot(x1 - x0, z1 - z0), tx = (x1 - x0) / l, tz = (z1 - z0) / l, n = Math.max(1, Math.round(l / (mobil ? 4.5 : 3))), rs = rast(no * 131 + 7), BE = r(renk), KA = 0.13, YU = Array(4).fill([0, 1, 0]), P = (u, w, h) => { const x = x0 + tx * u - tz * w, z = z0 + tz * u + tx * w; return [x - KOK[0], kot(x, z) - KOK[1] + h, z - KOK[2]]; };
    for (let i = 0; i < n; i++) { const a = (l * i) / n, b = (l * (i + 1)) / n; for (const w of [1, -1]) { const d = [-tz * w, 0, tx * w], e = yari * w, f = (yari - KA) * w; G.dort(P(a, e, -0.05), P(b, e, -0.05), P(b, e, H1), P(a, e, H1), d, d, d, d, BE); G.dort(P(a, e, H1), P(b, e, H1), P(b, f, H1), P(a, f, H1), ...YU, BE); } G.dort(P(a, yari - KA, H1 - 0.03), P(b, yari - KA, H1 - 0.03), P(b, KA - yari, H1 - 0.03), P(a, KA - yari, H1 - 0.03), ...YU, r(ne ? '#5d5038' : i % 2 ? '#5d6b38' : '#566037')); }
    for (const [u, d] of [[0, -1], [l, 1]]) { const y = [tx * d, 0, tz * d]; G.dort(P(u, -yari, -0.05), P(u, yari, -0.05), P(u, yari, H1), P(u, -yari, H1), y, y, y, y, BE); G.dort(P(u, -yari, H1 + 0.001), P(u, yari, H1 + 0.001), P(u - KA * d, yari, H1 + 0.001), P(u - KA * d, -yari, H1 + 0.001), ...YU, BE); }
    const adet = ne ? 3 : Math.round(l * (mobil ? 0.5 : 1.3)); for (let i = 0; i < adet; i++) { const u = 0.35 + ((l - 0.7) * (i + rs() * 0.7)) / adet, w = (rs() - 0.5) * yari, iri = rs() < 0.4; ot(G, 'cali', ...P(u, w, H1 - 0.05), iri ? 0.45 : 0.3, iri ? 0.6 + rs() * 0.25 : 0.28 + rs() * 0.14, rs() * PI); }
    const m = P(l / 2, 0, 0), yon = Math.atan2(-tz, tx), [ms, mv] = carsiSv(m[0] + KOK[0], m[2] + KOK[2]); engel.push({ tur: ne ?? 'saksi', s: ms, v: mv, x: m[0] + KOK[0], z: m[2] + KOK[2], c: Math.cos(yon), n: Math.sin(yon), a: l / 2 + 0.03, b: yari, y: m[1] + KOK[1] }); sabitAracEkle(grup, { x: m[0], z: m[2], yon, kutu: { cx: 0, cz: 0, hx: l / 2, hz: yari, ymin: m[1] - 0.4, ymax: m[1] + 0.35 } });
  };
  try {
    Orgu.sade = mobil;
    ESYA.forEach(([tur, x, z, ek, ayar], i) => { if (z !== undefined) return ekle(tur, x, z, ek, ayar, i); const zz = hatZ(x), d = carsiNokta(carsiSv(x, zz)[0]); ekle(tur, x, zz, 0, ayar, i, tur === 'uzun' ? Math.atan2(-d.tz, d.tx) : Math.atan2(d.tx, d.tz)); });
    SEMSIYE.forEach(([x, z, renk, alt], i) => { ekle('semsiye', x, z, 0.2 * (i % 3), renk, i); ekle(alt, x, z, ((i * 5) % 7) * 0.03 - 0.1, null, i + 40); });
    SAKSI.forEach((q, no) => bolme(...q, SEN, 0.17, '#b9b2a3', no)); KARE.forEach(([x], no) => { const z = hatZ(x), q = carsiNokta(carsiSv(x, z)[0]), y = 0.66; bolme(x - q.tx * y, z - q.tz * y, x + q.tx * y, z + q.tz * y, y, 0.12, '#8f887c', no + 50, 'kare'); });
    { // dubalar: yan sokakların ağzı ve asfalt sokağın iki yanı; araları 1,6–2,1 m (yaya geçer, araba geçmez)
      const koy = (x, z) => { if ([-0.2, 0.2].every((e) => carsiBos(x + e, z + e) && carsiBos(x + e, z - e)) && !DUKKAN?.dizin.icinde(x, z) && !kapiOnunde(x, z) && !engel.some((e) => Math.hypot(e.x - x, e.z - z) < Math.hypot(e.a, e.b) + 0.5)) ekle('duba', x, z); };
      for (const [x, z, nx, nz, g] of AGIZ) { const n = Math.max(2, Math.round(g / 1.7)); for (let i = 0; i <= n; i++) { const o = (g / 2) * ((2 * i) / n - 1); koy(x + nx * o, z + nz * o); } }
      if (!mobil) for (const [K, yn] of [[KAV_B, -1], [KAV_D, 1]]) for (let z = 4; z < 34; z += 2) koy(ara(K, z) + yn * 0.8, z); }
    { const x = 164.4, z = hatZ(x); G.yer([x - KOK[0], kot(x, z) - KOK[1], z - KOK[2]], (o) => morAgac(o, rast(77), 0.2)); }
  } finally { Orgu.sade = eskiSade; }

  // ---- döşeme: 3 m'lik enine duraklar, beş sıra; çevresinde yan sokağın kotuna inen kenar taşı ----
  const D = { p: [], n: [], a: [], i: [], c: [] }, PAY = 0.25, TAS = 0.27; // a: eksene uzaklık, eksen boyu, güney kenarına uzaklık, parça (0 batı, 1 doğu, −1 düz taş)
  const uclar = [[() => BAS, KAV_B], [KAV_D, () => SON]], ucS = (U, v) => { let a = 0, b = UZ[N - 1]; for (let i = 0; i < 26; i++) { const m = (a + b) / 2, q = carsiNokta(m, v), lim = typeof U === 'function' ? U() : ara(U, q.z); if (q.x < lim) a = m; else b = m; } return (a + b) / 2; };
  const nokta = (s, v, dus = 0, nr = [0, 1, 0]) => { const q = carsiNokta(s, v); D.p.push(q.x - KOK[0], dosemeY(q.x, q.z) - KOK[1] - dus, q.z - KOK[2]); D.n.push(...nr); D.a.push(v, s, kenarS(s) - v, nr[1] ? (q.x > 131 ? 1 : 0) : -1); const t = nr[1] ? 0.95 + 0.05 * Math.sin(s * 0.21 + v * 0.5) : TAS * (dus ? 0.7 : 0.95); D.c.push(t, t, t); return D.p.length / 3 - 1; };
  const SIRA = mobil ? 2 : 4, evde = (x, z) => !!DUKKAN?.dizin.icinde(x, z);
  for (const [U0, U1] of uclar) {
    const uc3 = (U) => { const o = ucS(U, 0); return [ucS(U, -kenarN(o) - 1), o, ucS(U, kenarS(o) + 1)]; }, a = Math.max(...uc3(U0)) + 0.6, b = Math.min(...uc3(U1)) - 0.6, ADIM = mobil ? 4.5 : 3, ic = new Set([a, b]);
    for (let k = 1, n = Math.round((b - a) / ADIM); k < n; k++) ic.add(a + ((b - a) * k) / n); for (const T of [KUZEY, GUNEY]) for (const [x] of T) { const s = sX(x); if (s > a + 0.2 && s < b - 0.2 && ![...ic].some((q) => Math.abs(q - s) < 0.12)) ic.add(s); }
    const S = [...ic].sort((p, q) => p - q), sut = [['bas', S[0]], ...S.map((s) => [null, s]), ['son', S.at(-1)]], izgara = sut.map(([uc, s]) => { const U = uc === 'bas' ? U0 : U1, u = (v) => (uc ? ucS(U, v) : s), NN = kenarN(u(-kenarN(s))) + PAY, SS = kenarS(u(kenarS(s))) + PAY; return Array.from({ length: SIRA + 1 }, (_, j) => { const v = -NN + ((NN + SS) * j) / SIRA; return [u(v), v]; }); }), no = izgara.map((l) => l.map(([s, v]) => nokta(s, v)));
    for (let i = 1; i < no.length; i++) for (let j = 0; j < SIRA; j++) { const [p, q, t, w] = [no[i - 1][j], no[i][j], no[i][j + 1], no[i - 1][j + 1]]; D.i.push(p, t, q, p, w, t); }
    const cevre = [...izgara.map((l) => l[0]), ...izgara.at(-1).slice(1), ...izgara.slice(0, -1).reverse().map((l) => l[SIRA]), ...izgara[0].slice(0, -1).reverse()]; // kenar taşı: çevre, dışa bakan yüz
    for (let i = 1; i < cevre.length; i++) { const [p, q] = [cevre[i - 1], cevre[i]], A = carsiNokta(...p), C = carsiNokta(...q), l = Math.hypot(C.x - A.x, C.z - A.z); if (l < 0.02 || (evde(A.x, A.z) && evde(C.x, C.z) && evde((A.x + C.x) / 2, (A.z + C.z) / 2))) continue; const nr = [(C.z - A.z) / l, 0, -(C.x - A.x) / l], k = [nokta(...p, 0, nr), nokta(...q, 0, nr), nokta(...q, 0.5, nr), nokta(...p, 0.5, nr)]; D.i.push(k[0], k[1], k[2], k[0], k[2], k[3]); }
  }

  // caddenin iki yolunun birleştiği yerde kaldırımın atladığı iki açıklık: aynı altıgen taştan yama (yürüme yüzeyinin 1 cm altında) ve yola bakan kenarı
  for (const [k, ...L] of YAMA) { const n = (x, z, dus, nr) => { D.p.push(x - KOK[0], dosemeY(x, z) - KOK[1] - 0.012 - dus, z - KOK[2]); D.n.push(...nr); const [s, v] = carsiSv(x, z); D.a.push(v, s, 9, nr[1] ? (x > 131 ? 1 : 0) : -1); const t = nr[1] ? 0.95 : TAS * 0.62; D.c.push(t, t, t); return D.p.length / 3 - 1; }, [a, b, c, d] = L.map(([x, z]) => n(x, z, 0, [0, 1, 0])); D.i.push(a, c, b, a, d, c); const [[x0, z0], [x1, z1]] = k > 0 ? [L[1], L[2]] : [L[3], L[0]], nr = [k, 0, 0], [e, f, g, h] = [n(x0, z0, 0, nr), n(x1, z1, 0, nr), n(x1, z1, 0.25, nr), n(x0, z0, 0.25, nr)]; D.i.push(e, f, g, e, g, h); }

  // ---- malzeme ve ağlar ----
  const doc = typeof document !== 'undefined', mal = (o, tur = 'bina') => AYAR.malzeme?.(tur, o, THREE) ?? new THREE.MeshStandardMaterial(o), ag = (Y, m, ad, golge = false) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(Y.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(Y.n, 3)); if (Y.u) g.setAttribute('uv', new THREE.Float32BufferAttribute(Y.u, 2)); if (Y.a) g.setAttribute('aCar', new THREE.Float32BufferAttribute(Y.a, 4)); if (Y.c) g.setAttribute('color', new THREE.Float32BufferAttribute(Y.c, 3)); g.setIndex(Y.i); return koy(g, m, ad, golge); };
  const koy = (g, m, ad, golge) => { const o = new THREE.Mesh(g, m); g.computeBoundingSphere(); o.name = 'diyadin_carsi_' + ad; o.castShadow = golge && !mobil; o.receiveShadow = ad !== 'lamba'; m.userData.outlineParameters = { visible: false }; grup.add(o); return o; };
  const dm = dosemeGolgelendirici(mal({ vertexColors: true, polygonOffset: true, polygonOffsetFactor: 0, polygonOffsetUnits: -6 }, 'yol')), lm = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.5, emissive: '#ffffff', emissiveIntensity: 0 }), km = mal({ map: doc ? inceAtlas(mobil) : null, emissive: '#ffffff', emissiveMap: doc ? inceAtlas(mobil, true) : null, emissiveIntensity: 0, alphaTest: 0.4, side: THREE.DoubleSide });
  lm.onBeforeCompile = (s) => { s.fragmentShader = s.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb *= 0.35;').replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance *= vColor.rgb;'); }; lm.customProgramCacheKey = () => 'diyadin-lamba1'; // gece her parça kendi renginde parlar
  ag(D, dm, 'doseme'); koy(G.duzGeometri(), mal({ vertexColors: true }), 'esya', true); koy(L.duzGeometri(), lm, 'lamba', false); ag(K, km, 'ince', true);

  // ---- tabelalar ve dükkân önleri (carsiVeri'den gelen binalarla; veri yoksa yalnız sokak kurulur) ----
  const icinde = (e, x, z, p) => { const dx = x - e.x, dz = z - e.z; return Math.abs(dx * e.c - dz * e.n) < e.a + p && Math.abs(dx * e.n + dz * e.c) < e.b + p; };
  let tm = null, tabela = null, onu = null;
  if (DUKKAN?.liste.length) {
    tabela = caddeTabelalari(DUKKAN.liste.filter((T) => !mobil || Math.hypot(T.taban[0] - 40, T.taban[1] + 10) < 270).map((T) => ({ ...T, ...T.ek, taban: T.taban, caddeTabela: 1 })), zemin, (map) => (tm = new THREE.MeshStandardMaterial({ map, vertexColors: true, roughness: 0.6, emissive: '#ffffff', emissiveIntensity: 0, emissiveMap: map })), { mobil, kapali: evde });
    if (tabela) { if (mobil) { const g = tabela.ag.geometry, n = g.attributes.normal, ix = g.index, I = []; for (let i = 0; i < ix.count; i += 3) if (n.getY(ix.getX(i)) < 0.5) I.push(ix.getX(i), ix.getX(i + 1), ix.getX(i + 2)); g.setIndex(I); } // telefonda tabelanın üst yüzü yok (yerden görünmez)
      { const U = tabela.ag.geometry.attributes.uv, C = tabela.ag.geometry.attributes.color; let u = 0, v = 0; for (let i = 0; i < U.count; i += 4) { if (U.getX(i) !== 0.5 || U.getY(i) >= 0.06) { u = U.getX(i); v = U.getY(i); continue; } for (let k = i; k < i + 4; k++) { U.setXY(k, u + 0.004, v + 0.002); C.setXYZ(k, 0.8, 0.8, 0.8); } } } // kutunun yanları kendi zemin renginde: gece beyaz parlamasın
      tm.userData.outlineParameters = { visible: false }; tabela.ag.name = 'diyadin_carsi_tabela'; tabela.ag.position.set(-KOK[0], -KOK[1], -KOK[2]); grup.add(tabela.ag);
      const serbest = (x, z) => carsiBos(x, z) && !evde(x, z) && !kapiOnunde(x, z) && !zemin.engelMi?.(x, z) && !engel.some((e) => Math.abs(e.x - x) < 9 && Math.abs(e.z - z) < 9 && icinde(e, x, z, 0.1)); // yalnız yürüme sokağında: ana yolda kaldırım dar
      let kalan = 3200; const ucuz = mobil ? [] : tabela.liste.filter((q) => { const u = ONU[q.ad]; if (!u || !kutuda(q.x, q.z) || !carsiBos(q.x + q.nx * 1.5, q.z + q.nz * 1.5) || kalan < u) return false; kalan -= u; return true; }); // hazır eşyanın pahalı türleri (manav, çiçekçi…) bütçeye sığmaz; tezgâhlar kendi çizimimiz
      onu = dukkanOnuKur(ucuz, zemin, mal({ vertexColors: true }), { mobil, bos: serbest }); if (onu) { onu.ag.name = 'diyadin_carsi_dukkan_onu'; onu.ag.position.copy(tabela.ag.position); onu.ag.material.userData.outlineParameters = { visible: false }; grup.add(onu.ag); } }
  }
  grup.userData.lambalar = lambalar; grup.updateMatrixWorld(true); grup.traverse((o) => { o.matrixAutoUpdate = false; });

  // ---- çarpışma, yürüme yüzeyi, araba yasağı ----
  const H = 6, kova = new Map(), EP = 0.05; for (const e of engel) { const R2 = Math.hypot(e.a, e.b) + EP; for (let i = Math.floor((e.x - R2) / H); i <= Math.floor((e.x + R2) / H); i++) for (let j = Math.floor((e.z - R2) / H); j <= Math.floor((e.z + R2) / H); j++) { const k = i * 65536 + j; if (!kova.has(k)) kova.set(k, []); kova.get(k).push(e); } }
  const engelde = (x, z) => { for (const e of kova.get(Math.floor(x / H) * 65536 + Math.floor(z / H)) ?? []) if (icinde(e, x, z, EP)) return true; return !!onu?.engelMi(x, z); }, eskiE = zemin.engelMi, eskiA = zemin.yayaMi;
  zemin.engelMi = (x, z, ...k) => (kutuda(x, z) && engelde(x, z)) || (eskiE ? eskiE.call(zemin, x, z, ...k) : false);
  zemin.yayaMi = (x, z, ...k) => (kutuda(x, z) && carsiBos(x, z)) || (eskiA ? eskiA.call(zemin, x, z, ...k) : false); // bütün döşeme arabaya kapalı
  if (eskiY) zemin.yuzeyY = (x, z, ...k) => { if (kutuda(x, z) && doseli(x, z, PAY)) return dosemeY(x, z); return eskiY.call(zemin, x, z, ...k); };

  const geceAyarla = (g = 0) => { lm.emissiveIntensity = g * 2.4; km.emissiveIntensity = g * 1.5; if (tm) tm.emissiveIntensity = g * 0.35; }, u = (g) => (g.index ? g.index.count : g.attributes.position.count) / 3, A = grup.children.filter((o) => !o.isBatchedMesh); geceAyarla(0);
  return { grup, geceAyarla, engel, kot, onu, tabela, turU, sayi: { cizim: grup.children.length, ucgen: Math.round(A.reduce((t, o) => t + u(o.geometry), 0)), tabela: tabela?.sayi ?? 0, dukkanOnu: onu?.yer.length ?? 0, parca: Object.fromEntries(A.map((o) => [o.name.slice(14), Math.round(u(o.geometry))])) } };
}

// ---------------- dokular ----------------
// Döşeme: 25 cm kenarlı altıgen taşlar (sivri uçları sokağın enine). Taşın rengi merkezinin nereye düştüğünden: sokak boyunca iki krem şerit, aralarında uçları bakışan krem bantlar, kalanı gri.
// Doku yok: desen gölgelendiricide, yakında taş taş, uzakta kendiliğinden yumuşar. Ölçüler (m) videodan kuşbakışına çevrilerek alındı; bantların başlangıcı direklere göre.
const GL = (h, k = 1) => { const c = new THREE.Color(h).multiplyScalar(k); return `vec3(${c.r.toFixed(4)}, ${c.g.toFixed(4)}, ${c.b.toFixed(4)})`; }, f1 = (v) => v.toFixed(3);
function dosemeGolgelendirici(m) {
  const eski = m.onBeforeCompile, anahtar = m.customProgramCacheKey, ADIM = 8.6, BAT = sX(76.6), DOG = sX(182);
  m.onBeforeCompile = function (s, cizer) {
    eski?.call(this, s, cizer);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 aCar;\nvarying vec4 vCar;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvCar = aCar;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
varying vec4 vCar;
float carKrem(vec2 p, float dogu, vec2 e) { // p: (eksene uzaklık, eksen boyu); e: kenar yumuşaklığı
  float a = mix(-2.1, -2.2, dogu), b = mix(1.5, 5.2, dogu), yari = (b - a) * 0.5, t = abs(p.x - (a + b) * 0.5);
  float serit = 1.0 - smoothstep(0.55 - e.x, 0.55 + e.x, abs(t - yari)), ic = 1.0 - step(yari, t);
  float q = mod(p.y - mix(${f1(BAT)}, ${f1(DOG)}, dogu) + ${f1(ADIM / 2)}, ${f1(ADIM)}) - ${f1(ADIM / 2)}, z = abs(abs(q) - (mix(2.5, 3.3, dogu) - 0.6 * t));
  float bant = 1.0 - smoothstep(0.42 - e.y, 0.42 + e.y, z);
  return max(serit, ic * mix(bant, 0.2, smoothstep(1.5, 4.0, e.y)));
}`).replace('#include <color_fragment>', `#include <color_fragment>
vec2 carF = fwidth(vCar.xy);
if (vCar.w > -0.5) {
  const vec2 KAF = vec2(0.75, 0.4330127);
  float px = max(carF.x, carF.y), dogu = step(0.5, vCar.w), tas = 1.0 - smoothstep(0.1, 0.28, px);
  vec2 p = vCar.xy, m1 = floor(p / KAF + 0.5) * KAF, m2 = (floor(p / KAF) + 0.5) * KAF, d1 = p - m1, d2 = p - m2;
  bool ilk = dot(d1, d1) < dot(d2, d2); vec2 orta = ilk ? m1 : m2, d = abs(ilk ? d1 : d2);
  float kenar = 0.2165 - max(d.y, d.x * 0.8660254 + d.y * 0.5), ras = fract(sin(dot(orta, vec2(41.3, 289.1))) * 43758.55);
  float k = mix(carKrem(p, dogu, max(carF * 0.7, vec2(0.02))), carKrem(orta, dogu, vec2(0.001)), tas);
  vec3 ren = mix(${GL('#938d84')}, ${GL('#d2c1a5')}, k) * (1.0 + (ras - 0.5) * 0.2 * tas);
  ren *= mix(0.95, mix(0.5, 1.0, smoothstep(0.003, 0.012 + px, kenar)), 1.0 - smoothstep(0.02, 0.1, px));
  float olukD = abs(vCar.z - ${f1(OLUK)}), oe = max(carF.x * 0.7, 0.004); // yağmur oluğu: beton kenarlı, dibi koyu
  ren = mix(ren, mix(${GL('#6b665d')}, ${GL('#aaa498')}, smoothstep(0.07 - oe, 0.07 + oe, olukD)), 1.0 - smoothstep(0.15 - oe, 0.15 + oe, olukD));
  diffuseColor.rgb *= ren;
}`);
  };
  m.customProgramCacheKey = function () { return (anahtar?.call(this) ?? '') + '|diyadin-parke1'; }; return m;
}
const AW = 1024, AH = 512, HUCRE = { cali: [0, 0, 250, 200], mor: [256, 0, 250, 206], kuru: [512, 0, 190, 200], ay: [0, 230, 256, 256], kafes: [262, 212, 210, 300], yazi: [480, 212, 40, 300], levha: [720, 0, 200, 354] };
function inceAtlas(mobil, gece = false) { // gece: aynı yerleşimde yalnız parlayan parçalar (madalyon, kafes, yazı), kalanı siyah
  const k = (mobil ? 0.5 : 1) * (gece ? 0.5 : 1), [c, g] = tuval(AW * k, AH * k), rs = rast(19); g.scale(k, k); if (gece) { g.fillStyle = '#000'; g.fillRect(0, 0, AW, AH); } else g.clearRect(0, 0, AW, AH); const hucre = (ad, fn) => { const [x, y, w, h] = HUCRE[ad]; g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); g.translate(x, y); fn(w, h); g.restore(); };
  hucre('ay', (w) => { // ay yıldızlı kırmızı madalyon
    const m = w / 2, da = (x, y, q, renk) => { g.fillStyle = renk; g.beginPath(); g.arc(x, y, q, 0, 7); g.fill(); }, K1 = gece ? '#c4101f' : '#c8182a', BY = gece ? '#ffd9d4' : '#f4f0ea'; da(m, m, m - 2, gece ? '#d9962e' : '#8f1520'); da(m, m, m - 13, K1); da(m - 18, m, 58, BY); da(m - 4, m, 46, K1);
    g.fillStyle = BY; g.beginPath(); for (let i = 0; i < 10; i++) { const a = PI + (i * PI) / 5, q = i % 2 ? 11 : 28; g.lineTo(m + 50 + Math.cos(a) * q, m + Math.sin(a) * q); } g.closePath(); g.fill(); });
  hucre('kafes', (w, h) => { // V kafes: aşağı daralan, kenarı kalın, içi oymalı
    const yari = (t) => w * (0.07 + 0.41 * t ** 1.5), Y = (t) => h - 4 - t * (h - 8), hat = (s, e) => { g.beginPath(); for (let i = 0; i <= 14; i++) g.lineTo(w / 2 + s * (yari(i / 14) - e), Y(i / 14)); }; g.strokeStyle = gece ? '#ffae34' : '#3a3f49'; g.save(); g.beginPath(); for (let i = 0; i <= 14; i++) g.lineTo(w / 2 - yari(i / 14), Y(i / 14)); for (let i = 14; i >= 0; i--) g.lineTo(w / 2 + yari(i / 14), Y(i / 14)); g.closePath(); g.clip();
    g.lineWidth = 10; for (let j = 0; j < 7; j++) for (let i = -2; i <= 2; i++) { g.beginPath(); g.arc(w / 2 + (i + (j % 2) / 2) * 52, h - 20 - j * 44, 25, 0, 7); g.stroke(); } g.restore(); g.lineWidth = 15; for (const s of [1, -1]) { hat(s, 7); g.stroke(); } });
  hucre('yazi', (w, h) => { if (!gece) { g.fillStyle = '#23262e'; g.fillRect(0, 0, w, h); } g.fillStyle = '#f2f1ec'; g.textAlign = 'center'; g.font = '800 40px "Barlow SC", Arial, sans-serif'; [...'DİYADİN'].forEach((t, i) => g.fillText(t, w / 2, 40 + i * 41.5, w - 6)); });
  if (!gece) {
    const yaprak = (x, y, b, aci, renk) => { g.save(); g.translate(x, y); g.rotate(aci); g.fillStyle = renk; g.beginPath(); g.ellipse(b * 0.5, 0, b * 0.55, b * 0.4, 0, 0, 7); g.fill(); g.restore(); }, YE = ['#3f6b2c', '#4d7a33', '#35592a', '#5a8a3c'], MO = ['#4a1a24', '#5e2230', '#3b141d', '#74303c'];
    hucre('cali', (w, h) => { for (let i = 0; i < 190; i++) { const a = rs() * PI, q = Math.sqrt(rs()); yaprak(w / 2 + Math.cos(a) * q * w * 0.4, h - 6 - Math.sin(a) * q * h * 0.84, 15 + rs() * 12, rs() * 6.3, YE[Math.floor(rs() * 4)]); } });
    hucre('mor', (w, h) => { g.strokeStyle = '#4a382c'; g.lineWidth = 4; for (let i = 0; i < 7; i++) { g.beginPath(); g.moveTo(w / 2, h); g.quadraticCurveTo(w / 2 + (i - 3) * 14, h * 0.6, w / 2 + (i - 3) * 34, h * (0.2 + Math.abs(i - 3) * 0.09)); g.stroke(); } for (let i = 0; i < 230; i++) { const a = rs() * 6.3, q = Math.sqrt(rs()); yaprak(w / 2 + Math.cos(a) * q * w * 0.42, h * 0.45 + Math.sin(a) * q * h * 0.38, 9 + rs() * 9, rs() * 6.3, MO[Math.floor(rs() * 4)]); } });
    hucre('kuru', (w, h) => { for (let i = 0; i < 60; i++) { const x = w / 2 + (rs() - 0.5) * 50, y = h * (0.05 + rs() * 0.5), d = (rs() - 0.5) * 120; g.strokeStyle = ['#b8923f', '#a07c33', '#8c8a45', '#c9a75a'][i % 4]; g.lineWidth = 3 + rs() * 2; g.beginPath(); g.moveTo(x, h); g.quadraticCurveTo(x + d * 0.2, h * 0.6, Math.min(w - 6, Math.max(6, x + d)), y); g.stroke(); } });
    hucre('levha', (w, h) => { g.fillStyle = '#1f2b24'; g.fillRect(0, 0, w, h); g.textAlign = 'center'; for (const [t, y, px, renk] of [['ÇAY', 0.2, 66, '#f3efe2'], ['TOST', 0.42, 52, '#e3b44c'], ['ÇORBA', 0.62, 46, '#f3efe2'], ['AYRAN', 0.82, 44, '#f3efe2']]) { g.fillStyle = renk; g.font = `800 ${px}px "Barlow SC", Arial, sans-serif`; g.fillText(t, w / 2, h * y + 14, w - 18); } });
  }
  const t = dokuYap(c, false); t.anisotropy = mobil ? 2 : 8; return t;
}
