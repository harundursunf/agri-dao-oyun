// Ağrı Merkez'in yürüme çarşısı (Cumhuriyet Caddesi, 265 m): caddenin eşyası. Döşemeyi sokak.js + tas-doseme.js, cepheyi ve tabelayı mahalle verisi + cadde-tabela.js çizer.
// Kaynak: gündüz yürüyüş videosu (kuzeyden güneye kesintisiz) ve aynı caddenin gece videosu; yalnız bakıldı. Yerler yürüyüş süresinden: kuzey kavşağı 0:58 (s 262),
// cami köşesi 3:04 (s 111), güney ağzı 4:25 (s 0); arası sabit hızla bölündü, bir eşyanın yeri ±4 m oynayabilir.
//   s: caddenin güney ucundan metre. v: eksenin doğusuna metre (− batı).
// Videodan sapan yerler: orta sıra (direk, saksı-bank, çöp kovası) eksende değil 1,6 m doğusunda: yayaların orta şeridi ve batıda 5 m'lik yürüme yolu açık kalsın.
// Cami köşesindeki dubalar videoda yan sokağın ağzında; oyunda o sokaktan araba geçtiği için caddenin iki yanına dizildi. Mısır büfesi kavşakta yer olmadığından
// s 208'deki girintide. Tahmin: dükkân önündeki malların sırası, gece büfe ışığı.
// Gece (kuzeye uçan gece videosu, s 103–260): direk küresi, dükkânların cepheye ve döşemeye vuran renkli ışığı (ISIK_YER, 'carsi_isikyer'), batıda ampul dizisi, dikey ışıklı tabelalar, s 204–217'deki lokantanın kat çizgileri.
//   Işık kaynağı yok: hepsi parlayan yüzey, geceAyarla ile açılır. TAHMİN: s 0–103 arasının ışık renkleri (gece videosunda yok), dikey tabelaların boyu; mavi dikey tabelada marka yerine 'GİYİM' yazar, kırmızı flamaların yazısı okunmadığı için karalamadır. Balon dizisi geçici etkinlik süsüydü, konmadı. Videoda tepeden geçen süs ışığı YOK: { susIsik: true } ile açılır, kapalı gelir.
//   carsiVeri(sehir): dunyaKur'dan önce; dükkânların iş kolunu videodaki sıraya uydurur (genel ad), tenteleri ve güney köşesindeki ağacı ekler.
//   carsiKur(zemin, { mobil, susIsik }) → { grup, geceAyarla, engel, sayi }.  carsiBos(x, z): yabani ot, kaya konmaz.
import * as THREE from './lib/three.module.js';
import { AYAR } from './sahne.js';
import { Orgu, yuzey } from './makine-orgu.js';
import { mankenCiz } from './sokak-esya.js';
import { IS_KOLLARI } from './cadde-tabela.js';
import { sabitAracEkle } from './arac-engel.js';
import { tuval, dokuYap } from './stadyum.js';

// ---------------- eksen (mahalle verisindeki yaya yolu; araclar/merkez-carsi-dene.mjs ikisini karşılaştırır) ----------------
export const EKSEN = [140.97, 96.98, 147.16, 92.2, 147.83, 85.33, 151.62, 77.72, 155.99, 67.71, 158.58, 55.88, 159.46, 43.53, 163.39, 35.3, 166.55, 26.92, 169.71, 18.55, 172.71, 10.33, 179.09, -4.88, 180.12, -6.16, 185.3, -18.26,
  189.22, -27.26, 192.85, -38.06, 195.08, -45.13, 197.9, -52.29, 198.96, -55.33, 202.5, -62.42, 205.16, -69.19, 206.46, -71.45, 210.04, -80.93, 212.71, -91.19, 216.01, -98.83, 218.73, -106.53, 221.72, -114.13, 224.32, -121.81, 227.78, -130.01, 231.07, -138.34, 235.67, -147.98];
const N = EKSEN.length / 2, UZ = [0], YONU = [];
for (let i = 1; i < N; i++) UZ.push(UZ[i - 1] + Math.hypot(EKSEN[i * 2] - EKSEN[i * 2 - 2], EKSEN[i * 2 + 1] - EKSEN[i * 2 - 1]));
for (let i = 0; i < N; i++) { const a = Math.max(0, i - 1) * 2, b = Math.min(N - 1, i + 1) * 2, tx = EKSEN[b] - EKSEN[a], tz = EKSEN[b + 1] - EKSEN[a + 1], l = Math.hypot(tx, tz); YONU.push([tx / l, tz / l]); }
export const CARSI_BOY = UZ[N - 1], CARSI = { ad: 'Cumhuriyet Caddesi', x: 188, z: -25, r: 140 };
export function carsiYer(s, v = 0) { // (s, v) → { x, z, tx, tz }; t kuzeye
  let i = 1; while (i < N - 1 && UZ[i] < s) i++; const t = (s - UZ[i - 1]) / (UZ[i] - UZ[i - 1]), u = Math.max(0, Math.min(1, t)), [ax, az] = YONU[i - 1], [bx, bz] = YONU[i];
  let tx = ax + (bx - ax) * u, tz = az + (bz - az) * u; const l = Math.hypot(tx, tz); tx /= l; tz /= l;
  return { x: EKSEN[i * 2 - 2] + (EKSEN[i * 2] - EKSEN[i * 2 - 2]) * t - tz * v, z: EKSEN[i * 2 - 1] + (EKSEN[i * 2 + 1] - EKSEN[i * 2 - 1]) * t + tx * v, tx, tz };
}
export function carsiSv(x, z) { // en yakın eksen parçasına göre [s, v]
  let d = Infinity, s = 0, v = 0;
  for (let i = 1; i < N; i++) { const ax = EKSEN[i * 2 - 2], az = EKSEN[i * 2 - 1], l = UZ[i] - UZ[i - 1], tx = (EKSEN[i * 2] - ax) / l, tz = (EKSEN[i * 2 + 1] - az) / l, t = Math.max(0, Math.min(l, (x - ax) * tx + (z - az) * tz)), dx = x - ax - tx * t, dz = z - az - tz * t, q = dx * dx + dz * dz; if (q < d) { d = q; s = UZ[i - 1] + t; v = Math.sign(dz * tx - dx * tz) * Math.sqrt(q); } }
  return [s, v];
}
const KUTU = [126, 246, -153, 102], kutuda = (x, z) => x > KUTU[0] && x < KUTU[1] && z > KUTU[2] && z < KUTU[3];
export const carsiBos = (x, z) => { if (!kutuda(x, z)) return false; const [s, v] = carsiSv(x, z); return s > 0 && s < CARSI_BOY && Math.abs(v) < 6.9; };

// ---------------- yerleşim ----------------
export const ORTA = 1.6;
const DIREK = [31, 55, 79, 103, 135, 156, 177, 198, 219, 240], KOVA = [31, 55, 135, 156, 177, 219, 240], TAKIM = [69, 123, 170, 187, 213, 251];
// [tür, s, v, (ek dönüş), (ayar)]; ortadakilerin önü güneye, kenardakilerin önü caddeye bakar
export const ESYA = [
  ...DIREK.map((s) => ['direk', s, ORTA]), ...KOVA.map((s) => ['kova', s + 0.8, ORTA]),
  ...TAKIM.flatMap((s) => [['saksi', s - 1.56, ORTA], ['bank', s, ORTA], ['saksi', s + 1.56, ORTA]]),
  // ayaklı levhalar
  ['levha', 38, 2.1, 0.12, 'cay'], ['levha', 194, ORTA, -0.1, 'indirim'], ['levha', 127, -4.75, 0, 'dondurma'], ['levha', 241.9, ORTA, 0.1, 'kilif'],
  // elektrik dolapları
  ['dolap', 145.2, -5.5], ['dolap', 203, 5.6], ['dolap', 230.3, 5.13], ['dolap', 257.2, 5.13],
  // büfe ve arabalar
  ['bufe', 208.6, 6.3], ['misir', 246.4, ORTA, Math.PI / 2], ['simit', 104.3, 6.35], ['elarabasi', 204.9, 6.0],
  ['sandik', 259, -5.0], ['sogutucu', 198, 5.02],
  // dükkân önleri (kapı açıklığı boş kalır; kapıların yeri bina.js'teki vitrin bölmesinden)
  ['valiz', 64.0, -5.35], ['canta', 68.2, -5.8], ['oyuncak', 72.8, -5.6], ['kutular', 102.85, -5.75],
  ['stant', 220.1, 5.05, 0.2, 0], ['stant', 221.1, 5.05, -0.3, 1], ['stant', 223.9, 5.05, 0.1, 1], ['stant', 224.8, 5.05, -0.2, 0],
  ['aski', 150, -5.42, 0, 0], ['aski', 163.6, -5.15, 0, 4], ['aski', 91, -6.05, 0, 2], ['aski', 160.6, 5.75, 0, 5], ['aski', 234, 5.2, 0, 1],
  ['manken', 17.2, -5.5], ['manken', 26, -6.6], ['manken', 240.3, -5.05], ['manken', 241.1, -5.05],
  ['masa', 231.3, -4.98],
  ['flama', 187.2, 5.0, Math.PI / 2], ['flama', 199, 5.0, Math.PI / 2], // yalnız gece videosunda
  ['bisiklet', 243.9, -4.95, Math.PI / 2, '#b3241f'], ['bisiklet', 199.4, ORTA, 0.12, '#23262a'],
];
// Dubalar: 1,68 m'de bir (arası 1,55 m); araba (en az 1,56 m) sığmaz, yürüyen geçer. Yayaların 0 ve ±3,5 m'deki şeritleri iki dubanın ortasına gelir.
// v: dubalar; sinir: iki uçtaki duvar ya da meydan kenarı (araba durduran şerit oraya kadar)
const ORTAK = [-4.2, -2.52, -0.84, 0.84, 2.52, 4.2];
export const DUBA = [
  { ad: 'güney ağzı', tur: 'celik', s: 10, cer: [147.35, 90.2, 0, -1], v: [-12.15, -10.6, -9.05, -7.45, -5.85, ...ORTAK], sinir: [-13.4, 5.7], ic: 1 }, // dizi eksene değil bulvara koşut; batısı otelin duvarına kadar
  { ad: 'cami köşesi, güney', tur: 'kara', s: 105.5, v: [-5.7, ...ORTAK, 5.7, 7.1], sinir: [-6.8, 8.3], ic: -1 },
  { ad: 'cami köşesi, kuzey', tur: 'kara', s: 117.7, v: [-5.4, ...ORTAK, 5.6], sinir: [-6.1, 6.7], ic: 1 },
  { ad: 'kuzey kavşağı', tur: 'kara', s: 255.9, v: ORTAK, sinir: [-5.6, 5.7], ic: -1 }, // ic: çarşının içi hangi yönde (+1 kuzey)
];
export const dubaYer = (D, v, d = 0) => { const [x, z, tx, tz] = D.cer ?? Object.values(carsiYer(D.s)); return { x: x + tx * d - tz * v, z: z + tz * d + tx * v, tx, tz }; }; // dizinin çerçevesi: v enine, d çarşı boyunca
const SUS = [[25, -6.9, 6.2], [47, -6.5, 6.4], [62, -5.6, 6.4], [75.6, -5.5, 7], [90, -6.5, 7.5], [120, -5.7, 6.2], [131.7, -5.4, 5.5], [150, -5.8, 6.5], [165, -5.4, 5.9], [180, -5.3, 5.6], [195, -7.5, 5.3], [215.5, -6.9, 5.4], [226, -5.4, 5.4], [236, -5.4, 5.6], [248.5, -6.6, 5.5]]; // [s, batı cephesi, doğu cephesi]

// ---------------- veri: iş kolları, tente, ağaç ----------------
// videodaki dükkânların genel iş kolu; gerçek adlar yazılmaz. [s, iş kolu]
const BATI = [[8, 'GİYİM'], [13, 'TEKSTİL'], [17, 'GİYİM'], [21, 'AYAKKABI'], [25, 'GİYİM'], [31, 'LOKANTA'], [38, 'ÇOCUK GİYİM'], [43, 'TELEFON'], [48, 'KUYUMCU'], [53, 'TELEFON'], [57, 'ECZANE'], [61, 'GİYİM'], [66, 'TEKSTİL'], [72, 'ÇOCUK GİYİM'], [78, 'HALI · PERDE'], [83, 'GİYİM'], [90, 'SPOR GİYİM'], [98, 'PASTANE'], [102, 'AYAKKABI'], [106, 'CAFE'],
  [118, 'KUYUMCU'], [122, 'PASTANE'], [130, 'TELEFON'], [134, 'GİYİM'], [142, 'AYAKKABI'], [146, 'TEKSTİL'], [150, 'GİYİM'], [153, 'KUYUMCU'], [158, 'ÇOCUK GİYİM'], [163, 'GİYİM'], [168, 'TELEFON'], [175, 'SİGORTA'], [181, 'KUYUMCU'], [185, 'TELEFON'], [191, 'GİYİM'], [195, 'LOKANTA'], [205, 'KUYUMCU'], [210, 'LOKANTA'], [215, 'KUYUMCU'], [220, 'GİYİM'],
  [226, 'TELEFON'], [231, 'ZÜCCACİYE'], [236, 'LOKANTA'], [241, 'GİYİM'], [244, 'TELEFON'], [250, 'KUYUMCU'], [258, 'PASTANE']];
const DOGU = [[117, 'SİGORTA'], [121, 'OPTİK'], [126, 'TELEFON'], [133, 'GİYİM'], [138, 'KIRTASİYE'], [147, 'KURUYEMİŞ'], [152, 'BEYAZ EŞYA'], [157, 'GİYİM'], [161, 'SPOR GİYİM'], [166, 'AYAKKABI'], [173, 'KUAFÖR'], [178, 'GİYİM'], [182, 'ÇOCUK GİYİM'], [191, 'GİYİM'], [194, 'ECZANE'], [198, 'TELEFON'], [213, 'FIRIN'], [216, 'KUYUMCU'], [221, 'TEKSTİL'], [225, 'ZÜCCACİYE'],
  [231, 'GİYİM'], [235, 'GİYİM'], [239, 'TAVUK DÖNER'], [247, 'BERBER'], [252, 'TEKSTİL'], [257, 'GİYİM']];
const TENTE = [[1, 214.5, '#2f5a45'], [1, 121, null], [1, 135, null], [1, 157, '#c9bda2'], [1, 177, null], [1, 223, '#8f2f36'], [-1, 210, '#e6dcc4'], [-1, 219, '#e6dcc4'], [-1, 153, '#e6dcc4'], [-1, 166, null], [-1, 192, '#3a4a44']]; // [yan, s, renk]; null: tente yok
const AGAC = [131.6, 92.6, 1, 6.2]; // otelin bulvara bakan köşesindeki sokak ağacı
let CEPHE = []; // caddeye bakan dükkân yüzleri: [ax, az, cx, cz, nx, nz, s, yan, dükkân sayısı, dükkân yüksekliği, balkon, taban]; gece ışığı için
// çarşının iki ucunda ona değen araba yolları: [ax, az, bx, bz, yarı en]. Yaya yolunun ucu bu yolların ortasına kadar girer; araba orada görünmeyen bir şeye çarpıyordu
let UC = []; const UC_PAY = 14;
function uclar(sehir) {
  const c = (sehir.yollar ?? []).find((y) => y.s === 'yaya' && y.ad === 'Cumhuriyet Caddesi'); if (!c) return []; const L = [];
  for (const [ux, uz] of [c.p.slice(0, 2), c.p.slice(-2)]) for (const y of sehir.yollar) if (y.s !== 'yaya') for (let i = 2; i < y.p.length; i += 2) if (parcaUzak(ux, uz, y.p[i - 2], y.p[i - 1], y.p[i], y.p[i + 1]) < 6) L.push([y.p[i - 2], y.p[i - 1], y.p[i], y.p[i + 1], y.g / 2 + 0.35, ux, uz]);
  return L;
}
const parcaUzak = (x, z, ax, az, bx, bz) => { const ex = bx - ax, ez = bz - az, t = Math.min(1, Math.max(0, ((x - ax) * ex + (z - az) * ez) / (ex * ex + ez * ez || 1))); return Math.hypot(ax + ex * t - x, az + ez * t - z); };
const ucYolu = (x, z) => UC.some(([ax, az, bx, bz, g, ux, uz]) => Math.abs(x - ux) < UC_PAY && Math.abs(z - uz) < UC_PAY && parcaUzak(x, z, ax, az, bx, bz) < g);
export function carsiVeri(sehir) {
  if (!Array.isArray(sehir?.binalar) || sehir.merkezCarsi) return 0; CEPHE = []; UC = uclar(sehir); const ADLAR = new Set(IS_KOLLARI.map((k) => k[0])); let n = 0;
  for (const b of sehir.binalar) {
    const E = b.ek, p = b.p; if (!E?.caddeTabela || !Array.isArray(E.onYuz) || !p || !kutuda(p[0], p[1])) continue;
    // cadde-tabela.js ile aynı sıra: ön yüzler, her yüzde dışarıdan bakınca soldan sağa ~5,1 m'lik dükkânlar
    const m = p.length / 2; let alan = 0; for (let i = 0; i < m; i++) { const j = (i + 1) % m; alan += p[i * 2] * p[j * 2 + 1] - p[j * 2] * p[i * 2 + 1]; } const yon = alan > 0 ? 1 : -1, adlar = []; let once = '', cadde = null;
    for (const e of E.onYuz) {
      const j = (e + 1) % m; let a = [p[e * 2], p[e * 2 + 1]], c = [p[j * 2], p[j * 2 + 1]]; const L = Math.hypot(c[0] - a[0], c[1] - a[1]); if (L < 2.6) continue;
      const nx = (yon * (c[1] - a[1])) / L, nz = (-yon * (c[0] - a[0])) / L; if ((c[0] - a[0]) * nz - (c[1] - a[1]) * nx < 0) [a, c] = [c, a]; const kac = Math.max(1, Math.round((L - 0.4) / 5.1));
      for (let i = 0; i < kac; i++) {
        const t = (i + 0.5) / kac, x = a[0] + (c[0] - a[0]) * t, z = a[1] + (c[1] - a[1]) * t, [s, v] = carsiSv(x, z), q = carsiYer(s), one = Math.abs(v) < 12 && (-q.tz * nx + q.tx * nz) * v < -0.5 * Math.abs(v);
        const liste = v > 0 ? DOGU : BATI, sira = one ? [...liste].sort((A, B) => Math.abs(A[0] - s) - Math.abs(B[0] - s)).map((k) => k[1]) : [IS_KOLLARI[(Math.round(Math.abs(x * 7 + z * 13)) + i) % IS_KOLLARI.length][0], 'TERZİ'];
        const ad = sira.find((k) => ADLAR.has(k) && k !== once) ?? 'GİYİM'; adlar.push(once = ad); if (one) { cadde ??= [Math.sign(v), s, L]; if (!i) CEPHE.push([...a, ...c, nx, nz, s, Math.sign(v), kac, E.dYuk ?? 3.8, !!E.balkon, p]); }
      }
    }
    if (!cadde) continue; E.dukkanlar = adlar; n++;
    const T = TENTE.find((q) => q[0] === cadde[0] && Math.abs(q[1] - cadde[1]) < cadde[2] * 0.6 + 2); if (T) { E.tente = !!T[2]; if (T[2]) E.tenteRenk = T[2]; }
  }
  if (n) { (sehir.mahalleAgac ??= []).push([...AGAC]); sehir.merkezCarsi = true; } return n;
}

// ---------------- eşya çizimleri: +Z ön, taban y = 0 ----------------
const R = {}, r = (h) => (R[h] ??= yuzey(h, 0.6, 0, 0)), PI = Math.PI, DIK = [0, 0, 0, 0, 0, PI / 2];
const AHSAP = '#5b2f22', AHSAP2 = '#6d3a29', DEMIR = '#2c3233', DIREK_R = '#46514f', ALTIN = '#a9853c';
const rast = (t) => () => { t = (Math.imul(t, 1664525) + 1013904223) >>> 0; return t / 4294967296; };
const sf = { pah: 0 };
const bag = (o, ad, w, h, t) => o.levha(ad, w, h, t); // atlas hücresi
const CIZ = {
  direk(o) { // çift kollu süslü direk, tepesinde küre (videoda gündüz mavi levha, gece ışıklı küre; arması çizilmez)
    const D = r(DIREK_R), A = r(ALTIN), m = o.az;
    o.torna(D, m ? [[0, 0], [0, 0.26], [0.1, 0.24], [0.42, 0.14], [2.4, 0.1], [2.42, 0.07], [6.95, 0.05], [6.95, 0]] : [[0, 0], [0, 0.27], [0.07, 0.27], [0.12, 0.2], [0.34, 0.165], [0.38, 0.185], [0.44, 0.14], [2.36, 0.105], [2.38, 0.13], [2.46, 0.13], [2.5, 0.078], [5.2, 0.062], [5.22, 0.09], [5.32, 0.09], [5.34, 0.06], [6.95, 0.05], [6.95, 0]], m ? 7 : 8, DIK);
    if (!m) for (const y of [0, PI / 4]) for (const z of [1, -1]) o.kutu(A, 0.13, 0.13, 0.012, [0, 1.55, z * 0.125, 0, 0, y], sf);
    o.iki((q) => {
      q.boru(D, [[0.04, 6.5, 0], [0.7, 6.66, 0], [1.72, 6.84, 0]], 0.034, m ? 4 : 5, m ? 2 : 4);
      q.boru(D, [[0.05, 5.28, 0], [0.26, 5.7, 0], [0.52, 6.25, 0], [1.2, 6.72, 0]], 0.028, m ? 4 : 5, m ? 4 : 8);
      if (!m) { q.geo(D, new THREE.TorusGeometry(0.15, 0.017, 3, 8), [0.27, 6.28, 0]); q.geo(A, new THREE.TorusGeometry(0.07, 0.014, 3, 8), [0.27, 6.28, 0]); q.geo(D, new THREE.TorusGeometry(0.09, 0.015, 3, 7), [0.68, 6.54, 0]); q.cubuk(D, [0.09, 5.26, 0], [0.09, 4.9, 0], 0.012, 0.022, 6, true); }
      q.kutu(r('#3a4143'), 0.56, 0.07, 0.2, [1.86, 6.87, 0, 0, 0, 0.1], sf); q.isik.kutu(r('#ffffff'), 0.42, 0.02, 0.14, [1.88, 6.828, 0, 0, 0, 0.1], sf);
    });
    o.isik.geo(r('#ffffff'), m ? new THREE.OctahedronGeometry(0.24, 1) : new THREE.IcosahedronGeometry(0.24, 1), [0, 7.2, 0]); if (!m) o.geo(D, new THREE.TorusGeometry(0.25, 0.034, 3, 10), [0, 7.2, 0]); // gece videosunda iri, koyu çemberli
  },
  saksi(o, _, rs) { // ahşap kaplı büyük saksı, içinde yuvarlak budanmış şimşir
    const m = o.az, K = r('#241b18'); if (!m) o.kutu(K, 0.94, 0.76, 0.94, [0, 0.38, 0], sf);
    if (m) o.kutu(r(AHSAP), 1.0, 0.74, 1.0, [0, 0.39, 0], sf); else for (let i = 0; i < 5; i++) o.kutu(r(i % 2 ? AHSAP : AHSAP2), 1.0, 0.118, 1.0, [0, 0.15 + i * 0.138, 0], sf);
    if (!m) for (const [x, z] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) o.kutu(K, 0.07, 0.72, 0.07, [x * 0.485, 0.4, z * 0.485], sf);
    for (const s of [1, -1]) { o.kutu(r(AHSAP2), 1.12, 0.055, 0.13, [0, 0.8, s * 0.495], sf); o.kutu(r(AHSAP2), 0.13, 0.055, 0.86, [s * 0.495, 0.8, 0], sf); }
    o.kutu(r('#4a3a2b'), 0.88, 0.02, 0.88, [0, 0.77, 0], sf); if (!m) for (const s of [1, -1]) o.silindir(r('#a9ada6'), 0.06, 0.012, 12, [0, 0.46, s * 0.505, 0, PI / 2, 0], sf);
    const g = new THREE.IcosahedronGeometry(1, m ? 1 : 2), P = g.attributes.position, Y = ['#2f5a24', '#35622a', '#3b692d', '#2b5422'].map(r), it = (x, y, z) => { const k = 0.4 * (1 + 0.12 * Math.sin(x * 9 + y * 7) * Math.cos(z * 8 + x * 5)); return [x * k * 1.04, 1.12 + y * k, z * k * 1.04]; };
    for (let i = 0; i < P.count; i += 3) { const q = [0, 1, 2].map((k) => [P.getX(i + k), P.getY(i + k), P.getZ(i + k)]); o.uc(...q.map((c) => it(...c)), ...q, Y[Math.floor(rs() * 4)]); }
  },
  bank(o) { // iki saksı arasındaki oturak (boyu Z'de)
    for (const x of [-0.15, 0, 0.15]) o.kutu(r(x ? AHSAP2 : AHSAP), 0.135, 0.05, 1.96, [x, 0.47, 0], sf); for (const z of [-0.72, 0.72]) { o.kutu(r(DEMIR), 0.4, o.az ? 0.44 : 0.05, 0.06, [0, o.az ? 0.22 : 0.42, z], sf); if (!o.az) for (const x of [-0.16, 0.16]) o.kutu(r(DEMIR), 0.05, 0.4, 0.06, [x, 0.2, z], sf); }
  },
  kova(o) { // çıtalı çöp kovası, köşelerinde kıvrık uçlu demir
    const m = o.az; o.kutu(r('#1f1a18'), 0.38, 0.72, 0.38, [0, 0.46, 0], sf); if (m) o.kutu(r(AHSAP), 0.45, 0.66, 0.45, [0, 0.46, 0], sf);
    else for (let y = 0; y < 4; y++) o.yer([0, 0, 0, 0, (y * PI) / 2, 0], () => { for (let i = -2; i < 3; i++) o.kutu(r(i % 2 ? AHSAP : AHSAP2), 0.068, 0.74, 0.022, [i * 0.082, 0.5, 0.215], sf); });
    for (const [x, z] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) { o.kutu(r(DEMIR), 0.035, 0.94, 0.035, [x * 0.225, 0.47, z * 0.225], sf); if (!m) o.geo(r(DEMIR), new THREE.TorusGeometry(0.035, 0.012, 3, 7), [x * 0.25, 0.95, z * 0.25, 0, (x * z * PI) / 4, 0]); }
  },
  celik(o) { o.dikey(r('#74787a'), 0.17, 0.02, o.az ? 9 : 12, 0, 0.01, 0, sf); o.dikey(r('#8f9496'), 0.11, 0.68, o.az ? 9 : 12, 0, 0.36, 0, { pah: o.az ? 0 : 0.012 }); if (!o.az) o.dikey(r('#6b6f71'), 0.112, 0.03, 12, 0, 0.62, 0, sf); },
  kara(o) { o.dikey(r('#1c1e20'), 0.062, 0.78, o.az ? 6 : 8, 0, 0.39, 0, { pah: o.az ? 0 : 0.01 }); for (const y of o.az ? [0.66] : [0.6, 0.71]) o.dikey(r('#b8322b'), 0.0635, o.az ? 0.08 : 0.045, o.az ? 6 : 8, 0, y, 0, sf); if (!o.az) o.dikey(r('#1c1e20'), 0.1, 0.015, 8, 0, 0.0075, 0, sf); },
  flama(o) { // yuvarlak ayaklı kırmızı yelken flama
    o.dikey(r('#2a2c2e'), 0.19, 0.05, o.az ? 7 : 10, 0, 0.025, 0, sf); o.kutu(r('#c9ccc9'), 0.03, 2.85, 0.03, [-0.31, 1.45, 0], sf); o.kutu(r('#8f1a17'), 0.6, 2.2, 0.012, [0, 1.75, 0], sf); for (const y of [0, PI]) o.yer([0, 1.75, 0, 0, y, 0], () => bag(o, 'flama', 2.2, 0.6, [0, 0, 0.008, 0, 0, PI / 2]));
  },
  levha(o, ad) { // iki yüzlü ayaklı levha
    for (const s of [1, -1]) o.yer([0, 0, 0, 0, s > 0 ? 0 : PI, 0], () => o.yer([0, 0.55, 0.19, -0.24], () => { o.kutu(r('#1d1f21'), 0.62, 1.1, 0.03, [0, 0, 0], sf); bag(o, ad, 0.56, 0.96, [0, 0.03, 0.0165]); }));
  },
  dolap(o) { o.kutu(r('#8b9290'), 0.86, 1.22, 0.36, [0, 0.67, 0], { pah: 0.015 }); o.kutu(r('#767d7b'), 0.92, 0.05, 0.42, [0, 1.3, 0], sf); o.kutu(r('#6a6f6e'), 0.8, 0.08, 0.32, [0, 0.04, 0], sf); bag(o, 'dolap', 0.8, 1.14, [0, 0.67, 0.182]); },
  bufe(o) { // bardakta mısır büfesi: ışıklı camlı kulübe
    const K = r('#b3302a'), B = r('#e9e6dc'); o.kutu(r('#77706a'), 1.96, 0.1, 1.36, [0, 0.05, 0], sf); o.kutu(r('#d8a526'), 1.9, 0.92, 1.3, [0, 0.56, 0], { pah: 0.02 }); bag(o, 'misirBant', 1.84, 0.4, [0, 0.66, 0.652]); o.iki((q) => bag(q, 'misirBant', 1.24, 0.27, [0.952, 0.66, 0, 0, PI / 2, 0]));
    for (const [x, z] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) o.kutu(B, 0.06, 1.1, 0.06, [x * 0.92, 1.57, z * 0.62], sf); o.kutu(r('#e3ded0'), 1.8, 1.08, 0.03, [0, 1.56, -0.62], sf); bag(o, 'misirIc', 1.8, 0.96, [0, 1.58, 0.6]); o.iki((q) => bag(q, 'misirIc', 1.2, 0.96, [0.9, 1.58, 0, 0, PI / 2, 0]));
    o.kutu(B, 2.0, 0.05, 0.34, [0, 1.06, 0.72], sf); o.kutu(K, 2.1, 0.26, 1.56, [0, 2.22, 0.03], { pah: 0.02 }); bag(o, 'misirBant', 1.06, 0.23, [0, 2.22, 0.814]);
  },
  misir(o) { // köz mısır arabası: dört teker, sarı gövde, tepsi
    const G = r('#d9a021'), K = r('#23262a'); o.kutu(G, 1.6, 0.62, 0.8, [0, 0.72, 0], { pah: 0.02 }); o.kutu(r('#a9adae'), 1.7, 0.05, 0.9, [0, 1.055, 0], sf); for (const s of [1, -1]) bag(o, 'kozBant', 1.5, 0.375, [0, 0.74, s * 0.403, 0, s > 0 ? 0 : PI, 0]);
    for (const x of [-0.56, 0.56]) for (const z of [-0.36, 0.36]) o.silindir(K, 0.2, 0.05, 14, [x, 0.2, z, 0, PI / 2, 0], sf); o.kutu(r('#3a3532'), 0.8, 0.1, 0.6, [-0.34, 1.12, 0], sf); for (let i = 0; i < 5; i++) o.cubuk(r(i % 2 ? '#e0b83a' : '#c98f2a'), [-0.62 + i * 0.14, 1.2, -0.2], [-0.6 + i * 0.14, 1.2, 0.2], 0.035, 0.022, 7, true);
    o.boru(K, [[0.8, 0.95, -0.34], [1.02, 1.0, -0.34], [1.02, 1.0, 0.34], [0.8, 0.95, 0.34]], 0.02, 5, 9, true); o.kutu(r('#e8e3d6'), 0.4, 0.26, 0.5, [0.46, 1.2, 0], sf);
  },
  simit(o) { // mavi kemer tenteli süt mısır arabası
    const B = r('#e8e7e0'), M = r('#2769ae'); o.kutu(B, 1.5, 0.72, 0.76, [0, 0.72, 0], { pah: 0.02 }); o.kutu(M, 1.52, 0.14, 0.78, [0, 0.46, 0], sf); o.kutu(r('#b4b8b8'), 1.58, 0.04, 0.86, [0, 1.1, 0], sf); bag(o, 'misirBant', 1.36, 0.29, [0, 0.78, 0.383]);
    for (const x of [-0.5, 0.5]) for (const z of [-0.34, 0.34]) o.silindir(r('#1f2123'), 0.19, 0.05, 12, [x, 0.19, z, 0, PI / 2, 0], sf); for (const x of [-0.7, 0.7]) for (const z of [-0.34, 0.34]) o.kutu(B, 0.035, 1.0, 0.035, [x, 1.62, z], sf);
    const n = o.az ? 5 : 8, w = 0.92; for (let i = 0; i < n; i++) { const a = -1 + (2 * i) / n, b = -1 + (2 * (i + 1)) / n, y = (t) => 2.08 + 0.3 * (1 - t * t), A = [a * w, y(a)], C = [b * w, y(b)], l = Math.hypot(C[0] - A[0], C[1] - A[1]), nn = [(A[1] - C[1]) / l, (C[0] - A[0]) / l, 0], q = [[A[0], A[1], 0.52], [C[0], C[1], 0.52], [C[0], C[1], -0.52], [A[0], A[1], -0.52]], f = nn.map((k) => -k); o.dort(...q, nn, nn, nn, nn, M); o.dort(...q, f, f, f, f, r('#d9dde0')); for (const s of [1, -1]) { const h = [0, 0, s]; o.dort([A[0], 2.02, s * 0.52], [C[0], 2.02, s * 0.52], [C[0], C[1], s * 0.52], [A[0], A[1], s * 0.52], h, h, h, h, M); o.dort([A[0], 2.02, s * 0.515], [C[0], 2.02, s * 0.515], [C[0], C[1], s * 0.515], [A[0], A[1], s * 0.515], [0, 0, -s], [0, 0, -s], [0, 0, -s], [0, 0, -s], r('#d9dde0')); } }
    bag(o, 'misirBant', 0.96, 0.208, [0, 2.16, 0.524]); o.dikey(r('#c9cccc'), 0.17, 0.2, 14, -0.3, 1.22, 0, { pah: 0.01 }); o.dikey(r('#c9cccc'), 0.13, 0.16, 12, 0.18, 1.2, 0.05, { pah: 0.01 }); o.dikey(r('#e3c044'), 0.115, 0.012, 12, 0.18, 1.285, 0.05, sf);
  },
  elarabasi(o, _, rs) { // iki büyük tekerli tahta el arabası, üstünde kutular
    const M = r('#2f74a3'); o.kutu(r('#8a6a45'), 1.7, 0.05, 0.86, [0, 0.76, 0], sf); for (const s of [1, -1]) { o.kutu(M, 1.74, 0.13, 0.035, [0, 0.83, s * 0.43], sf); o.kutu(M, 0.035, 0.13, 0.86, [s * 0.86, 0.83, 0], sf); o.cubuk(r('#7a5c3a'), [0.8, 0.74, s * 0.3], [1.35, 0.92, s * 0.3], 0.025, 0.022, 6, true); }
    for (const z of [0.47, -0.47]) { o.torna(r('#26282a'), [[-0.025, 0.31], [-0.025, 0.36], [0.025, 0.36], [0.025, 0.31], [-0.025, 0.31]], o.az ? 14 : 18, [-0.25, 0.36, z, 0, PI / 2, 0]); for (let i = 0; i < (o.az ? 2 : 4); i++) o.kutu(r('#9a7b52'), 0.62, 0.03, 0.022, [-0.25, 0.36, z, 0, 0, (i * PI) / 4], sf); } o.kutu(r('#3a3d3f'), 0.05, 0.05, 0.96, [-0.25, 0.36, 0], sf); for (const s of [1, -1]) o.kutu(r('#7a5c3a'), 0.05, 0.4, 0.05, [-0.25, 0.56, s * 0.34], sf); o.kutu(r('#7a5c3a'), 0.05, 0.74, 0.05, [0.74, 0.37, 0], sf);
    const C = ['#c9a877', '#e7e3da', '#b99360', '#dcdfe1', '#c7503d', '#d6c9b0']; for (let i = 0; i < 9; i++) o.kutu(r(C[i % 6]), 0.36, 0.14 + rs() * 0.14, 0.3, [-0.62 + (i % 4) * 0.4, 0.86 + (i > 7 ? 0.2 : 0), (i % 2 ? 0.2 : -0.2), 0, (rs() - 0.5) * 0.4, 0], sf);
  },
  sandik(o) { o.kutu(r('#c02f2b'), 1.26, 0.66, 0.6, [0, 0.42, 0], { pah: 0.03 }); o.kutu(r('#eceae6'), 1.3, 0.09, 0.64, [0, 0.79, 0], sf); o.kutu(r('#2b3a43'), 1.14, 0.02, 0.5, [0, 0.845, 0], sf); o.kutu(r('#d9dcdc'), 0.03, 0.03, 0.5, [0, 0.86, 0], sf); bag(o, 'dondurmaBant', 1.16, 0.45, [0, 0.44, 0.302]); for (const x of [-0.5, 0.5]) o.kutu(r('#1f2123'), 0.08, 0.1, 0.4, [x, 0.05, 0], sf); }, // dondurma dolabı
  sogutucu(o) { o.kutu(r('#b3261f'), 0.66, 1.86, 0.58, [0, 0.97, 0], { pah: 0.02 }); o.kutu(r('#26282a'), 0.6, 0.06, 0.5, [0, 0.03, 0], sf); bag(o, 'icecek', 0.6, 1.76, [0, 0.98, 0.292]); },
  valiz(o) { // iki sıra tekerlekli valiz, küçükten büyüğe
    const C = ['#8c1f33', '#2c3036', '#8f979c', '#1f4a73', '#a12c3c', '#3b3f45', '#59626a', '#7a1b2c', '#23272c', '#2f7f7a'];
    for (let k = 0; k < 2; k++) for (let i = 0; i < 4; i++) { const h = [0.72, 0.62, 0.54, 0.62, 0.5][(i + k * 2) % 5], x = -0.78 + i * 0.52, z = k ? 0.17 : -0.17, y = 0.05 + h / 2; o.kutu(r(C[(i + k * 5) % 10]), 0.42, h, 0.24, [x, y, z, 0, (i % 2 ? 1 : -1) * 0.06, 0], { pah: 0.035 }); if (o.az) continue; for (const dx of [-0.12, 0, 0.12]) o.kutu(r('#1d2023'), 0.014, h * 0.8, 0.246, [x + dx, y, z, 0, (i % 2 ? 1 : -1) * 0.06, 0], sf); for (const dx of [-0.09, 0.09]) o.kutu(r('#b9bdbf'), 0.014, 0.2, 0.014, [x + dx, 0.05 + h + 0.1, z - 0.06], sf); o.kutu(r('#1d2023'), 0.21, 0.03, 0.03, [x, 0.05 + h + 0.2, z - 0.06], sf); for (const dx of [-0.15, 0.15]) o.kutu(r('#17191b'), 0.05, 0.05, 0.2, [x + dx, 0.025, z], sf); }
  },
  canta(o) { // dükkân önünde borudan sarkan sırt çantaları, altta alçak tezgâh
    const C = ['#22252a', '#c63d6a', '#2a4e86', '#d97a2b', '#4a4e55', '#8a2f8f', '#2f7a58', '#c8c4ba']; for (const x of [-1.35, 1.35]) o.kutu(r('#9da1a3'), 0.035, 2.12, 0.035, [x, 1.06, 0], sf); o.kutu(r('#9da1a3'), 2.76, 0.035, 0.035, [0, 2.1, 0], sf);
    for (let i = 0; i < 8; i++) { const x = -1.18 + i * 0.337, y = i % 2 ? 1.72 : 1.8; o.kutu(r(C[i]), 0.27, 0.4, 0.17, [x, y, 0.02], { pah: 0.045 }); o.kutu(r(C[(i + 3) % 8]), 0.19, 0.17, 0.05, [x, y - 0.08, 0.12], sf); o.kutu(r('#17191b'), 0.03, 2.08 - y - 0.18, 0.02, [x, (2.08 + y + 0.18) / 2, 0], sf); }
    o.kutu(r('#8d6f4c'), 2.3, 0.05, 0.42, [0, 0.62, 0], sf); for (const x of [-1.05, 1.05]) o.kutu(r('#6d5539'), 0.06, 0.6, 0.36, [x, 0.3, 0], sf); for (let i = 0; i < 6; i++) o.kutu(r(C[(i * 3 + 1) % 8]), 0.3, 0.2, 0.26, [-0.92 + i * 0.37, 0.745, 0, 0, i % 2 ? 0.2 : -0.15, 0], { pah: 0.04 });
  },
  oyuncak(o) { // şişme binek hayvanlar ve toplar
    const m = o.az, K = new THREE.SphereGeometry(1, m ? 6 : 9, m ? 4 : 6); for (const [x, A, B, y] of [[-0.45, '#2e7fd0', '#e9eef2', 0.25], [0.5, '#3fae3a', '#d8443a', -0.3]]) o.yer([x, 0, 0, 0, y, 0], () => { const G = r(A), S = r(B); o.geo(G, K, [0, 0.38, 0], [0.17, 0.17, 0.29]); o.geo(G, K, [0, 0.68, 0.27], [0.12, 0.14, 0.17]); o.cubuk(G, [0, 0.42, 0.2], [0, 0.64, 0.26], 0.1, 0.09, 8, true); for (const [a, b] of [[0.1, 0.17], [-0.1, 0.17], [0.1, -0.17], [-0.1, -0.17]]) o.cubuk(G, [a, 0.02, b * 1.15], [a * 0.8, 0.34, b], 0.055, 0.07, 7, true); for (const a of [0.07, -0.07]) o.geo(S, K, [a, 0.86, 0.2], [0.03, 0.1, 0.03]); o.kutu(S, 0.24, 0.03, 0.22, [0, 0.555, -0.03], sf); });
    const C = ['#e3b62d', '#d95b2a', '#e3b62d', '#c93a6a', '#3f8fd0']; for (let i = 0; i < 5; i++) o.geo(r(C[i]), new THREE.IcosahedronGeometry(0.115, m ? 0 : 1), [0.02 + (i % 3) * 0.16 - 0.14, 0.115 + (i > 2 ? 0.18 : 0), -0.05 + (i > 2 ? 0 : (i % 2) * 0.06)]);
  },
  kutular(o, _, rs) { const C = ['#e6e2da', '#7a3f8f', '#d9d4c8', '#c23a3a', '#e6e2da', '#31549a']; o.kutu(r('#8d6f4c'), 1.7, 0.12, 0.5, [0, 0.06, 0], sf); for (let i = 0; i < 5; i++) { const n = [4, 3, 5, 2, 4][i]; for (let k = 0; k < n; k++) o.kutu(r(C[(i * 2 + k * 5) % 6]), 0.31, 0.115, 0.36, [-0.67 + i * 0.335, 0.18 + k * 0.118, 0, 0, (rs() - 0.5) * 0.16, 0], sf); } }, // ayakkabı kutuları
  stant(o, tur) { o.dikey(r('#26282a'), 0.2, 0.025, 12, 0, 0.0125, 0, sf); o.kutu(r('#3a3d40'), 0.035, 1.72, 0.035, [0, 0.86, 0], sf); for (let i = 0; i < 4; i++) o.yer([0, 0.98, 0, 0, (i * PI) / 2, 0], () => { bag(o, tur ? 'aksesuar2' : 'aksesuar', 0.42, 1.3, [0, 0, 0.212]); }); o.kutu(r('#1f2123'), 0.42, 1.3, 0.42, [0, 0.98, 0], sf); for (const y of [0.32, 1.64]) o.kutu(r('#a4a8aa'), 0.45, 0.02, 0.45, [0, y, 0], sf); }, // çorap, toka, şapka standı
  aski(o, kay) { // tekerlekli giysi askısı
    const G = r('#9da1a3'), C = ['#1d1e22', '#e9e6df', '#2b2d33', '#8d2f35', '#3c4a63', '#a9a194', '#27382f', '#c9b9a0', '#6a3a55']; for (const s of [1, -1]) { o.kutu(G, 0.026, 1.36, 0.026, [s * 0.66, 0.7, 0], sf); o.kutu(G, 0.035, 0.025, 0.46, [s * 0.66, 0.035, 0], sf); } o.kutu(G, 1.36, 0.026, 0.026, [0, 1.38, 0], sf);
    for (let i = 0; i < 11; i++) { const h = 0.62 + ((i + kay) % 3) * 0.09, x = -0.55 + i * 0.11; o.kutu(r(C[(i * 2 + kay) % 9]), 0.06, h, 0.4, [x, 1.31 - h / 2, 0, 0, (((i * 5 + kay) % 3) - 1) * 0.08, 0], { pah: 0, bic: (a, b, c) => (b > 0 ? [-a * 0.018, 0, -c * 0.07] : [0, 0, -c * 0.02]) }); if (!o.az) o.kutu(G, 0.008, 0.07, 0.008, [x, 1.345, 0], sf); }
  },
  manken(o) { const e = Orgu.sade; Orgu.sade = true; mankenCiz(o); Orgu.sade = e; },
  masa(o) { // katlanır masa, iki sandalye, çerçeveler
    o.kutu(r('#3b2b22'), 0.7, 0.035, 0.46, [0, 0.72, 0], sf); for (const x of [-0.28, 0.28]) for (const s of [1, -1]) o.cubuk(r(DEMIR), [x, 0, s * 0.2], [x, 0.71, -s * 0.18], 0.012, 0.012, 5, true); for (const s of [1, -1]) o.yer([s * 0.72, 0, 0.02, 0, -s * 0.5, 0], () => { o.kutu(r('#20242a'), 0.4, 0.03, 0.38, [0, 0.44, 0], sf); o.kutu(r('#20242a'), 0.4, 0.36, 0.025, [0, 0.7, -0.2, -0.12], sf); for (const x of [-0.18, 0.18]) for (const k of [1, -1]) o.cubuk(r('#8c9194'), [x, 0, k * 0.2], [x, 0.44, -k * 0.17], 0.011, 0.011, 5, true); });
    for (const [x, y, w, h] of [[-0.17, 0.86, 0.26, 0.22], [0.16, 0.84, 0.3, 0.18]]) { o.kutu(r('#a5803a'), w, h, 0.03, [x, y, -0.05, -0.25], sf); o.kutu(r(x < 0 ? '#5e7a86' : '#8a4e3b'), w - 0.06, h - 0.06, 0.032, [x, y, -0.048, -0.25], sf); }
  },
  bisiklet(o, renk) { // boyu Z'de
    const F = r(renk), K = r('#1c1e20'), T = [[0, 0.34, 0.54], [0, 0.34, -0.5]]; for (const t of T) { o.geo(K, new THREE.TorusGeometry(0.32, 0.018, 5, 18), [...t, 0, PI / 2, 0]); for (let i = 0; i < 4; i++) o.kutu(r('#a9adaf'), 0.006, 0.62, 0.006, [...t, (i * PI) / 4], sf); }
    const c = (a, b, k = 0.016) => o.cubuk(F, a, b, k, k, 6, true); c([0, 0.32, -0.06], [0, 0.78, -0.2]); c([0, 0.32, -0.06], [0, 0.74, 0.34]); c([0, 0.72, -0.18], [0, 0.8, 0.32]); c(T[1], [0, 0.32, -0.06], 0.012); c(T[1], [0, 0.72, -0.18], 0.01); c(T[0], [0, 0.9, 0.32], 0.014); o.boru(K, [[0.26, 0.94, 0.18], [0.14, 0.96, 0.3], [-0.14, 0.96, 0.3], [-0.26, 0.94, 0.18]], 0.012, 5, 8); o.kutu(K, 0.14, 0.05, 0.24, [0, 0.84, -0.22], { pah: 0.02 }); o.kutu(r('#83898c'), 0.03, 0.02, 0.34, [0, 0.7, -0.48], sf); o.cubuk(r('#83898c'), [0, 0.3, -0.05], [0.2, 0, -0.1], 0.01, 0.01, 5, true);
  },
};
// yürüyeni ve arabayı durduran taban: [yarı en (X), yarı boy (Z), yükseklik]
export const TABAN = { direk: [0.22, 0.22, 3], saksi: [0.56, 0.56, 0.9], bank: [0.23, 0.98, 0.5], kova: [0.25, 0.25, 0.95], celik: [0.11, 0.11, 0.7], kara: [0.065, 0.065, 0.78], levha: [0.31, 0.32, 1.1], dolap: [0.46, 0.21, 1.3], bufe: [1.05, 0.89, 2.4], misir: [1.04, 0.45, 1.2], simit: [0.92, 0.52, 2.3], elarabasi: [1.36, 0.5, 1.1], sandik: [0.65, 0.32, 0.9], sogutucu: [0.33, 0.3, 1.9], valiz: [1.0, 0.3, 0.9], canta: [1.4, 0.21, 2.1], oyuncak: [0.8, 0.48, 0.95], kutular: [0.85, 0.25, 0.75], stant: [0.23, 0.23, 1.7], aski: [0.69, 0.23, 1.4], manken: [0.3, 0.2, 1.7], masa: [0.98, 0.32, 0.95], bisiklet: [0.27, 0.87, 0.95], flama: [0.33, 0.19, 2.9] };
const SUSLU = new Set(['bisiklet', 'manken', 'masa']); // telefonda konmaz
export const carsiYon = (q, v, ek = 0) => (Math.abs(v) < 3 ? Math.atan2(-q.tx, -q.tz) : v > 0 ? Math.atan2(q.tz, -q.tx) : Math.atan2(-q.tz, q.tx)) + ek; // +Z'nin baktığı yön

// ---------------- gece ----------------
// [yan, s0, s1, renk]: dükkân ışığının rengi, gece videosundan (s 103'ün güneyi tahmin). Yazılmayan yer sıcak beyaz
const ISIK_YER = [[-1, 20, 34, '#fff0d6'], [-1, 52, 64, '#dff2ff'], [-1, 86, 97, '#ffd9a0'], [-1, 113, 126, '#ffdcaa'], [-1, 126, 146, '#dcffe4'], [-1, 146, 160, '#ffe6c2'], [-1, 160, 175, '#ffca66'], [-1, 175, 192, '#cffff2'], [-1, 192, 204, '#ffe0b0'], [-1, 204, 212, '#ffa437'], [-1, 212, 218, '#58dfe6'],
  [1, 113, 135, '#ff9838'], [1, 135, 144, '#ffcb82'], [1, 144, 161, '#b3a4ff'], [1, 161, 170, '#ffd9a6'], [1, 170, 184, '#c4fff2'], [1, 184, 201, '#f1efff'], [1, 228, 241, '#ff8a6a']];
// tabelaların kenarındaki ışık çizgisi (videoda mavi, yeşil, kırmızı, sarı, beyaz); null: ışıksız tabela
const BANT = ['#ffffff', '#3f74ff', null, '#ff3a30', '#fff0d0', '#ffc02e', '#35ff6a', null, '#ffffff', '#ffcf80'];
function isikYeri(zemin, KOK, kot, mobil) {
  const P = [], N = [], C = [], U = [], I = [], c = new THREE.Color(), renkTablo = ISIK_YER.map(([y, a, b, h]) => [y, a, b, new THREE.Color(h)]), sicak = new THREE.Color('#ffe0b4'), rasgele = (i) => { const v = Math.sin(i * 12.9898) * 43758.5453; return v - Math.floor(v); };
  const renk = (yan, s, k) => { c.setRGB(0, 0, 0); for (const e of [-3, 0, 3]) c.add(renkTablo.find((r) => r[0] === yan && s + e >= r[1] && s + e < r[2])?.[3] ?? sicak); return [(c.r * k) / 3, (c.g * k) / 3, (c.b * k) / 3]; }; // üç örneğin ortası: renkler birbirine karışarak geçer
  const duz = [60 / AB, 1 - 970 / AB], nokta = (x, y, z, n, q, uv = duz) => { P.push(x - KOK[0], y - KOK[1], z - KOK[2]); N.push(...n); C.push(...q); U.push(...uv); return P.length / 3 - 1; } /* duz: atlasın boş (beyaz) köşesi */, dortgen = (a, b, d, e) => I.push(a, b, d, a, d, e);
  // döşeme: cephe dibinde parlak, eksene doğru söner; ortada direklerin sıcak dolgusu
  const V = mobil ? [[-6.5, 0.29], [-2.3, 0.06], [2.3, 0.06], [6.5, 0.29]] : [[-6.6, 0.3], [-4.7, 0.21], [-2.4, 0.07], [0, 0.035], [2.4, 0.07], [4.7, 0.21], [6.6, 0.3]], adim = mobil ? 8 : 5; let once = null;
  for (let s = 4, n = 0; s <= 259; s += adim, n++) {
    const uc = Math.min(1, (s - 4) / 8, (259 - s) / 8), sira = V.map(([v, k], j) => { const yan = Math.sign(v) || 1, bos = (yan > 0 && s < 113) || (s > 105 && s < 116), q = carsiYer(s, v), g = Math.max(0, uc) * (bos ? 0.035 : k) * (0.78 + 0.44 * rasgele(n * 9 + j)); return nokta(q.x, kot(q.x, q.z, s, v) + 0.035, q.z, [0, 1, 0], renk(yan, s, g)); });
    if (once) for (let j = 1; j < V.length; j++) dortgen(once[j - 1], once[j], sira[j], sira[j - 1]); once = sira;
  }
  // cepheler: vitrinden taşan ışık tabelaya kadar artar, üst kata doğru söner; tabelanın alt ve üst kenarında renkli çizgi. Bölme ve tabela boyu cadde-tabela.js ile aynı
  const pay = (a, b) => { const v = Math.sin(a * 12.9898 + b * 78.233) * 43758.5453; return v - Math.floor(v); };
  CEPHE.forEach(([ax, az, cx, cz, nx, nz, s, yan, kac, dy, balkon, p], f) => {
    let y0 = -Infinity; for (let i = 0; i < p.length; i += 2) y0 = Math.max(y0, zemin.y(p[i], p[i + 1])); y0 += dy; const L = Math.hypot(cx - ax, cz - az), W = Array.from({ length: kac }, (_, i) => 0.8 + 0.4 * pay(ax + i * 3.1, az)), top = W.reduce((a, b) => a + b, 0), taban = renk(yan, s, 1); let t = 0.2;
    const bant = (a, b, h0, h1, o, r0, r1 = r0) => dortgen(...[[a, h0, r0], [b, h0, r0], [b, h1, r1], [a, h1, r1]].map(([w, h, r]) => nokta(ax + ((cx - ax) * w) / L + nx * o, y0 + h, az + ((cz - az) * w) / L + nz * o, [nx, 0, nz], r))), k = (v) => taban.map((e) => e * v);
    for (let i = 0; i < kac; i++) {
      const en = ((L - 0.4) * W[i]) / top, r = pay(ax + t, cz), h = balkon ? 0.76 : en < 3.4 ? 0.72 : r < 0.18 ? 1.15 : 0.78 + r * 0.22, alt = -(balkon ? 0.95 : 0.8 + (r > 0.7 ? 0.06 : 0)), a = t + 0.05, b = t + en - 0.05, q = BANT[Math.floor(rasgele(f * 13 + i * 5 + 3) * BANT.length)]; t += en;
      bant(a, b, 0.4 - dy, alt - 0.05, 0.1, k(0.05), k(0.17)); bant(a, b, alt + h, alt + h + 1.5, 0.1, k(0.15), k(0)); if (!q) continue; const c2 = new THREE.Color(q).toArray();
      bant(a, b, alt - 0.09, alt - 0.01, 0.32, c2); if (!mobil) bant(a, b, alt + h, alt + h + 0.06, 0.32, c2);
    }
  });
  // cepheye dik, iki yüzlü ışıklı tabelalar: [hücre, s, v, orta yükseklik, en, boy]
  for (const [ad, s, v, h, w, b] of [['kumru', 117.4, -5.3, 5.1, 0.74, 2.7], ['giyimDik', 134.6, 5.05, 7, 0.86, 4.6]]) {
    const [x, y, e, f] = HUCRE[ad], q = carsiYer(s, v), y0 = kot(q.x, q.z, s, v) + h, u = (a, d) => [(x + 2 + a * (e - 4)) / AB, 1 - (y + 2 + d * (f - 4)) / AB]; for (const yon of [1, -1]) dortgen(...[[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, d]) => { const r = carsiYer(s, v + (a * yon * w) / 2), n = [-q.tx * yon, 0, -q.tz * yon], A = (a + 1) / 2, D = (1 - d) / 2; return nokta(r.x + n[0] * 0.05, y0 + (d * b) / 2, r.z + n[2] * 0.05, n, [1.05, 1.05, 1.05], u(A, D)); }));
  }
  // batıda, s 114–124'teki dükkânların önünde sarkan ampuller
  { const n = mobil ? 8 : 13, g = new THREE.OctahedronGeometry(0.085).attributes.position; for (let i = 0; i < n; i++) { const t = (i + 0.5) / n, q = carsiYer(114.6 + 9.6 * t, -5.15), y = kot(q.x, q.z, 119, -5.15) + 4.3 - 0.5 * Math.abs(Math.sin(t * PI * 3)); for (let k = 0; k < g.count; k += 3) { const w = [0, 1, 2].map((e) => [g.getX(k + e), g.getY(k + e), g.getZ(k + e)]), o = [0, 1, 2].map((e) => w[0][e] + w[1][e] + w[2][e]); I.push(...w.map((v) => nokta(q.x + v[0], y + v[1], q.z + v[2], o, [1.6, 1.4, 1.05]))); } } }
  // batıda, s 204–217'deki üç katlı lokanta: kat hizalarında sıcak ışık çizgileri (cadde yüzü ve güney yanı)
  { const a = carsiYer(203.8, -6.56), b = carsiYer(216.7, -6.76), k = carsiYer(202.85, -16), y = (zemin.y(a.x, a.z) + zemin.y(b.x, b.z)) / 2; for (const [p, q, n] of [[a, b, [-a.tz, 0, a.tx]], [k, a, [-a.tx, 0, -a.tz]]]) for (const h of mobil ? [3.95, 6.75, 9.6] : [3.95, 5.1, 6.65, 7, 8.1, 9.6]) dortgen(...[[p, 0], [q, 0], [q, 0.1], [p, 0.1]].map(([w, e]) => nokta(w.x + n[0] * 0.08, y + h + e, w.z + n[2] * 0.08, n, [1.5, 0.85, 0.34]))); }
  for (let i = 0; i < I.length; i += 3) { const [a, b, e] = [I[i], I[i + 1], I[i + 2]].map((k) => k * 3), u = [0, 1, 2].map((q) => P[b + q] - P[a + q]), w = [0, 1, 2].map((q) => P[e + q] - P[a + q]); if ((u[1] * w[2] - u[2] * w[1]) * N[a] + (u[2] * w[0] - u[0] * w[2]) * N[a + 1] + (u[0] * w[1] - u[1] * w[0]) * N[a + 2] < 0) [I[i + 1], I[i + 2]] = [I[i + 2], I[i + 1]]; } // hepsi yüzü dışarı baksın
  const g = new THREE.BufferGeometry(); for (const [ad, L] of [['position', P], ['normal', N], ['color', C]]) g.setAttribute(ad, new THREE.Float32BufferAttribute(L, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I); return g;
}

// ---------------- kuruluş ----------------
export function carsiKur(zemin, { mobil = false, susIsik = false } = {}) {
  const grup = new THREE.Group(), KOK = [CARSI.x, zemin.y(CARSI.x, CARSI.z), CARSI.z]; grup.name = 'merkez_carsi'; grup.position.set(...KOK);
  if (UC.length && zemin.yayaMi) { const eskiA = zemin.yayaMi; zemin.yayaMi = (x, z, ...k) => !ucYolu(x, z) && eskiA.call(zemin, x, z, ...k); }
  // döşemenin kotu (sokak.js ile aynı); döşemenin dışında oyunun yürüme yüzeyi. Oyun yolu yokken (stüdyo) çıplak arazi.
  const dosemede = (s, v) => s > 1 && s < 262 && Math.abs(v) < 6.88 && (Math.abs(v) < 4.5 || (s > (v < 0 ? 1 : 8) && s < 260 && (s < 106.9 || s > 115.4))), dosemeY = (x, z) => Math.max(zemin.y(x, z) + 0.48, zemin.yolYuzey.y(x, z) ?? -Infinity) + 0.04, eskiY = zemin.yuzeyY;
  const kot = (x, z, s, v) => (zemin.yolYuzey && dosemede(s, v) ? dosemeY(x, z) : eskiY ? eskiY.call(zemin, x, z) : zemin.y(x, z)) - 0.005;
  const G = new Orgu(), L = new Orgu(), Y = { p: [], n: [], u: [], i: [] }, V = new THREE.Vector3(), eskiSade = Orgu.sade, engel = [], lambalar = [];
  G.az = mobil; G.isik = L;
  G.levha = (ad, w, h, t) => G.yer(t, () => { // atlas hücresi: +Z'ye bakan dörtgen; aynalanan yanda yazı ters dönmez
    const [x, y, a, b] = HUCRE[ad], ters = G.M.determinant() < 0, u0 = (x + 1) / AB, u1 = (x + a - 1) / AB, v0 = 1 - (y + b - 1) / AB, v1 = 1 - (y + 1) / AB, k = Y.p.length / 3; V.set(0, 0, 1).applyMatrix3(G.NM).normalize();
    for (const [sx, sy] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const q = new THREE.Vector3((sx * w) / 2, (sy * h) / 2, 0).applyMatrix4(G.M), sag = ters ? -sx : sx; Y.p.push(q.x, q.y, q.z); Y.n.push(V.x, V.y, V.z); Y.u.push(sag < 0 ? u0 : u1, sy < 0 ? v0 : v1); }
    Y.i.push(...(ters ? [k, k + 2, k + 1, k, k + 3, k + 2] : [k, k + 1, k + 2, k, k + 2, k + 3]));
  });
  const yer0 = G.yer.bind(G); G.yer = (t, fn, olcek) => yer0(t, (o) => { const M = L.M, NM = L.NM; L.M = G.M.clone(); L.NM = G.NM.clone(); fn(o); L.M = M; L.NM = NM; }, olcek); // ışık parçaları aynı yerde (Orgu matrisi yerinde değiştirir: kopya şart)
  const ekle = (tur, s, v, ek = 0, ayar = null, i = 0, D = null) => {
    const q = D ? dubaYer(D, v) : carsiYer(s, v), yon = carsiYon(q, v, ek), y = kot(q.x, q.z, s, v), [a, b, h] = TABAN[tur]; if (mobil && SUSLU.has(tur)) return;
    G.yer([q.x - KOK[0], y - KOK[1], q.z - KOK[2], 0, yon, 0], (o) => CIZ[tur](o, ayar, rast(i * 7919 + 17)));
    engel.push({ tur, s, v, x: q.x, z: q.z, c: Math.cos(yon), n: Math.sin(yon), a, b, y }); sabitAracEkle(grup, { x: q.x - KOK[0], z: q.z - KOK[2], yon, kutu: { cx: 0, cz: 0, hx: a, hz: b, ymin: y - KOK[1] - 0.2, ymax: y - KOK[1] + h } });
    if (tur === 'direk') lambalar.push([q.x, y + 6.8, q.z]); if (tur === 'bufe') lambalar.push([q.x, y + 2, q.z]);
  };
  try {
    Orgu.sade = mobil; ESYA.forEach(([tur, s, v, ek, ayar], i) => ekle(tur, s, v, ek, ayar, i)); for (const D of DUBA) for (const v of D.v) ekle(D.tur, D.s, v, 0, null, 0, D);
    if (susIsik) for (const [s, b, d] of SUS) { // iki cephe arasında sarkan ampul dizisi
      const n = mobil ? 9 : 16, P = (t) => { const q = carsiYer(s, b + (d - b) * t), q0 = carsiYer(s); return [q.x - KOK[0], kot(q0.x, q0.z, s, 0) - KOK[1] + 5.3 - 2.2 * t * (1 - t), q.z - KOK[2]]; };
      for (let i = 0; i < n; i++) { G.cubuk(r('#1c1e20'), P(i / n), P((i + 1) / n), 0.012, 0.012, 3, true); if (i) { const p = P(i / n); L.geo(r('#ffe2a8'), new THREE.OctahedronGeometry(0.055), [p[0], p[1] - 0.07, p[2]]); } }
    }
  } finally { Orgu.sade = eskiSade; }

  // ---- malzeme ve ağlar ----
  const mal = (o) => AYAR.malzeme?.('bina', o, THREE) ?? new THREE.MeshLambertMaterial(o), doku = typeof document === 'undefined' ? null : atlas(mobil);
  const gm = mal({ vertexColors: true }), lm = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.5, emissive: '#ffe6bd', emissiveIntensity: 0 }), ym = new THREE.MeshStandardMaterial({ map: doku, roughness: 0.66, emissive: '#ffffff', emissiveIntensity: 0, emissiveMap: isikAtlasi(doku) });
  const yg = new THREE.BufferGeometry(); yg.setAttribute('position', new THREE.Float32BufferAttribute(Y.p, 3)); yg.setAttribute('normal', new THREE.Float32BufferAttribute(Y.n, 3)); yg.setAttribute('uv', new THREE.Float32BufferAttribute(Y.u, 2)); yg.setIndex(Y.i);
  // dükkânlardan vuran ışık: toplamalı tek ağ, gündüz görünmez (isik-havuzu.js'teki lekelerle aynı yöntem)
  const im = new THREE.MeshBasicMaterial({ map: doku, vertexColors: true, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -8, fog: false });
  for (const [g, m, ad] of [[G.duzGeometri(), gm, 'esya'], [L.duzGeometri(), lm, 'lamba'], [yg, ym, 'levha']]) { const o = new THREE.Mesh(g, m); g.computeBoundingSphere(); o.name = 'carsi_' + ad; o.castShadow = ad === 'esya' && !mobil; o.receiveShadow = ad !== 'lamba'; m.userData.outlineParameters = { visible: false }; grup.add(o); }
  const isikyer = new THREE.Mesh(isikYeri(zemin, KOK, kot, mobil), im); isikyer.geometry.computeBoundingSphere(); isikyer.name = 'carsi_isikyer'; isikyer.renderOrder = 2; im.userData.outlineParameters = { visible: false }; grup.getObjectByName('carsi_lamba').add(isikyer); // eşya değil: lambaların çocuğu (grubun doğrudan çocukları yerde duran eşyadır)
  grup.userData.lambalar = lambalar; grup.updateMatrixWorld(true); grup.traverse((o) => { o.matrixAutoUpdate = false; });

  // ---- çarpışma: eşya (araba ve kalabalık yayalar), dubaların önünde araba durduran şerit, dükkân önündeki döşemenin kotu ----
  const H = 6, kova = new Map(), an = (x, z) => Math.floor(x / H) * 65536 + Math.floor(z / H), PAY = 0.05;
  for (const e of engel) { const R2 = Math.hypot(e.a, e.b) + PAY; for (let i = Math.floor((e.x - R2) / H); i <= Math.floor((e.x + R2) / H); i++) for (let j = Math.floor((e.z - R2) / H); j <= Math.floor((e.z + R2) / H); j++) { const k = i * 65536 + j; if (!kova.has(k)) kova.set(k, []); kova.get(k).push(e); } }
  const engelde = (x, z) => { for (const e of kova.get(an(x, z)) ?? []) { const dx = x - e.x, dz = z - e.z; if (Math.abs(dx * e.c - dz * e.n) < e.a + PAY && Math.abs(dx * e.n + dz * e.c) < e.b + PAY) return true; } return false; };
  // şerit: dubaların 0,15 m dışından 1,3 m içeri. Araba (burnu) giremez, yürüyen geçer (yayaMi'yi yalnız araçlar sorar)
  const SERIT = DUBA.map((D) => { const [v0, v1] = D.sinir, q = dubaYer(D, (v0 + v1) / 2, D.ic * 0.575); return { x: q.x, z: q.z, tx: q.tx, tz: q.tz, a: 0.725, b: (v1 - v0) / 2 }; });
  const seritte = (x, z) => { for (const q of SERIT) { const dx = x - q.x, dz = z - q.z; if (Math.abs(dx * q.tx + dz * q.tz) < q.a && Math.abs(dz * q.tx - dx * q.tz) < q.b) return true; } return false; };
  const eskiE = zemin.engelMi, eskiA = zemin.yayaMi;
  zemin.engelMi = (x, z, ...k) => (kutuda(x, z) && engelde(x, z)) || (eskiE ? eskiE.call(zemin, x, z, ...k) : false);
  const aracsiz = (x, z) => { if (seritte(x, z)) return true; const [s, v] = carsiSv(x, z); return s > 12 && dosemede(s, v); }; // dükkân önündeki döşeme de: bina aralarından araba sızmasın (yayaMi yolun yalnız 9 m'sini bilir)
  zemin.yayaMi = (x, z, ...k) => (kutuda(x, z) && aracsiz(x, z)) || (eskiA ? eskiA.call(zemin, x, z, ...k) : false);
  if (zemin.yolYuzey && eskiY) zemin.yuzeyY = (x, z, ...k) => { const y = eskiY.call(zemin, x, z, ...k); if (!kutuda(x, z)) return y; const [s, v] = carsiSv(x, z); return Math.abs(v) >= 4.5 && dosemede(s, v) ? Math.max(y, dosemeY(x, z)) : y; }; // yol 9 m, döşeme cepheye kadar: kenarda ayak taşa gömülmesin

  const geceAyarla = (g = 0) => { lm.emissiveIntensity = g * 2.6; ym.emissiveIntensity = g * 0.75; im.opacity = g; isikyer.visible = g > 0.02; }, u = (g) => (g.index ? g.index.count : g.attributes.position.count) / 3; geceAyarla(0);
  const AG = [...grup.children, isikyer]; return { grup, geceAyarla, engel, seritte, sayi: { cizim: AG.length, ucgen: Math.round(AG.reduce((t, o) => t + u(o.geometry), 0)), parca: Object.fromEntries(AG.map((o) => [o.name, u(o.geometry)])) } };
}

// ---------------- yazı ve resim atlası (1024 px; telefonda yarısı) ----------------
const ISIKLI = new Set(['misirBant', 'misirIc', 'kozBant', 'dondurmaBant', 'icecek']); // gece kendi ışığı olanlar
const AB = 1024, HUCRE = { misirBant: [0, 0, 512, 110], kozBant: [512, 0, 512, 128], misirIc: [0, 112, 480, 256], dondurmaBant: [512, 130, 512, 198], icecek: [0, 372, 180, 528], aksesuar: [184, 372, 172, 532], aksesuar2: [360, 372, 172, 532], dolap: [540, 372, 228, 325], cay: [540, 700, 186, 320], indirim: [730, 700, 186, 320], dondurma: [772, 332, 186, 320], kilif: [0, 904, 1, 1] };
Object.assign(HUCRE, { kumru: [922, 656, 100, 366], giyimDik: [962, 334, 60, 320], flama: [376, 906, 160, 46] }); // dikey ışıklı tabelalar; yelken flama (yatık durur)
HUCRE.kilif = [184, 906, 186, 118]; // yatık küçük levha (hücre boyu yetmez, yazı buna göre)
function atlas(mobil) {
  const k = mobil ? 0.5 : 1, [c, g] = tuval(AB * k), rs = rast(77); g.scale(k, k); g.fillStyle = '#ffffff'; g.fillRect(0, 0, AB, AB); g.textAlign = 'center'; g.textBaseline = 'middle';
  const hucre = (ad, fn) => { const [x, y, w, h] = HUCRE[ad]; g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); g.translate(x, y); fn(w, h); g.restore(); }, yaz = (t, x, y, px, renk, en, kal = 700) => { g.fillStyle = renk; g.font = `${kal} ${px}px "Barlow SC", Arial, sans-serif`; g.fillText(t, x, y, en); };
  const dolgu = (renk, w, h) => { g.fillStyle = renk; g.fillRect(0, 0, w, h); };
  hucre('misirBant', (w, h) => { const q = g.createLinearGradient(0, 0, 0, h); q.addColorStop(0, '#f1c22c'); q.addColorStop(1, '#e08a1e'); g.fillStyle = q; g.fillRect(0, 0, w, h); yaz('SÜT MISIR', w / 2, h * 0.54, 78, '#a51d1a', w - 40, 800); });
  hucre('kozBant', (w, h) => { dolgu('#f0c531', w, h); g.fillStyle = '#8c2a1a'; g.fillRect(0, h - 16, w, 16); yaz('KÖZDE MISIR', w / 2, h * 0.45, 80, '#2a2320', w - 30, 800); });
  hucre('dondurmaBant', (w, h) => { dolgu('#c9302c', w, h); for (const [x, a] of [[70, '#f3e3c4'], [442, '#f3b9c4']]) { g.fillStyle = '#d99a4e'; g.beginPath(); g.moveTo(x - 26, 90); g.lineTo(x + 26, 90); g.lineTo(x, 172); g.fill(); g.fillStyle = a; g.beginPath(); g.arc(x, 72, 34, 0, 7); g.fill(); } yaz('DONDURMA', w / 2, h * 0.52, 66, '#ffffff', 270, 800); });
  hucre('misirIc', (w, h) => { const q = g.createLinearGradient(0, 0, 0, h); q.addColorStop(0, '#fff3d2'); q.addColorStop(1, '#e8c98c'); g.fillStyle = q; g.fillRect(0, 0, w, h); g.fillStyle = '#c9b48e'; g.fillRect(0, 96, w, 6); for (let i = 0; i < 14; i++) { g.fillStyle = ['#d9d3c4', '#c23a2c', '#e9e4d6', '#d9a82a'][i % 4]; g.fillRect(18 + i * 33, 60, 22, 36); } g.fillStyle = '#a4a8a8'; g.fillRect(0, 170, w, 86); for (let i = 0; i < 4; i++) { const x = 66 + i * 116; g.fillStyle = '#6f7576'; g.beginPath(); g.ellipse(x, 172, 50, 17, 0, 0, 7); g.fill(); g.fillStyle = i === 2 ? '#8a4a26' : '#f0c22e'; g.beginPath(); g.ellipse(x, 168, 42, 12, 0, 0, 7); g.fill(); } g.fillStyle = 'rgba(255,255,255,0.25)'; g.beginPath(); g.moveTo(60, 0); g.lineTo(150, 0); g.lineTo(60, h); g.lineTo(-30, h); g.fill(); g.fillStyle = '#e9e6dc'; for (const x of [0, w - 6, w / 2 - 3]) g.fillRect(x, 0, 6, h); });
  hucre('icecek', (w, h) => { dolgu('#b3261f', w, h); yaz('SOĞUK İÇECEK', w / 2, 38, 34, '#ffffff', w - 16, 800); g.fillStyle = '#16232a'; g.fillRect(12, 72, w - 24, h - 130); for (let r2 = 0; r2 < 5; r2++) { g.fillStyle = '#c9ced0'; g.fillRect(12, 158 + r2 * 78, w - 24, 4); for (let i = 0; i < 7; i++) { g.fillStyle = ['#c4382a', '#d98a24', '#3d8d4a', '#e4e2da', '#7a3a1c', '#2c6fb0'][(i + r2 * 2) % 6]; g.fillRect(20 + i * 21, 106 + r2 * 78, 15, 52); g.fillRect(24 + i * 21, 98 + r2 * 78, 7, 10); } } });
  for (const [ad, sapka] of [['aksesuar', 0], ['aksesuar2', 1]]) hucre(ad, (w, h) => { dolgu('#26292c', w, h); g.fillStyle = '#6d7275'; for (let y = 0; y < h; y += 44) g.fillRect(0, y, w, 2); for (let x = 0; x < w; x += 34) g.fillRect(x, 0, 1.5, h); const C = ['#d84c6f', '#e9e2d4', '#3a6fb5', '#1c1d20', '#e2b53a', '#7fb7a4', '#a43f8f', '#c9724a', '#dfe3e6']; for (let y = 0; y < (sapka ? 6 : 6); y++) for (let x = 0; x < (sapka ? 2 : 5); x++) { g.fillStyle = C[Math.floor(rs() * 9)]; const X = sapka ? 12 + x * 80 : 7 + x * 33, Y0 = 12 + y * 88; if (sapka) { g.beginPath(); g.ellipse(X + 34, Y0 + 50, 36, 13, 0, 0, 7); g.fill(); g.beginPath(); g.ellipse(X + 34, Y0 + 34, 22, 20, 0, 3.14, 6.29); g.fill(); g.fillRect(X + 12, Y0 + 32, 44, 16); } else { g.fillRect(X, Y0, 25, 66); g.fillStyle = 'rgba(255,255,255,0.75)'; g.fillRect(X, Y0, 25, 16); g.fillStyle = 'rgba(0,0,0,0.18)'; g.fillRect(X + 12, Y0 + 16, 2, 50); } } });
  hucre('dolap', (w, h) => { dolgu('#8d9492', w, h); g.fillStyle = '#7b8280'; g.fillRect(w / 2 - 2, 0, 4, h); for (let i = 0; i < 5; i++) { g.fillRect(26, 22 + i * 9, 60, 3); g.fillRect(w - 86, 22 + i * 9, 60, 3); } g.fillStyle = '#4d5352'; g.fillRect(w / 2 - 14, h * 0.45, 8, 34); g.fillStyle = '#e8c02e'; g.beginPath(); g.moveTo(56, 116); g.lineTo(84, 166); g.lineTo(28, 166); g.fill(); g.fillStyle = '#1d1f20'; g.beginPath(); g.moveTo(60, 126); g.lineTo(48, 148); g.lineTo(56, 147); g.lineTo(51, 162); g.lineTo(66, 142); g.lineTo(58, 142); g.fill(); g.fillStyle = 'rgba(226,222,210,0.85)'; g.save(); g.translate(166, 190); g.rotate(-0.05); g.fillRect(-34, -44, 68, 88); g.fillStyle = 'rgba(120,60,50,0.5)'; g.fillRect(-28, -36, 56, 12); for (let i = 0; i < 5; i++) g.fillRect(-28, -14 + i * 11, 56 - (i % 3) * 12, 4); g.restore(); });
  const tahta = (ad, zemin, S) => hucre(ad, (w, h) => { dolgu(zemin, w, h); for (const [t, y, px, renk] of S) yaz(t, w / 2, h * y, px, renk, w - 18, 800); });
  tahta('cay', '#1e2a22', [['ÇAY', 0.2, 70, '#f3efe2'], ['KAHVE', 0.42, 54, '#e3b44c'], ['TOST', 0.62, 50, '#f3efe2'], ['AYRAN', 0.8, 46, '#f3efe2']]); tahta('indirim', '#c42a24', [['SEZON', 0.2, 50, '#ffffff'], ['SONU', 0.36, 50, '#ffffff'], ['%50', 0.6, 88, '#ffe14a'], ['İNDİRİM', 0.84, 44, '#ffffff']]);
  tahta('dondurma', '#2a2340', [['MARAŞ', 0.56, 42, '#f3e7c8'], ['USULÜ', 0.7, 42, '#f3e7c8'], ['DONDURMA', 0.86, 40, '#ffb7c8']]); hucre('dondurma', (w) => { g.fillStyle = '#d99a4e'; g.beginPath(); g.moveTo(w / 2 - 26, 78); g.lineTo(w / 2 + 26, 78); g.lineTo(w / 2, 152); g.fill(); for (const [x, y, a] of [[-15, 60, '#f3b9c4'], [15, 60, '#f3e3c4'], [0, 36, '#8a5a3a']]) { g.fillStyle = a; g.beginPath(); g.arc(w / 2 + x, y, 21, 0, 7); g.fill(); } });
  hucre('kilif', (w, h) => { dolgu('#17191c', w, h); yaz('KILIF', w / 2, h * 0.3, 44, '#e3b44c', w - 14, 800); yaz('CAM · TAMİR', w / 2, h * 0.7, 32, '#ffffff', w - 14, 700); }); 
  const dikey = (ad, zemin, harfler, px, renk, cerceve) => hucre(ad, (w, h) => { dolgu(zemin, w, h); g.strokeStyle = cerceve; g.lineWidth = 6; g.strokeRect(4, 4, w - 8, h - 8); [...harfler].forEach((t, i, T) => yaz(t, w / 2, h * (0.07 + (0.86 * (i + 0.5)) / T.length), px, renk, w - 18, 800)); });
  dikey('kumru', '#f0b51f', 'KUMRU', 66, '#17130c', '#17130c'); dikey('giyimDik', '#10206e', 'GİYİM', 52, '#8fd0ff', '#2f7dff');
  hucre('flama', (w, h) => { dolgu('#c3201c', w, h); g.strokeStyle = 'rgba(255,238,214,0.92)'; g.lineWidth = 3.4; g.beginPath(); for (let i = 0; i <= 60; i++) { const x = 26 + i * 1.75, y = h / 2 + Math.sin(i * 0.95) * 8 + Math.sin(i * 0.37) * 4; if (i) g.lineTo(x, y); else g.moveTo(x, y); } g.stroke(); g.beginPath(); g.arc(w - 13, h / 2, 6, 0, 7); g.stroke(); g.fillStyle = '#e08a2e'; g.fillRect(0, 0, 5, h); }); // videoda yazısı okunmuyor: karalama
  return dokuYap(c, false);
}
// ışıklı hücrelerin gece dokusu: atlasın yarım boyu, öbür hücreler siyah
function isikAtlasi(doku) { if (!doku) return null; const b = doku.image.width / 2, k = b / AB, [c, g] = tuval(b); g.fillStyle = '#000000'; g.fillRect(0, 0, b, b); for (const ad of ISIKLI) { const [x, y, w, h] = HUCRE[ad]; g.drawImage(doku.image, x * k * 2, y * k * 2, w * k * 2, h * k * 2, x * k, y * k, w * k, h * k); } return dokuYap(c, false); }
