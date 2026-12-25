// Doğubayazıt'ın çarşı parkı: İshak Paşa Sarayı yolu ile Kale Sk. arası, Belediye Caddesi'nin doğusu (eski belediye binası ile otoparkın yeri).
// Kaynak: Harun'un 2026 gece videosu. Kareler yer düzlemine oturtulup plan çıkarıldı (araclar/bazit-park-dene.mjs yerleşimi denetler); sınırlar uydudan ve oyundaki yollardan.
// Hiçbir kare oyunda yok, zemin deseni kodla çizilir. Tahmin olanlar: takın ve harfli tabelanın yazısı (videoda okunmuyor, yazısız), oyun parkının güneyi, eşyanın arka yüzleri.
// Ölçüler Çiftepınar ağında (u güneydoğuya, v güneybatıya; araclar/ciftepinar-bina.mjs ile aynı). Oyundaki Kale Sk. gerçeğinden 3 m kuzeyde: V() videodaki v'yi %7 sıkıştırır.
//   bazitParkKur(zemin, { mobil }) → { grup, guncelle(gece), sayi }
import * as THREE from './lib/three.module.js';
import { AYAR } from './sahne.js';
import { Orgu, yuzey } from './makine-orgu.js';
import { inceEngelEkle } from './ince-engel.js';
import { tuval, dokuYap } from './stadyum.js';

const PI = Math.PI, ACI = (37 * PI) / 180, C = Math.cos(ACI), S = Math.sin(ACI);
export const dunya = (u, v) => [-4000 + u * C - v * S, -2750 + u * S + v * C];
export const yerel = (x, z) => [(x + 4000) * C + (z + 2750) * S, (z + 2750) * C - (x + 4000) * S];
const V = (v) => -100.4 + (v + 99.4) * 0.928; // videodaki v → oyundaki v
const U0 = 155.6, U1 = 266.4, V0 = -101.3, V1 = -55.25, OU = 205, OV = -78, PAY = 0.6; // döşenen alan; PAY: araziden yükseklik (yandaki kaldırım 0,57: üst üste geldikleri şeritte titremesin)
// güney kenarı Kale Sk.'ın kaldırımına (v ≈ -55,5'te biter) bindirilir: arada basamak kalmasın
const T0 = 153, KENAR = (v) => 153.39 + ((v + 92.08) * 0.58) / 37.38, ON = [-77.8, -66.4]; // T0: dokunun batı ucu; KENAR: Belediye Caddesi'nin bordürü (u); ON: takın önünde bordüre kadar inen döşeme (videodaki v)
export const BAZIT_PARK = { ad: 'Park', x: dunya(OU, OV)[0], z: dunya(OU, OV)[1], r: 60 };
export const parkta = (x, z, pay = 0) => { const [u, v] = yerel(x, z); return u > U0 + pay && u < U1 - pay && v > V0 + pay && v < V1 - pay; };

// ---------------- plan (u, videodaki v) ----------------
// Büyük yaylar: krem ile antrasit bandın sınırları, batıdan doğuya
const Y1 = [[170, -79], [169, -76.8], [167.3, -74.8], [166.3, -72.5], [165.8, -69], [165.7, -67]], Y2 = [[168.2, -79], [169, -76.8], [170.5, -74.3], [172.5, -72], [175, -70.3], [178, -69], [181, -68]],
  Y3 = [[186, -84.6], [183, -83.8], [181.5, -83], [179.5, -80.3], [177.8, -77.5], [176.6, -74.5], [176.2, -71], [176.3, -67]], Y4 = [[185, -85], [185, -81.5], [185.5, -79], [186.8, -76], [188.6, -73.3], [191, -70.7], [194, -68.4], [198, -66]],
  Y5 = [[199, -86], [198.7, -83.2], [197.8, -80.5], [197.2, -76.5], [197, -72], [197, -65]], Y6 = [[200.4, -86], [200.7, -83.2], [201.6, -80], [203, -77.8], [205, -76], [204.9, -74], [203.6, -71.2], [203.3, -65]],
  Y7 = [[216.5, -88.6], [214.5, -87.6], [211.3, -85.3], [209.5, -82], [208.6, -78], [208.3, -72], [210.5, -70.2], [213.5, -69.2], [217, -68.6]], Y8 = [[215.2, -90], [215.3, -87.5], [215.7, -83], [217, -79.5], [219, -76.5], [222, -73.5], [225, -71.5], [228, -70]],
  Y9 = [[232, -87], [229.5, -85.6], [227.2, -83], [225.5, -79.7], [225, -76.5], [225.3, -73], [225.8, -69]];
const KOYU_BANT = [[Y1, Y2], [Y3, Y4], [Y5, Y6], [Y7, Y8]];
// ince yaylar: [koyu mu, kalınlık, noktalar]
const INCE = [
  [0, 0.45, [[168.6, -76.1], [167.4, -74], [166.9, -71], [166.9, -68.5]]], [0, 0.4, [[171.9, -72.3], [171.3, -70.5], [171.5, -68.5]]],
  [1, 0.36, [[170, -78.5], [171.5, -75.3], [173.5, -73], [176.4, -71.4]]], [1, 0.36, [[174, -80], [175, -78], [177.3, -75.8]]], [1, 0.3, [[178.6, -81.4], [179.6, -80]]],
  [0, 0.45, [[185.1, -82.5], [182.5, -81.7], [180.3, -79.7], [178.6, -76.5], [177.7, -73], [177.5, -68.5]]], [0, 0.45, [[186.1, -77.6], [184.5, -76.3], [183.2, -73.5], [182.4, -68.5]]], [0, 0.45, [[188.6, -73.2], [187.6, -71], [187.3, -68]]], [0, 0.4, [[192.3, -69.6], [192, -67]]],
  [1, 0.36, [[187.4, -87], [186.5, -83.5], [187, -79.5], [188.5, -76], [191, -73], [194, -70.5], [197.1, -69.2]]], [1, 0.34, [[191.2, -84.4], [192, -80], [193, -77.5], [195.4, -75.2]]], [1, 0.3, [[195.7, -83.4], [196.6, -80.8], [198.1, -79.8]]],
  [1, 0.34, [[202.8, -85.4], [204, -82], [206.4, -78.9]]], [1, 0.32, [[207.2, -85], [208.2, -83], [209.7, -82.1]]], [1, 0.34, [[206, -72.6], [205.4, -69.5], [205.5, -66.5]]], [1, 0.3, [[209.8, -70.8], [210.2, -69], [210.5, -67]]],
  [0, 0.42, [[218.1, -77.8], [216.6, -75.2], [216.3, -72.5], [216.6, -69.5]]], [1, 0.36, [[215.9, -87.6], [216.5, -82.5], [218, -79], [220.5, -76], [223, -73.7], [225.5, -72.7]]], [1, 0.32, [[219.1, -86], [220, -81.5], [221.5, -79.3], [224.8, -77]]],
  [0, 0.45, [[232.4, -82.7], [229.3, -81.3], [227.7, -78.5], [227.5, -75.5], [228.8, -72]]], [0, 0.4, [[232.6, -79.4], [230.8, -78], [230.5, -76], [231.6, -74]]],
];
// madalyonlar: [u, v, dış yarıçap (kahve taş), krem halkaların yarıçapları, orta nokta]
export const HALKA = [[175.6, -64, 3.6, [3, 1.9], 0.6], [168.8, -57.5, 2.6, [1.95], 0.6], [197.4, -61.2, 3.9, [3.2, 1.75], 0.6], [213.5, -63.8, 3, [2.35, 1.25], 0.55], [213.6, -58.4, 2.6, [1.85], 0.5],
  [232.8, -85.5, 1.7, [1.2], 0.35], [234.5, -77.5, 1.8, [1.35], 0.4]];
// kamelyalar: [u, v, krem halkaların yarıçapları]
export const KAMELYA = [[175.5, -57.3, [3.6, 2.2]], [197.9, -55.6, [3.5]], [218.3, -60.6, [5, 3.7, 2.4]], [204.9, -89.4, [3.4, 2.2, 1.1]], [213.1, -90.6, [3.6, 2.4, 1.2]], [235.9, -80.8, [3.7, 2.7, 1.7]]];
// çimenlikler
const CIM = [
  [[166, -98], [179.6, -98], [180.2, -92.6], [181.6, -90], [184, -88.3], [183.3, -86], [182, -83.6], [180.5, -82], [178, -81], [175, -80.2], [173, -79.5], [170, -78.2], [166, -77.4]],
  [[189.7, -98], [189.9, -93], [188.6, -90.2], [187.2, -88.5], [188, -86.3], [190, -84.8], [192, -83.8], [195, -83], [198, -83], [201, -84.2], [203.4, -86], [201, -89], [200, -92.5], [198.2, -98]],
  [[217.6, -98], [217.6, -90], [216.3, -87], [218, -86], [221, -85.3], [225, -85.3], [231, -85.8], [231.6, -88], [236.5, -88.8], [239, -92], [239.6, -98]],
  [[179.4, -69], [183, -68.8], [187, -68.4], [191, -67.6], [194.4, -66.8], [193.6, -63], [193.6, -58.5], [194.4, -51], [178.8, -51], [180, -57], [179.6, -61], [178.8, -66]],
  [[214.8, -69], [220, -70.8], [224, -71.2], [228, -72], [231.5, -73.4], [235, -76], [240.4, -78.4], [242, -70], [242, -51], [212.5, -51], [212.4, -55.4], [217, -55.6], [222.6, -57.5], [223.6, -62], [220.5, -65], [217, -66.4]],
  [[166.2, -69.4], [166.4, -61.5], [165.6, -58], [167.4, -54.6], [171.6, -53.6], [175, -52.6], [179, -53.4], [180.4, -51], [165.6, -51], [165.6, -69.4]],
];
const YESIL_SERIT = [[160.2, -72.2, 163.4, -51], [160.2, -98.5, 163.4, -78]]; // batı yürüyüş yolu ile kaldırım arası
// süs otu çitleri: [en, boy, noktalar]
const OT = [[0.75, 0.85, [[165.9, -79.2], [165.9, -96.4], [178.8, -96.8], [180, -92.6], [183.4, -88.8]]], [0.7, 0.8, [[187.6, -88.8], [189.7, -92.4], [190.1, -96.6], [197.5, -96.6], [200.6, -91.6], [203, -86.6]]],
  [0.7, 0.8, [[218, -90.4], [218.4, -96.6], [238, -96.6], [239.2, -91.5]]], [0.8, 0.95, [[165.8, -68.6], [165.6, -54.2], [172.4, -52.9]]], [0.7, 0.8, [[179.6, -67], [180, -60.6], [180.6, -54.4]]],
  [0.6, 0.8, [[194, -65.6], [193.2, -62]]], [0.8, 0.95, [[211.6, -54.4], [222, -55], [240.6, -54.6]]], [0.75, 0.9, [[241.6, -56.4], [241.4, -76.4], [236.6, -75.4]]]];
// çalı ve ufak ağaç: [u, v, boy, biçim (0 yuvarlak, 1 sivri, 2 dallı süs), renk]
const CALI = [[160.9, -69.9, 1.5, 1, '#4f6b34'], [161.9, -70.4, 0.9, 0, '#c2a52c'], [161.6, -66.4, 1.9, 1, '#8b9a86'], [161.3, -61.9, 1.7, 1, '#47672f'], [161.9, -56.9, 1.9, 1, '#93a08c'], [161.6, -80.8, 2.7, 1, '#5d8436'], [162, -78.8, 1, 0, '#c9b02c'], [161.8, -86, 1.1, 0, '#5c7a38'], [162.2, -91.5, 1.2, 0, '#566f34'],
  [194.7, -59.8, 2.1, 0, '#7c8a52'], [194.8, -56.4, 0.9, 0, '#d0b52a'], [202, -54.8, 1.6, 0, '#557f33'], [212, -56, 1.4, 0, '#4f7a30'], [241.2, -79.6, 2.6, 2, '#d8cdb4'], [239.9, -88, 2.4, 2, '#d6c27a'], [165.6, -84.6, 1.7, 2, '#c08a35']];
// aydınlatma: [u, v, tür (0 siyah L, 1 boz L, 2 siyah klasik fener), yön (0 = +v, saat yönünün tersine)]
export const LAMBA = [[165.3, -70, 0, PI / 2], [164.6, -52.6, 0, PI / 2], [196.6, -67, 0, 0], [215.1, -69, 0, PI], [225, -71.2, 0, PI], [216, -55, 0, PI], [226, -55.4, 0, PI], [236.4, -55.8, 0, PI], [163.7, -88, 0, PI / 2],
  [179.8, -82.4, 1, PI], [198, -83.4, 1, 0], [216.3, -87, 1, 0], [227.4, -86.4, 1, 0], [241.8, -83, 1, PI / 2], [242.2, -89.6, 1, PI / 2], [174, -86.3, 2, 0], [196, -87, 2, 0], [185.6, -59.8, 2, 0], [231, -65.4, 2, 0], [208.6, -92.6, 2, 0]];
export const BANK = [[177, -80.4, 2.9], [195.2, -82.7, PI], [201.2, -83.8, -2.6], [217.4, -86, -0.4], [226, -85.4, 0], [195.4, -67.6, PI + 0.1], [184, -69.5, PI], [217.2, -70.2, PI - 0.3], [243, -86.2, PI / 2], [243.2, -78.4, PI / 2]].map((q, i) => (i < 2 ? [q[0], q[1], i ? 0 : -0.25] : q)); // önü meydana bakar
const COP = [[173.5, -79.8], [191.9, -83.4], [214.4, -68.6], [230.2, -85.4]];
const SAKSI = [[185, -75.2], [192, -75.2], [219, -79], [224, -79.4]];
const DALGA = [[199.6, -76, 0.2], [214.3, -77.2, 0.5], [215.9, -65.6, 2.2]]; // dalgalı bank ve beyaz ayakları
export const HAVUZ = [208.3, -75.6, 3.2];
export const TAK = [161.4, -73.9, 3.4]; // u, orta v, ayağın ortadan uzaklığı
export const KABIN = [[159.6, -63.3], [159.6, -56.2]]; // bankamatik kabinleri
const BUFE = [208.7, -57], EKRAN = [244.6, -73.6], KULE = [[250.2, -84.5], [253, -83], [255.4, -81.2]], GOLGE = [[244.9, -92.7], [248.7, -92.6], [252.4, -92.4]], SALINCAK = [252.6, -74.6], KULUBE = [168, -99.2];
const CIKIS = [202.6, 207.6]; // Kale Sk. duvarındaki açıklık (u)
// duvar ve korkuluk: [u0, v0, u1, v1 (oyundaki v), duvar boyu, korkuluk]
const HAT = [[163.6, -100.6, 243, -100.6, 0.4, 1], [243, -100.6, 257.6, -100.6, 0.6, 0], [257.6, -100.6, 257.6, V(-70), 0.6, 0], [165.4, -56.3, CIKIS[0], -56.3, 0.4, 1], [CIKIS[1], -56.3, 243, -56.3, 0.4, 1], [180, V(-95), 189.4, V(-95), 0.95, 0]];

const oval = (P, n = 7) => { // noktalardan geçen yumuşak eğri, oyundaki (u, v)
  const Q = P.map(([u, v]) => [u, V(v)]), L = []; for (let i = 0; i + 1 < Q.length; i++) { const a = Q[i - 1] ?? Q[i], b = Q[i], c = Q[i + 1], d = Q[i + 2] ?? c; for (let k = 0; k < n; k++) { const t = k / n, t2 = t * t, t3 = t2 * t; L.push([0, 1].map((e) => 0.5 * (2 * b[e] + (c[e] - a[e]) * t + (2 * a[e] - 5 * b[e] + 4 * c[e] - d[e]) * t2 + (3 * b[e] - a[e] - 3 * c[e] + d[e]) * t3))); } } L.push(Q.at(-1)); return L; };

// ---------------- zemin deseni ----------------
const KREM = '#cbb68e', ANT = '#5a585b', KAHVE = '#6f5d55', BETON = '#8f8a81', YOLR = '#454347', YESIL = '#59702f';
function desenCiz(W, H) {
  const [c, g] = tuval(W, H), kx = W / (U1 - T0), kz = H / (V1 - V0); let t = 11; const rs = () => ((t = (t * 16807) % 2147483647) / 2147483647);
  g.setTransform(kx, 0, 0, kz, -T0 * kx, -V0 * kz); const alan = (P) => { g.beginPath(); P.forEach((q, i) => (i ? g.lineTo(...q) : g.moveTo(...q))); g.closePath(); }, dol = (P, r) => { g.fillStyle = r; alan(P); g.fill(); }, kutu = (r, a, b, d, e) => { g.fillStyle = r; g.fillRect(a, V(b), d - a, V(e) - V(b)); };
  const cizgi = (P, r, k) => { g.strokeStyle = r; g.lineWidth = k; g.lineCap = 'butt'; g.lineJoin = 'round'; g.beginPath(); P.forEach((q, i) => (i ? g.lineTo(...q) : g.moveTo(...q))); g.stroke(); }, da = (u, v, q, r) => { g.fillStyle = r; g.beginPath(); g.arc(u, V(v), q, 0, 7); g.fill(); };
  const cember = (u, v, q, r = KREM, k = 0.42) => { g.strokeStyle = r; g.lineWidth = k; g.beginPath(); g.arc(u, V(v), q, 0, 7); g.stroke(); };
  g.fillStyle = BETON; g.fillRect(T0, V0, U1 - T0, V1 - V0);
  // orta meydan: krem zemin, antrasit bantlar, ince yaylar
  kutu(KREM, T0, -95, 233, -64); for (const [a, b] of KOYU_BANT) dol([...oval(a), ...oval(b).reverse()], ANT); dol([...oval(Y9), [243, V(-68)], [243, V(-88)]], ANT);
  for (const [koyu, k, P] of INCE) cizgi(oval(P), koyu ? ANT : KREM, k);
  // batı girişi: krem üstünde iç içe iki koyu yay
  kutu(KREM, T0, -78, 165.9, -66); da(161, -70.4, 4.6, ANT); cember(161.2, -70, 2.1);
  // güneybatı madalyonları: kamelyayı çevreleyen krem yaylar
  g.save(); alan([[166.2, V(-69.1)], [178.6, V(-69.1)], [179.6, V(-62)], [180.4, V(-51)], [166, V(-51)]]); g.clip(); kutu(ANT, 165, -70, 181, -50); kutu('#7d6f6b', 165, -70, 175, -67.2); for (const q of [9.8, 8.3, 6.8, 5.3]) { da(175, -57.4, q + 0.55, q % 3 < 1.5 ? KAHVE : ANT); cember(175, -57.4, q); } g.restore();
  // güney ortası: büfe çevresi
  g.save(); alan([[194, V(-66.9)], [214.6, V(-68.6)], [217, V(-66.4)], [223.8, V(-63)], [223.8, V(-57)], [213, V(-50)], [194, V(-50)]]); g.clip(); kutu('#525054', 193, -69, 225, -50); da(209.6, -57.4, 7.2, '#9b8f7c'); da(209.6, -57.4, 5.3, ANT); cember(209.6, -57.4, 3.7, KREM, 0.36); cizgi([[201.6, V(-66.8)], [203.2, V(-58)]], KREM, 0.22); cizgi(oval([[202, -66], [206, -65.6], [208.6, -63.6]]), KREM, 0.36); kutu('#a99a7c', 203.4, -55.4, 207.2, -48); g.restore();
  // kuzey: iki kamelyanın altı ve arkası duvarlı yarım daire
  g.save(); alan([[198, V(-96)], [217.6, V(-96)], [217.4, V(-90)], [215.2, V(-87.4)], [211, V(-85.6)], [205, V(-85.4)], [201.6, V(-87.6)], [199.6, V(-92)]]); g.clip(); kutu(KAHVE, 197, -97, 219, -84); cember(199.6, -94.2, 2.1); cember(208.6, -94, 1.8); da(204.9, -89.4, 4, ANT); da(213.1, -90.6, 4.2, ANT); g.restore();
  g.save(); g.beginPath(); g.rect(179, V(-95), 11, 12); g.clip(); da(184.6, -94.6, 5.4, KAHVE); cember(184.6, -94.6, 5, KREM, 0.4); cember(184.6, -94.6, 3.7, KREM, 0.5); cember(184.6, -94.6, 2.3, KREM, 0.5); g.restore();
  kutu(KREM, 183.9, -89.4, 187.3, -83.6);
  // doğu kamelyası
  g.save(); alan([[231.6, V(-88.4)], [238.4, V(-88.4)], [241.4, V(-84)], [241, V(-79)], [236, V(-75.6)], [232.8, V(-75.4)]]); g.clip(); kutu('#645a57', 230, -90, 243, -74); g.restore();
  for (const [u, v, H] of KAMELYA) { da(u, v, H[0] + 0.35, KAHVE); if (H[1]) da(u, v, H[1] + 0.35, ANT); for (const q of H) cember(u, v, q, KREM, 0.4); da(u, v, 0.45, KREM); }
  for (const [u, v, q, H, o] of HALKA) { da(u, v, q, KAHVE); if (H[1]) da(u, v, H[0] - 0.2, ANT); for (const h of H) cember(u, v, h); da(u, v, o, KREM); }
  // çimenler ve bordürleri
  for (const P of CIM) { const Q = oval(P, 4); dol(Q, YESIL); alan(Q); g.strokeStyle = '#6a4b3a'; g.lineWidth = 0.2; g.stroke(); }
  for (const [a, b, d, e] of YESIL_SERIT) kutu('#61743a', a, b, d, e); kutu(BETON, T0, -99.4, 160.2, -78); kutu(BETON, T0, -66, 160.2, -51);
  kutu(YOLR, 163.4, -99.4, 165.4, -77.6); kutu(YOLR, 163.4, -69.6, 165.4, -51); kutu('#667a3e', 163.4, -101, 257, -98.6);
  // oyun parkı: koyu kauçuk, yeşil çerçeve, güneyi kiremit rengi
  kutu('#8d6a63', 240.4, -98.6, 243.4, -51); kutu('#7f7a70', 240.4, -98.6, 257.6, -95.2); kutu('#3f7a5a', 243.4, -95.2, 257.6, -69.4); kutu('#43444c', 244.4, -95, 256.8, -70.6); kutu('#93453f', 243.4, -69.4, 257.6, -51); kutu('#4a8060', 246, -66, 255, -57); cember(250.5, -61.5, 2.6, '#d8cfb8', 0.12);
  kutu('#5d7034', 257.6, -101, U1, -51); for (let i = 0; i < W * 1.4; i++) { const u = U0 + rs() * (U1 - U0), v = V0 + rs() * (V1 - V0), k = rs(); g.fillStyle = k < 0.5 ? 'rgba(20,18,16,.05)' : 'rgba(255,250,235,.045)'; const b = 0.2 + rs() * 1.1; g.fillRect(u, v, b, b * (0.4 + rs())); } // hafif kir ve ton
  return c;
}
// gece: lambaların altındaki aydınlık (yeni ışık yok). Yalnız ışığın kendisi çizilir; gölgelendirici zeminin ve eşyanın rengiyle çarpar (karda kar aydınlanır)
function geceCiz(W, H) {
  const [k, h] = tuval(W, H), kx = W / (U1 - T0), kz = H / (V1 - V0), s = (u) => (u - T0) * kx, t = (v) => (v - V0) * kz; h.fillStyle = '#2b261e'; h.fillRect(0, 0, W, H); h.globalCompositeOperation = 'lighter';
  const leke = (u, v, r, renk) => { h.save(); h.translate(s(u), t(v)); h.scale(kx, kz); const G = h.createRadialGradient(0, 0, 0, 0, 0, r); G.addColorStop(0, renk + 'c8'); G.addColorStop(0.35, renk + '78'); G.addColorStop(0.7, renk + '26'); G.addColorStop(1, renk + '00'); h.fillStyle = G; h.fillRect(-r, -r, 2 * r, 2 * r); h.restore(); };
  for (const [u, v, tur, yon] of LAMBA) leke(u + Math.sin(yon) * 0.8, V(v) + Math.cos(yon) * 0.8, tur === 2 ? 8 : 12, '#ffdca4'); leke(TAK[0] - 1, V(TAK[1]), 7, '#ffdca4'); for (const [u, v] of KABIN) leke(u - 1.6, V(v), 4, '#cfe0ff'); leke(EKRAN[0] - 2, V(EKRAN[1] - 1), 7, '#a9c4ff'); leke(BUFE[0], V(BUFE[1] - 3), 5, '#fff0d0'); leke(HAVUZ[0], V(HAVUZ[1]), 6, '#9fe0d4');
  return k;
}

// ---------------- eşya çizimleri: +Z ön, taban y = 0 ----------------
const R = {}, r = (h) => (R[h] ??= yuzey(h, 0.6, 0, 0)), sf = { pah: 0 }, DIK = PI / 2;
const AH = '#7a5236', AH2 = '#8f6543', SI = '#24262a', BZ = '#b9bcbd', TAS = '#b9ae9c', TAS2 = '#8a7d70';
const CIZ = {
  kamelya(o, L, uzak) { // sekizgen, yeşil shingle çatı; içinde karşılıklı iki kavisli bank
    const n = 8, Rk = 2.45, a0 = PI / 8, p = (i, q, y) => [Math.sin(a0 + (i * PI) / 4) * q, y, Math.cos(a0 + (i * PI) / 4) * q];
    for (let i = 0; i < n; i += uzak ? 2 : 1) { const q = p(i, Rk - 0.12, 0); o.kutu(r(AH), 0.13, 2.45, 0.13, [q[0], 1.22, q[2], 0, a0 + (i * PI) / 4, 0], sf); }
    const S1 = ['#4c7a63', '#446f5a'], KAT = uzak ? [[0, 2.42, 2.85], [1, 3.5, 0.06]] : [[0, 2.42, 2.85], [0.3, 2.76, 2.0], [0.62, 3.1, 1.12], [1, 3.5, 0.06]];
    for (let i = 0; i < n; i++) { const m = a0 + ((i + 0.5) * PI) / 4, N = [Math.sin(m) * 0.36, 0.93, Math.cos(m) * 0.36]; for (let k = 1; k < KAT.length; k++) { const [, y0, q0] = KAT[k - 1], [, y1, q1] = KAT[k]; o.dort(p(i, q0, y0), p(i + 1, q0, y0), p(i + 1, q1, y1), p(i, q1, y1), N, N, N, N, r(k % 2 ? S1[i % 2] : i % 2 ? '#507f68' : '#48755f')); }
      const D = [Math.sin(m), 0, Math.cos(m)]; o.dort(p(i, 2.85, 2.42), p(i + 1, 2.85, 2.42), p(i + 1, 2.85, 2.3), p(i, 2.85, 2.3), D, D, D, D, r('#a9c2ae')); if (!uzak) { const A = [0, -1, 0]; o.uc(p(i, 2.84, 2.31), p(i + 1, 2.84, 2.31), [0, 2.9, 0], A, A, A, r('#6d4a32')); o.kutu(r(AH), 1.84, 0.12, 0.09, [Math.sin(m) * 2.16, 2.28, Math.cos(m) * 2.16, 0, m, 0], sf); } }
    if (uzak) return; const K = o.az ? 3 : 5; for (const y of [0, PI]) for (let i = 0; i < K; i++) { const a = y + ((i - (K - 1) / 2) * 1.75) / K, w = (1.75 * 1.75) / K + 0.03; o.yer([Math.sin(a) * 1.75, 0, Math.cos(a) * 1.75, 0, a, 0], () => { for (const z of o.az ? [0] : [-0.11, 0.11]) o.kutu(r(z > 0 ? AH : AH2), w, 0.05, o.az ? 0.42 : 0.19, [0, 0.44, z], sf); o.kutu(r(AH2), w, 0.3, 0.05, [0, 0.72, 0.27, 0.16], sf); o.kutu(r('#4a3426'), 0.07, 0.42, 0.36, [0, 0.21, 0], sf); }); }
  },
  tak(o, L, uzak) { // boyu Z'de: iki ayak, uçları yukarı kıvrılan kiriş; üstündeki yazı videoda okunmuyor, boş bırakıldı
    const B = r('#7b4a30'), K = r('#33271f'), y = TAK[2] * 0.95; for (const s of [1, -1]) { o.kutu(B, 0.5, 3.5, 0.5, [-0.2, 1.75, s * y], sf); o.kutu(K, 0.42, 3.5, 0.56, [0.26, 1.75, s * y], sf); if (!uzak) { o.kutu(r('#8f8a81'), 1.2, 0.14, 0.9, [0, 0.07, s * y], sf); for (let i = 0; i < 7; i++) o.kutu(r('#a8724a'), 0.02, 0.2, 0.2, [-0.46, 0.7 + i * 0.4, s * y, DIK / 2], sf); } }
    const P = [[-4.15, 3.42], [4.15, 3.42], [4.55, 4.2], [4.75, 5], [4.35, 4.9], [3.6, 4.6], [0, 4.42], [-3.6, 4.6], [-4.35, 4.9], [-4.75, 5], [-4.55, 4.2]]; o.profil(B, P, 0.62, null, sf); o.profil(K, [[-4.6, 4.86], [-3.6, 4.52], [0, 4.34], [3.6, 4.52], [4.6, 4.86], [4.75, 5.02], [3.6, 4.74], [0, 4.56], [-3.6, 4.74], [-4.75, 5.02]], 0.8, null, sf);
    if (!uzak) for (const s of [1, -1]) for (const x of [0.325, -0.325]) o.silindir(r('#ece6da'), 0.36, 0.03, 16, [x, 4.02, s * 3.45], sf);
  },
  harfli(o, L, uzak) { // köşedeki harfli tabelanın kaidesi: harfler videoda arkadan ve bulanık, yazılmadı; Ağrı Dağı silueti ve kırmızı uçlar var. Boyu X'te
    o.kutu(r('#54585d'), 6.4, 0.22, 0.5, [0, 0.11, 0], sf); const B = r('#e9e7e1'); o.profilZ(B, [[-2.7, 0.22], [2.7, 0.22], [2.45, 0.5], [1.75, 0.86], [1.45, 0.82], [0.95, 0.6], [0.55, 0.78], [-0.5, 1.42], [-0.85, 1.36], [-1.7, 0.72], [-2.45, 0.42]], 0.14, null, sf); if (uzak) return;
    o.profilZ(r('#c9d6e2'), [[-1.05, 1.16], [-0.72, 1.02], [-0.45, 1.12], [-0.12, 1.13], [-0.5, 1.42], [-0.85, 1.36]], 0.17, null, sf); for (const s of [1, -1]) o.boylama(r('#c3262e'), 0.42, 0.16, 18, s * 2.98, 0.66, 0, sf);
  },
  lamba0(o, L, uzak) { direk(o, L, uzak, SI); }, lamba1(o, L, uzak) { direk(o, L, uzak, BZ); },
  lamba2(o, L, uzak) { // klasik fener
    o.dikey(r(SI), 0.05, 3.2, uzak ? 4 : 7, 0, 1.6, 0, { pah: 0, r2: 0.035 }); L.dikey(r('#ffe2ae'), 0.1, 0.42, uzak ? 4 : 8, 0, 3.42, 0, { pah: 0, r2: 0.2 }); if (uzak) return; o.dikey(r(SI), 0.13, 0.3, 8, 0, 0.15, 0, { pah: 0, r2: 0.08 }); o.dikey(r(SI), 0.25, 0.14, 8, 0, 3.7, 0, { pah: 0, r2: 0.06 }); o.dikey(r(SI), 0.12, 0.04, 8, 0, 3.2, 0, sf);
  },
  bank(o) { for (const s of [1, -1]) { o.kutu(r(SI), 0.05, 0.44, 0.42, [s * 0.62, 0.22, 0], sf); o.kutu(r(SI), 0.05, 0.46, 0.05, [s * 0.62, 0.66, -0.24, -0.2], sf); } for (let i = 0; i < 3; i++) o.kutu(r(i % 2 ? AH2 : AH), 1.6, 0.04, 0.13, [0, 0.46, -0.15 + i * 0.15], sf); for (let i = 0; i < 2; i++) o.kutu(r(i ? AH : AH2), 1.6, 0.13, 0.035, [0, 0.62 + i * 0.17, -0.24 - i * 0.035, -0.2], sf); },
  cop(o) { o.dikey(r('#c9bfa9'), 0.23, 0.78, 12, 0, 0.39, 0, { pah: 0, r2: 0.29 }); o.torna(r(SI), [[0, 0.3], [0.1, 0.29], [0.2, 0.2], [0.25, 0.04], [0.25, 0]], 12, [0, 0.8, 0, 0, 0, DIK]); },
  saksi(o) { o.torna(r(TAS2), [[0, 0.88], [0.16, 0.86], [0.16, 0.8]], 18, [0, 0, 0, 0, 0, DIK]); o.torna(r(TAS), [[0.12, 0.76], [0.42, 0.74], [0.5, 0.66], [0.5, 0.42], [0.34, 0.4]], 18, [0, 0, 0, 0, 0, DIK]); o.dikey(r('#4a3a2a'), 0.42, 0.02, 12, 0, 0.36, 0, sf); for (let i = 0; i < (o.az ? 3 : 6); i++) o.cubuk(r(i % 2 ? '#5d7a3a' : '#7b8a45'), [Math.sin(i) * 0.14, 0.36, Math.cos(i) * 0.14], [Math.sin(i * 2.1) * 0.34, 0.86 + (i % 3) * 0.12, Math.cos(i * 2.1) * 0.34], 0.07, 0.01, 4, true); },
  dalga(o) { const P = (t) => [(t - 0.5) * 4, Math.sin((t - 0.5) * PI * 2) * 0.55]; const n = o.az ? 6 : 12; for (let i = 0; i < n; i++) { const a = P(i / n), b = P((i + 1) / n), l = Math.hypot(b[0] - a[0], b[1] - a[1]); o.kutu(r(i % 2 ? AH : AH2), l + 0.05, 0.07, 0.46, [(a[0] + b[0]) / 2, 0.45, (a[1] + b[1]) / 2, 0, -Math.atan2(b[1] - a[1], b[0] - a[0]), 0], sf); } for (const t of [0.1, 0.37, 0.63, 0.9]) o.dikey(r('#e4e1d8'), 0.13, 0.42, 9, P(t)[0], 0.21, P(t)[1], { pah: 0, r2: 0.2 }); },
  havuz(o, L, uzak) { o.torna(r(TAS2), [[0, 3.42], [0.14, 3.4], [0.14, 3.2]], uzak ? 14 : 36, [0, 0, 0, 0, 0, DIK]); o.torna(r('#c7bcaa'), [[0.1, 3.2], [0.44, 3.14], [0.52, 3.04], [0.52, 2.74], [0.46, 2.66], [0.1, 2.64]], uzak ? 14 : 36, [0, 0, 0, 0, 0, DIK]); },
  kabin(o, L, uzak) { // bankamatik kabini (adsız): beyaz panel gövde, kırmızı uç duvarı ve kapısı, çökük koyu çatı; makineler caddeye (-X) bakar
    const BY = r('#e9e9e4'), KZ = r('#b9202b'), AL = r('#a9adaf'), GR = r('#33363b'); o.kutu(BY, 1.75, 2.56, 3.5, [0, 1.28, 0], sf); o.kutu(KZ, 1.77, 2.7, 0.06, [0, 1.38, 1.75], sf); o.kutu(r('#4a211d'), 1.62, 0.04, 3.36, [0, 2.58, 0], sf);
    for (const s of [1, -1]) o.kutu(BY, 0.07, 0.24, 3.5, [s * 0.84, 2.66, 0], sf); o.kutu(BY, 1.75, 0.24, 0.07, [0, 2.66, -1.715], sf); if (uzak) return;
    o.kutu(GR, 1.8, 0.13, 3.58, [0, 0.065, 0], sf); if (!o.az) { for (const a of [1, -1]) { for (const z of [-1.72, 1.7]) o.kutu(AL, 0.06, 2.6, 0.06, [a * 0.87, 1.42, z], sf); o.kutu(AL, 0.09, 0.03, 3.52, [a * 0.845, 2.79, 0], sf); } for (const z of [-0.86, 0, 0.86]) o.kutu(r('#bfc0bc'), 0.012, 2.4, 0.025, [0.876, 1.34, z], sf); for (let i = 0; i < 4; i++) o.kutu(r('#8d9194'), 0.02, 0.03, 0.5, [0.88, 2.12 + i * 0.07, -1.28], sf); } // arka: panel ekleri, havalandırma
    o.kutu(r('#8a1720'), 0.92, 2.06, 0.03, [0.2, 1.17, 1.785], sf); o.kutu(r('#c72a35'), 0.82, 1.96, 0.03, [0.2, 1.15, 1.795], sf); o.kutu(r('#1d2329'), 0.46, 0.6, 0.02, [0.2, 1.62, 1.812], sf); if (!o.az) { o.kutu(AL, 0.04, 0.2, 0.05, [-0.12, 1.08, 1.83], sf); o.kutu(AL, 0.7, 0.03, 0.05, [0.2, 0.2, 1.81], sf); } // kapı
    for (const z of [-0.86, 0.86]) { o.kutu(KZ, 0.06, 2.1, 1.3, [-0.89, 1.2, z], sf); o.kutu(GR, 0.05, 1.5, 0.94, [-0.905, 1.22, z], sf); L.kutu(r('#9fc4ff'), 0.03, 0.34, 0.44, [-0.925, 1.56, z - 0.1], sf); L.kutu(r('#fff2d8'), 0.05, 0.05, 0.9, [-0.925, 2.06, z], sf); o.kutu(AL, 0.2, 0.04, 0.8, [-0.99, 1.08, z, 0, 0, 0.3], sf); if (o.az) continue; // makine: ekran, tuş rafı, üstte ışık
      o.kutu(r('#15181b'), 0.03, 0.1, 0.3, [-0.93, 1.28, z - 0.1], sf); o.kutu(r('#c9ccce'), 0.03, 0.22, 0.14, [-0.93, 1.5, z + 0.28], sf); L.kutu(r('#6fe08a'), 0.02, 0.025, 0.09, [-0.945, 1.5, z + 0.28], sf); o.kutu(r('#5f656a'), 0.03, 0.34, 0.8, [-0.925, 0.72, z], sf); for (const y of [-0.66, 0.66]) o.kutu(r('#d6d8d8'), 0.42, 1.2, 0.03, [-1.08, 1.5, z + y], sf); }
  },
  bufe(o, L, uzak) { // koyu gövde, kırmızı oluklu çatı, tezgâh, soğutucular, kapalı şemsiyeler
    o.kutu(r('#2d2e31'), 2.1, 2.4, 3.2, [0, 1.2, 0], sf); o.kutu(r('#a02a24'), 2.6, 0.07, 3.7, [0, 2.52, 0, 0, 0, 0.09], sf); if (uzak) return; if (!o.az) for (let i = 0; i < 11; i++) o.kutu(r('#8a221d'), 2.6, 0.05, 0.12, [0, 2.57, -1.7 + i * 0.34, 0, 0, 0.09], sf);
    L.kutu(r('#fff1cf'), 1.5, 0.75, 0.03, [0, 1.55, -1.61], sf); o.kutu(r('#8a6a48'), 1.7, 0.06, 0.4, [0, 1.1, -1.78], sf); o.kutu(r('#e8e8e6'), 0.75, 1.75, 0.7, [1.75, 0.87, -1.9], sf); o.kutu(r('#b3202a'), 0.77, 0.24, 0.72, [1.75, 1.82, -1.9], sf); L.kutu(r('#dfeaff'), 0.6, 1.3, 0.03, [1.75, 0.92, -2.27], sf); o.kutu(r('#c22a2a'), 1.15, 0.9, 0.62, [-1.2, 0.45, -2.6], sf); o.kutu(r('#e9e7e2'), 1.17, 0.08, 0.64, [-1.2, 0.92, -2.6], sf);
  },
  semsiye(o) { o.dikey(r('#d9d7d0'), 0.26, 0.1, 10, 0, 0.05, 0, sf); o.dikey(r('#8f9294'), 0.025, 2.3, 5, 0, 1.2, 0, sf); o.torna(r('#c0212b'), [[0, 0.04], [0.1, 0.15], [0.9, 0.1], [1.45, 0.02]], 7, [0, 0.85, 0, 0, 0, DIK]); },
  kumbara(o) { o.kutu(r('#2a68b4'), 1.1, 1.75, 0.95, [0, 0.95, 0], sf); o.profilZ(r('#3f8ad6'), [[-0.55, 1.8], [0.55, 1.8], [0.42, 2.02], [-0.42, 2.02]], 0.95, null, sf); o.kutu(r('#173f72'), 0.72, 0.3, 0.04, [0, 1.5, 0.48], sf); o.kutu(r('#e8ecef'), 0.7, 0.55, 0.03, [0, 0.8, 0.48], sf); },
  dolap(o, L) { for (const s of [1, -1]) o.kutu(r('#e6e8e8'), 0.09, 1.7, 0.62, [s * 0.5, 0.85, 0], sf); o.kutu(r('#e6e8e8'), 1.06, 0.12, 0.7, [0, 0.4, 0], sf); o.kutu(r('#d9dcdc'), 0.92, 0.7, 0.3, [0, 0.95, -0.12], sf); L.kutu(r('#bfe0ff'), 0.4, 0.26, 0.02, [0, 1.05, 0.05], sf); o.kutu(r('#e6e8e8'), 1.45, 0.05, 1.05, [0, 1.84, 0, 0.32], sf); o.kutu(r('#1f2b45'), 1.35, 0.03, 0.95, [0, 1.875, 0.01, 0.32], sf); },
  golge(o, L, uzak) { // küçük, iki katlı koyu çatılı gölgelik
    for (const [a, b] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) o.kutu(r('#a08a6a'), 0.1, 2.1, 0.1, [a * 0.85, 1.05, b * 0.85], sf); const c = (y0, y1, a, b) => { for (let i = 0; i < 4; i++) { const t = (i * PI) / 2 + PI / 4, q = (k, d, y) => [Math.sin(t + (k * PI) / 2) * d, y, Math.cos(t + (k * PI) / 2) * d], m = t + PI / 4, N = [Math.sin(m) * 0.5, 0.85, Math.cos(m) * 0.5]; o.dort(q(0, a, y0), q(1, a, y0), q(1, b, y1), q(0, b, y1), N, N, N, N, r('#3b302b')); if (!uzak) { const A = [0, -1, 0]; o.uc(q(0, a, y0 - 0.01), q(1, a, y0 - 0.01), [0, y0, 0], A, A, A, r('#5a4636')); } } }; c(2.1, 2.5, 1.75, 0.55); if (uzak) return; c(2.55, 2.8, 0.75, 0.05); o.kutu(r(AH2), 1.3, 0.05, 0.6, [0, 0.72, 0], sf); for (const s of [1, -1]) o.kutu(r(AH), 1.3, 0.05, 0.26, [0, 0.43, s * 0.58], sf); o.kutu(r(AH), 0.1, 0.7, 0.8, [0, 0.35, 0], sf);
  },
  ekran(o, L) { // ışıklı ekran: karlı dağ ve çayır (kendi çizimimiz)
    for (const s of [1, -1]) o.kutu(r('#35383d'), 0.45, 3.4, 0.4, [s * 0.75, 1.7, -0.1], sf); o.kutu(r('#1d1f23'), 4.5, 2.75, 0.34, [0, 4.35, 0], sf); const y = 4.35, W = 2.12, H = 1.25, ser = (renk, P, z) => L.profilZ(r(renk), P.map(([a, b]) => [a * W, y + b * H]), 0.02, [0, 0, z], sf);
    ser('#8fbdf2', [[-1, -1], [1, -1], [1, 1], [-1, 1]], 0.18); ser('#6f7f9e', [[-1, -0.35], [1, -0.35], [1, -0.05], [0.72, 0.16], [0.5, -0.02], [-0.02, 0.62], [-0.2, 0.7], [-0.34, 0.6], [-1, -0.12]], 0.19); ser('#f6f9ff', [[-0.56, 0.32], [-0.3, 0.22], [-0.16, 0.34], [0.02, 0.2], [0.2, 0.33], [-0.02, 0.62], [-0.2, 0.7], [-0.34, 0.6]], 0.2); ser('#6fae58', [[-1, -1], [1, -1], [1, -0.4], [0.3, -0.24], [-0.4, -0.38], [-1, -0.26]], 0.2);
  },
  kule(o, L, uzak, i) { // oyun kulesi: mavi ayak, sarı kubbe, kaydırak
    const M = r('#2457c5'), SR = r('#e8c21a'); for (const [a, b] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) o.kutu(M, 0.1, 2.5, 0.1, [a * 0.55, 1.25, b * 0.55], sf); o.torna(M, [[0, 0.98], [0.14, 0.94], [0.16, 0.7]], uzak ? 6 : 12, [0, 2.5, 0, 0, 0, DIK]); o.torna(SR, [[0.1, 0.74], [0.4, 0.6], [0.66, 0.3], [0.74, 0]], uzak ? 6 : 12, [0, 2.5, 0, 0, 0, DIK]); o.kutu(r('#2f3f66'), 1.15, 0.08, 1.15, [0, 1.2, 0], sf); if (uzak) return;
    for (const [x, z, a] of [[0, 0.56, 0], [i ? 0.56 : -0.56, 0, DIK]]) o.kutu(i === 1 ? SR : M, 1.0, 0.6, 0.05, [x, 1.58, z, 0, a, 0], sf); const K = i === 2 ? '#22b8cc' : '#d8359a'; if (i !== 1) o.yer([0, 0, 0, 0, i ? 0.5 : -DIK - 0.2, 0], () => { o.kutu(r(K), 0.52, 0.05, 2.5, [0, 0.7, 1.55, 0.48], sf); for (const s of [1, -1]) o.kutu(r(K), 0.05, 0.22, 2.5, [s * 0.26, 0.79, 1.55, 0.48], sf); }); else for (let k = 0; k < 4; k++) o.kutu(SR, 0.7, 0.05, 0.05, [0, 0.25 + k * 0.28, 0.75 - k * 0.05], sf);
  },
  kopru(o, L, uzak, l) { o.kutu(r('#e8c21a'), 0.7, 0.07, l, [0, 1.22, 0], sf); for (const s of [1, -1]) o.kutu(r('#e8c21a'), 0.05, 0.62, l, [s * 0.36, 1.55, 0], sf); },
  salincak(o) { const M = r('#2f7fd0'), T = r('#2bb3c9'); for (const s of [1, -1]) for (const z of [1, -1]) o.cubuk(M, [s * 1.5, 0, z * 0.7], [s * 1.35, 2.1, 0], 0.045, 0.04, 5, true); o.cubuk(T, [-1.4, 2.1, 0], [1.4, 2.1, 0], 0.045, 0.045, 5, true); for (const s of [1, -1]) { for (const k of [1, -1]) o.kutu(r('#6b6f73'), 0.015, 1.5, 0.015, [s * 0.65 + k * 0.2, 1.33, 0], sf); o.kutu(M, 0.46, 0.08, 0.24, [s * 0.65, 0.55, 0], sf); } },
  yay(o, L, uzak, i) { o.dikey(r('#55595d'), 0.09, 0.4, 7, 0, 0.2, 0, sf); o.kutu(r(i ? '#2c78d8' : '#b7c92e'), 0.2, 0.4, 0.85, [0, 0.58, 0], { pah: 0.05 }); o.kutu(r('#e8c21a'), 0.5, 0.05, 0.05, [0, 0.86, 0.2], sf); },
  kulube(o) { o.kutu(r('#cfc4ac'), 2.6, 2.1, 1.7, [0, 1.05, 0], sf); o.kutu(r('#4a5560'), 1.5, 0.8, 0.04, [0, 1.4, -0.86], sf); o.kutu(r('#c8562a'), 3.1, 0.08, 2.2, [0, 2.24, 0, 0.1], sf); },
  levha(o) { o.kutu(r('#8f9294'), 0.06, 0.7, 0.06, [0, 0.35, 0], sf); o.kutu(r('#e6e4dc'), 0.7, 0.75, 0.05, [0, 0.95, 0, -0.15], sf); },
};
function direk(o, L, uzak, renk) { // tepesi L: uzun kol önde, kısa kol arkada ve aşağıda
  o.dikey(r(renk), 0.06, 4.4, uzak ? 4 : 7, 0, 2.2, 0, { pah: 0, r2: 0.05 }); o.kutu(r(renk), 0.14, 0.07, 1.05, [0, 4.46, 0.46, -0.12], sf); L.kutu(r('#fff0cf'), 0.12, 0.03, 0.72, [0, 4.44, 0.58, -0.12], sf); if (uzak) return; o.kutu(r(renk), 0.24, 0.05, 0.24, [0, 0.025, 0], sf); o.kutu(r(renk), 0.1, 0.06, 0.55, [0, 3.62, -0.25, -0.1], sf); L.kutu(r('#fff0cf'), 0.08, 0.025, 0.3, [0, 3.585, -0.34, -0.1], sf);
}
const cali = (o, [, , b, tur, renk], uzak) => { const R0 = r(renk), n = uzak ? 5 : 8; if (tur === 1) { o.torna(R0, uzak ? [[0, b * 0.26], [b, 0.02]] : [[0.05, 0.05], [0.12, b * 0.3], [b * 0.38, b * 0.2], [b * 0.4, b * 0.25], [b * 0.72, b * 0.11], [b * 0.73, b * 0.15], [b, 0.01]], n, [0, 0, 0, 0, 0, DIK]); return; } if (tur === 0) { o.torna(R0, [[0.02, b * 0.12], [b * 0.22, b * 0.42], [b * 0.55, b * 0.46], [b * 0.85, b * 0.28], [b, 0.01]], n, [0, 0, 0, 0, 0, DIK]); if (!uzak) for (let i = 0; i < 6; i++) { const a = i * 1.05; o.torna(R0, [[0, b * 0.18], [b * 0.2, b * 0.13], [b * 0.32, 0.01]], 5, [Math.sin(a) * b * 0.3, b * (0.45 + (i % 3) * 0.13), Math.cos(a) * b * 0.3, 0, 0, DIK]); } return; }
  for (let i = 0; i < (uzak ? 4 : 13); i++) { const a = i * 2.4, q = 0.25 + (i % 4) * 0.09; o.cubuk(R0, [0, 0, 0], [Math.sin(a) * b * q, b * (0.7 + ((i * 7) % 5) * 0.075), Math.cos(a) * b * q], 0.03, 0.01, 4, true); } };

const diken = (o, y, A, B, q, w) => { const k = [0, 1, 2].map((i) => [Math.sin(w + (i * PI * 2) / 3), 0.35, Math.cos(w + (i * PI * 2) / 3)]), P = k.map(([a, , b]) => [A[0] + a * q, A[1], A[2] + b * q]); for (let i = 0; i < 3; i++) { const j = (i + 1) % 3; o.uc(P[i], P[j], B, k[i], k[j], [0, 1, 0], y); } }; // üç yüzlü sivri yaprak demeti

// ---------------- su ----------------
function suAgi(h, mobil, gece) { // havuzun yüzü ve fıskiye; kışın donar, fışkırmaz (hava: zaman, kar)
  const p = [], n = [], a = [], N = mobil ? 10 : 20, ek = (P, Nn, s) => { p.push(...P); n.push(...Nn); a.push(...s); }, Y = 0.4; for (let i = 0; i < 28; i++) { const t0 = (i * PI) / 14, t1 = ((i + 1) * PI) / 14; for (const [t, q] of [[0, 0], [t0, 2.68], [t1, 2.68]]) ek([Math.sin(t) * q, Y, Math.cos(t) * q], [0, 1, 0], [-1, 0]); }
  const yay = (A, B, tepe, faz) => { const K = mobil ? 7 : 11, w = 0.022, P = (t) => [A[0] + (B[0] - A[0]) * t, Y + 4 * tepe * t * (1 - t) * (1 - 0.25 * t) + 0.02, A[1] + (B[1] - A[1]) * t]; const l = Math.hypot(B[0] - A[0], B[1] - A[1]) || 1, dx = (-(B[1] - A[1]) / l) * w, dz = ((B[0] - A[0]) / l) * w; for (let i = 0; i < K; i++) { const s = i / K, e = (i + 1) / K, q0 = P(s), q1 = P(e); for (const [ax, ay, az] of [[dx, 0, dz], [0, w, 0]]) { const k = [[q0[0] - ax, q0[1] - ay, q0[2] - az, s], [q0[0] + ax, q0[1] + ay, q0[2] + az, s], [q1[0] + ax, q1[1] + ay, q1[2] + az, e], [q1[0] - ax, q1[1] - ay, q1[2] - az, e]]; for (const j of [0, 1, 2, 0, 2, 3]) ek(k[j].slice(0, 3), [0, 1, 0], [k[j][3], faz]); } } };
  for (let i = 0; i < N; i++) { const t = (i * PI * 2) / N; yay([Math.sin(t) * 1.95, Math.cos(t) * 1.95], [Math.sin(t) * 0.55, Math.cos(t) * 0.55], 1.25, (i * 0.37) % 1); } for (let i = 0; i < (mobil ? 4 : 8); i++) { const t = (i * PI * 2) / (mobil ? 4 : 8) + 0.2; yay([Math.sin(t) * 0.12, Math.cos(t) * 0.12], [Math.sin(t) * 0.85, Math.cos(t) * 0.85], 1.9, (i * 0.61) % 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); g.setAttribute('aSu', new THREE.Float32BufferAttribute(a, 2)); g.translate(HAVUZ[0] - OU, h, V(HAVUZ[1]) - OV);
  const m = new THREE.MeshStandardMaterial({ color: '#4c8a80', roughness: 0.14, metalness: 0, side: THREE.DoubleSide, emissive: '#3f9c8c', emissiveIntensity: 0 }), H = globalThis.__agridaHavaU, sifir = { value: 0 };
  m.onBeforeCompile = (s) => { Object.assign(s.uniforms, { uSuT: H?.zaman ?? sifir, uSuKar: H?.kar ?? sifir }); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 aSu; varying vec2 vSu; varying vec2 vSp;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvSu = aSu; vSp = position.xz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vSu; varying vec2 vSp; uniform float uSuT, uSuKar;').replace('#include <color_fragment>', `#include <color_fragment>
      float buz = smoothstep(0.35, 0.6, uSuKar), fis = step(-0.5, vSu.x);
      if (fis > 0.5) { if (buz > 0.5 || fract(vSu.x * 5.0 - uSuT * 1.7 + vSu.y * 7.0) > 0.62) discard; diffuseColor.rgb = vec3(0.82, 0.93, 0.92); }
      else { float d = sin(vSp.x * 9.0 + uSuT * 2.1) * sin(vSp.y * 11.0 - uSuT * 1.7) + 0.6 * sin((vSp.x + vSp.y) * 17.0 + uSuT * 3.1); diffuseColor.rgb *= 1.0 + 0.16 * d * (1.0 - buz); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.78, 0.84, 0.88), buz * 0.85); }`).replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance *= clamp(diffuseColor.g * 3.4 - 0.1, 0.25, 1.7);'); }; // gece de dalgalı görünsün
  m.customProgramCacheKey = () => 'bazit-park-su2'; const o = new THREE.Mesh(g, m); o.name = 'bazit_park_su'; gece.push([m, 0.42]); return o;
}

// ---------------- kuruluş ----------------
export function bazitParkKur(zemin, { mobil = false } = {}) {
  const grup = new THREE.Group(), [KX, KZ] = dunya(OU, OV), KY = zemin.y(KX, KZ); grup.name = 'bazit_park'; grup.position.set(KX, KY, KZ); grup.rotation.y = -ACI;
  const pay = (u) => PAY * Math.min(1, Math.max(0.03, (U1 - u) / 2.4)), h = (u, v) => { const [x, z] = dunya(u, v); return zemin.y(x, z) + pay(u) - KY; }; // doğu kenarı araziye iner
  const mal = (o) => AYAR.malzeme?.('bina', o, THREE) ?? new THREE.MeshStandardMaterial(o), doc = typeof document !== 'undefined', gece = [], daire = [], kutular = [];
  // ---- eşya: yakın ve uzak hâl ----
  const eski = Orgu.sade, kur = (uzak) => { Orgu.sade = mobil || uzak; const o = new Orgu(), L = new Orgu(); o.az = L.az = mobil || uzak;
    const koy = (ad, u, v, yon = 0, ek) => { const y = h(u, v), t = [u - OU, y, v - OV, 0, yon, 0]; o.yer(t, () => L.yer(t, () => CIZ[ad](o, L, uzak, ek))); }, kv = (ad, u, v, yon, ek) => koy(ad, u, V(v), yon, ek);
    for (const [u, v] of KAMELYA) kv('kamelya', u, v, u > 230 ? DIK : u < 180 ? 0.35 : 0); kv('tak', TAK[0], TAK[1]); kv('harfli', 160.9, -89.9, -DIK - 0.3); for (const [u, v, t, a] of LAMBA) kv('lamba' + t, u, v, a); kv('havuz', HAVUZ[0], HAVUZ[1]); for (const [u, v] of KABIN) kv('kabin', u, v); kv('bufe', BUFE[0], BUFE[1]); kv('ekran', EKRAN[0], EKRAN[1], -1.05);
    KULE.forEach(([u, v], i) => kv('kule', u, v, -0.45, i)); for (const [u, v] of GOLGE) kv('golge', u, v); kv('kulube', KULUBE[0], KULUBE[1]); kv('kumbara', 198.4, -82.1, 0.1);
    for (const [u0, v0, u1, v1, b, kor] of HAT) { const l = Math.hypot(u1 - u0, v1 - v0), n = Math.max(1, Math.round(l / 6)), a = Math.atan2(u1 - u0, v1 - v0), sr = r('#9a9284'), hp = r('#bdb5a6'); for (let i = 0; i < n; i++) { const s = (i + 0.5) / n, u = u0 + (u1 - u0) * s, v = v0 + (v1 - v0) * s, y0 = h(u0 + ((u1 - u0) * i) / n, v0 + ((v1 - v0) * i) / n), y1 = h(u0 + ((u1 - u0) * (i + 1)) / n, v0 + ((v1 - v0) * (i + 1)) / n), t = [u - OU, (y0 + y1) / 2, v - OV, -Math.atan2(y1 - y0, l / n), a, 0]; t[4] = a; // boyu Z'de
        o.yer([t[0], t[1], t[2], 0, a, 0], () => o.yer([0, 0, 0, t[3], 0, 0], () => { const w = l / n + 0.02; o.kutu(sr, 0.3, b + 0.5, w, [0, (b - 0.5) / 2, 0], sf); if (uzak) return; o.kutu(hp, 0.38, 0.07, w, [0, b + 0.03, 0], sf); if (!kor) return; const K = r('#33363a'); for (const y of mobil ? [0.86] : [0.5, 0.86]) o.kutu(K, 0.04, 0.04, w, [0, b + y, 0], sf); for (let k = 0; k < 3; k++) o.kutu(K, 0.05, 0.9, 0.05, [0, b + 0.45, -w / 2 + ((k + 0.5) * w) / 3], sf); })); } }
    for (const q of CALI) o.yer([q[0] - OU, h(q[0], V(q[1])), V(q[1]) - OV, 0, q[0] * 3, 0], () => cali(o, q, uzak));
    // süs otu: yakında dağınık sivri demetler, uzakta alçak sırt
    let t = 5; const rs = () => ((t = (t * 16807) % 2147483647) / 2147483647), RO = ['#8c7a3a', '#a48c49', '#6e7a36', '#7f8440', '#b19a58']; for (const [en, boy, P] of OT) for (let i = 1; i < P.length; i++) { const [a, b] = [P[i - 1], P[i]].map(([u, v]) => [u, V(v)]), l = Math.hypot(b[0] - a[0], b[1] - a[1]), yon = Math.atan2(b[0] - a[0], b[1] - a[1]), nk = (s) => [a[0] + (b[0] - a[0]) * s, a[1] + (b[1] - a[1]) * s];
      if (uzak) { const n = Math.ceil(l / 9); for (let k = 0; k < n; k++) { const [u, v] = nk((k + 0.5) / n); o.kutu(r('#857a3c'), en, boy, l / n, [u - OU, h(u, v) + boy * 0.4, v - OV, 0, yon, 0], { pah: 0, bic: (x, y) => (y > 0 ? [-x * en * 0.36, 0, 0] : [0, 0, 0]) }); } continue; }
      const n = Math.round(l / (mobil ? 0.62 : 0.28)); for (let k = 0; k < n; k++) { const [u, v] = nk((k + rs()) / n), e = (rs() - 0.5) * en, x = u + Math.cos(yon) * e, z = v - Math.sin(yon) * e, y = h(x, z), b1 = boy * (0.65 + rs() * 0.5); for (let q = 0; q < (mobil ? 3 : 6); q++) { const w = rs() * 6.3, d = 0.1 + rs() * 0.28; diken(o, r(RO[Math.floor(rs() * 5)]), [x - OU, y - 0.03, z - OV], [x - OU + Math.sin(w) * d, y + b1 * (0.75 + rs() * 0.35), z - OV + Math.cos(w) * d], mobil ? 0.13 : 0.075, w); } } }
    if (!uzak) { for (const [u, v, a] of BANK) kv('bank', u, v, a); for (const [u, v] of COP) kv('cop', u, v); for (const [u, v] of SAKSI) kv('saksi', u, v); for (const [u, v, a] of DALGA) kv('dalga', u, v, a); kv('dolap', 219.4, -70.6, PI); for (const [u, v] of [[203.4, -55], [206.6, -52.9], [215.4, -60.6]]) kv('semsiye', u, v);
      for (let i = 0; i < 2; i++) { const [a, b] = [KULE[i], KULE[i + 1]].map(([u, v]) => [u, V(v)]), l = Math.hypot(b[0] - a[0], b[1] - a[1]); koy('kopru', (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, Math.atan2(b[0] - a[0], b[1] - a[1]), l - 1); } kv('salincak', SALINCAK[0], SALINCAK[1], 0.5); kv('yay', 248.6, -74, 0.8, 1); kv('yay', 246.4, -84.8, 0.3, 0); kv('yay', 254.6, -77, 2, 1);
      if (!mobil) { for (const [u, v, a] of [[183, -67.6, PI], [177, -87.2, 0], [193.8, -91, 0], [223.6, -88.2, 0]]) kv('levha', u, v, a); for (let i = 0; i < 6; i++) o.torna(r(i % 2 ? '#a59c8e' : '#8f877b'), [[0, 0.3], [0.2, 0.28], [0.36, 0.05]], 6, [188.8 + i * 0.42 - OU, h(189, V(-85)), V(-85.3 + i * 0.22) - OV, 0, i, DIK]); } }
    return [o, L]; };
  const [Y, YL] = kur(false), [Z, ZL] = kur(true); Orgu.sade = eski;
  // ---- zemin ağı ----
  const zp = [], zn = [], zu = [], zi = [], ADIM = mobil ? 7 : 4, nu = Math.round((U1 - U0) / ADIM), nv = Math.round((V1 - V0) / ADIM), us = Array.from({ length: nu + 1 }, (_, i) => U0 + ((U1 - U0) * i) / nu); us.splice(nu, 0, U1 - 2.4);
  const nk = (u, v, dus, N) => { zp.push(u - OU, h(u, v) - dus, v - OV); zn.push(...N); zu.push((u - T0) / (U1 - T0), 1 - (v - V0) / (V1 - V0)); return zp.length / 3 - 1; }, izg = us.map((u) => Array.from({ length: nv + 1 }, (_, j) => nk(u, V0 + ((V1 - V0) * j) / nv, 0, [0, 1, 0])));
  for (let i = 1; i < izg.length; i++) for (let j = 1; j <= nv; j++) { const [a, b, c, d] = [izg[i - 1][j - 1], izg[i][j - 1], izg[i][j], izg[i - 1][j]]; zi.push(a, c, b, a, d, c); }
  { const kenar = (A, B, N) => { const L = Math.max(2, Math.round(Math.hypot(B[0] - A[0], B[1] - A[1]) / 6)); for (let i = 0; i < L; i++) { const p = [A[0] + ((B[0] - A[0]) * i) / L, A[1] + ((B[1] - A[1]) * i) / L], q = [A[0] + ((B[0] - A[0]) * (i + 1)) / L, A[1] + ((B[1] - A[1]) * (i + 1)) / L], [a, b, c, d] = [nk(...p, 0, N), nk(...q, 0, N), nk(...q, 0.7, N), nk(...p, 0.7, N)]; zi.push(a, b, c, a, c, d); } }; kenar([U1, V0], [U0, V0], [0, 0, -1]); kenar([U0, V0], [U0, V1], [-1, 0, 0]); kenar([U0, V1], [U1, V1], [0, 0, 1]); }
  { const [A, B] = ON.map(V), n = 4, us2 = (v) => [KENAR(v) + 0.16, U0], L = Array.from({ length: n + 1 }, (_, j) => A + ((B - A) * j) / n).map((v) => us2(v).map((u) => [nk(u, v, 0, [0, 1, 0]), nk(u, v, 0.05, [-1, 0, 0])])); // takın önü: kaldırımın üstünde, bordüre kadar
    for (let j = 1; j <= n; j++) { const [[a, a2], [b]] = L[j - 1], [[d, d2], [c]] = L[j]; zi.push(a, c, b, a, d, c, a2, d2, d, a2, d, a); } }
  const zg = new THREE.BufferGeometry(); zg.setAttribute('position', new THREE.Float32BufferAttribute(zp, 3)); zg.setAttribute('normal', new THREE.Float32BufferAttribute(zn, 3)); zg.setAttribute('uv', new THREE.Float32BufferAttribute(zu, 2)); zg.setIndex(zi);
  const W = mobil ? 1024 : 2048, map = doc ? dokuYap(desenCiz(W, W / 2), false) : null, emap = doc ? dokuYap(geceCiz(512, 256), false) : null; if (map) { map.anisotropy = mobil ? 4 : 12; }
  const zm = tasEkle(mal({ map, emissive: '#ffffff', emissiveMap: emap, emissiveIntensity: 0 })), uGece = { value: 0 }, lm = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.5, emissive: '#ffffff', emissiveIntensity: 0 }), em = esyaIsik(mal({ vertexColors: true }), emap, uGece); gece.push([zm, GECE], [lm, 2.2]);
  lm.onBeforeCompile = (s) => { s.fragmentShader = s.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\nvec3 parkL = diffuseColor.rgb; diffuseColor.rgb *= 0.55;').replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance *= parkL;'); }; lm.customProgramCacheKey = () => 'bazit-park-lamba1'; // gece her parça kendi renginde parlar
  const koy = (g, m, ad, kok, golge = false) => { const o = new THREE.Mesh(g, m); g.computeBoundingSphere(); o.name = 'bazit_park_' + ad; o.castShadow = golge && !mobil; o.receiveShadow = m !== lm; m.userData.outlineParameters = { visible: false }; kok.add(o); return o; };
  koy(zg, zm, 'zemin', grup); const lod = new THREE.LOD(), yakin = new THREE.Group(), uzak = new THREE.Group(); lod.name = 'bazit_park_esya'; koy(Y.duzGeometri(), em, 'yakin', yakin, true); koy(YL.duzGeometri(), lm, 'isik', yakin); yakin.add(suAgi(h(HAVUZ[0], V(HAVUZ[1])), mobil, gece)); koy(Z.duzGeometri(), em, 'uzak', uzak); koy(ZL.duzGeometri(), lm, 'isik_uzak', uzak);
  lod.addLevel(yakin, 0); lod.addLevel(uzak, mobil ? 85 : 150, 0.06); grup.add(lod);

  // ---- katı parçalar ----
  const D = (u, v, q) => daire.push([...dunya(u, v), q]), K = (u, v, yon, en, boy) => kutular.push([...dunya(u, v), yon - ACI, en, boy]), yanA = (a, d) => [Math.sin(a) * d, Math.cos(a) * d];
  for (const [u, v0] of KAMELYA) { const v = V(v0), don = u > 230 ? DIK : u < 180 ? 0.35 : 0; for (let i = 0; i < 8; i++) { const [a, b] = yanA(don + PI / 8 + (i * PI) / 4, 2.33); D(u + a, v + b, 0.16); } for (const y of [0, PI]) for (let i = -1; i <= 1; i++) { const t = don + y + i * 0.58, [a, b] = yanA(t, 1.82); K(u + a, v + b, t, 0.52, 0.26); } }
  D(HAVUZ[0], V(HAVUZ[1]), 3.3); for (const s of [1, -1]) K(TAK[0], V(TAK[1]) + s * TAK[2] * 0.95, 0, 0.5, 0.36); K(160.9, V(-89.9), -DIK - 0.3, 3.2, 0.3); for (const [u, v] of LAMBA) D(u, V(v), 0.17); for (const [u, v] of COP) D(u, V(v), 0.32); for (const [u, v] of SAKSI) D(u, V(v), 0.86); for (const [u, v] of KABIN) K(u, V(v), 0, 0.9, 1.78);
  for (const [u, v, a] of BANK) K(u, V(v), a, 0.8, 0.27); for (const [u, v, a] of DALGA) for (const x of [-1.3, 0, 1.3]) { const z = Math.sin((x / 4) * PI * 2) * 0.55; K(u + x * Math.cos(a) + z * Math.sin(a), V(v) - x * Math.sin(a) + z * Math.cos(a), a, 0.6, 0.34); }
  K(BUFE[0], V(BUFE[1]), 0, 1.08, 1.65); K(BUFE[0] + 1.75, V(BUFE[1]) - 1.9, 0, 0.4, 0.36); K(BUFE[0] - 1.2, V(BUFE[1]) - 2.6, 0, 0.6, 0.33); K(198.4, V(-82.1), 0.1, 0.58, 0.5); K(219.4, V(-70.6), PI, 0.58, 0.34); K(KULUBE[0], V(KULUBE[1]), 0, 1.35, 0.9); { const [a, b] = yanA(-1.05 + DIK, 0.75); for (const s of [1, -1]) D(EKRAN[0] + a * s, V(EKRAN[1]) + b * s, 0.3); }
  for (const [u, v] of GOLGE) { for (const [a, b] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) D(u + a * 0.85, V(v) + b * 0.85, 0.12); K(u, V(v), 0, 0.66, 0.7); } for (const [u, v] of KULE) K(u, V(v), -0.45, 0.62, 0.62); for (const s of [1, -1]) { const a = 0.5 + DIK; D(SALINCAK[0] + Math.sin(a) * 1.45 * s, V(SALINCAK[1]) + Math.cos(a) * 1.45 * s, 0.4); } for (const [u, v, b, tur] of CALI) D(u, V(v), tur === 1 ? b * 0.2 : tur ? 0.2 : b * 0.3);
  for (const [u0, v0, u1, v1] of HAT) K((u0 + u1) / 2, (v0 + v1) / 2, Math.atan2(u1 - u0, v1 - v0), 0.2, Math.hypot(u1 - u0, v1 - v0) / 2);
  inceEngelEkle(zemin, { daire, kutu: kutular });
  // yürüme yüzeyi parkın döşemesi; bütün alan arabaya kapalı
  const eskiY = zemin.yuzeyY, eskiA = zemin.yayaMi; if (eskiY) zemin.yuzeyY = (x, z, ...k) => { const e = eskiY.call(zemin, x, z, ...k); return parkta(x, z) ? Math.max(e, zemin.y(x, z) + pay(yerel(x, z)[0])) : e; };
  zemin.yayaMi = (x, z, ...k) => parkta(x, z, 0.5) || (eskiA ? eskiA.call(zemin, x, z, ...k) : false);

  grup.updateMatrixWorld(true); grup.traverse((o) => { o.matrixAutoUpdate = false; }); let son = -1; const guncelle = (g = 0) => { if (Math.abs(g - son) < 0.004) return; son = g; for (const [m, k] of gece) m.emissiveIntensity = g * k; uGece.value = g; }; guncelle(0);
  const uc = (g) => (g.index ? g.index.count : g.attributes.position.count) / 3, top = (k) => { let n = 0; k.traverse((o) => { if (o.isMesh) n += uc(o.geometry); }); return n; };
  return { grup, guncelle, h, sayi: { cizim: 1 + yakin.children.length, ucgen: Math.round(uc(zg) + top(yakin)), uzakCizim: 1 + uzak.children.length, uzakUcgen: Math.round(uc(zg) + top(uzak)), engel: daire.length + kutular.length } };
}
const GECE = 1.7; // gece aydınlığının gücü
// karda basılmış yürüme yolları (u, videodaki v): tak → havuz → Kale Sk. kapısı, büfe ve oyun parkı
const IZ = [[154, -73.9, 170, -75.5], [170, -75.5, 187, -78.2], [187, -78.2, 203.8, -79.2], [203.8, -79.2, 203.4, -66], [203.4, -66, 205, -50], [203.8, -79.2, 213, -80.5], [213, -80.5, 234, -82.5], [234, -82.5, 247, -87], [187, -78.2, 186, -90], [163.9, -98, 164.6, -52]].map(([a, b, c, d]) => [a - OU, V(b) - OV, c - OU, V(d) - OV]);
const basYol = (kod) => { const f = (x) => x.toFixed(2); return kod.replace('dkKarM = yukari * ortu *', `{ float iz = 1e3; vec2 izA, izB; ${IZ.map(([a, b, c, d]) => `izA = vPark - vec2(${f(a)}, ${f(b)}); izB = vec2(${f(c - a)}, ${f(d - b)}); iz = min(iz, length(izA - izB * clamp(dot(izA, izB) / dot(izB, izB), 0.0, 1.0)));`).join(' ')}
            iz += (dkN(vDk.xz * 1.3) - 0.5) * 1.1 + (dkN(vDk.xz * 5.7) - 0.5) * 0.5; ortu *= 1.0 - 0.78 * (1.0 - smoothstep(0.55, 1.45, iz)); }
          dkKarM = yukari * ortu *`); };
// Eşya: gece zeminin ışık haritasından pay alır (yakındaki direk aydınlatıyormuş gibi), yukarı çıktıkça azalır
function esyaIsik(m, harita, uGece) {
  if (!harita) return m; const eski = m.onBeforeCompile, anahtar = m.customProgramCacheKey;
  m.onBeforeCompile = function (s, cizer) { eski?.call(this, s, cizer); s.uniforms.tParkIsik = { value: harita }; s.uniforms.uParkGece = uGece;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vParkE;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvParkE = position;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vParkE; uniform sampler2D tParkIsik; uniform float uParkGece;').replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
      if (uParkGece > 0.01) totalEmissiveRadiance += texture2D(tParkIsik, vec2((vParkE.x + ${(OU - T0).toFixed(2)}) / ${(U1 - T0).toFixed(2)}, 1.0 - (vParkE.z + ${(OV - V0).toFixed(2)}) / ${(V1 - V0).toFixed(2)})).rgb * diffuseColor.rgb * uParkGece * ${(GECE * 0.75).toFixed(2)} * (1.0 - 0.6 * smoothstep(1.5, 5.5, vParkE.y));`); };
  m.customProgramCacheKey = function () { return (anahtar?.call(this) ?? '') + '|bazit-park-esya1'; }; return m;
}
// Döşemenin 20 × 10 cm'lik taşları ve çimenin ince dokusu: yakında görünür, uzakta kendiliğinden söner
function tasEkle(m) {
  const eski = m.onBeforeCompile, anahtar = m.customProgramCacheKey;
  m.onBeforeCompile = function (s, cizer) {
    eski?.call(this, s, cizer); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vPark;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvPark = position.xz;');
    s.fragmentShader = basYol(s.fragmentShader).replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance *= diffuseColor.rgb;').replace('#include <common>', '#include <common>\nvarying vec2 vPark;\nfloat pkR(vec2 p) { return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.55); }').replace('#include <map_fragment>', `#include <map_fragment>
      { float px = max(fwidth(vPark.x), fwidth(vPark.y)), yak = 1.0 - smoothstep(0.015, 0.09, px), cim = step(diffuseColor.r * 1.12, diffuseColor.g);
        vec2 t = vPark / vec2(0.2, 0.1); t.x += 0.5 * mod(floor(t.y), 2.0); vec2 k = abs(fract(t) - 0.5) * vec2(0.2, 0.1), d = vec2(0.1, 0.05) - k; float derz = 1.0 - smoothstep(0.002, 0.006 + px, min(d.x, d.y));
        float kau = step(38.4, vPark.x) * (1.0 - step(52.6, vPark.x)); // oyun parkının kauçuğu: derzsiz, ince taneli
        vec3 tas = diffuseColor.rgb * mix((1.0 + (pkR(floor(t)) - 0.5) * 0.24) * (1.0 - 0.42 * derz), 0.9 + 0.2 * pkR(floor(vPark * 90.0)), kau);
        vec2 c = vPark * 22.0, i = floor(c), f = fract(c); f = f * f * (3.0 - 2.0 * f); float ot = mix(mix(pkR(i), pkR(i + vec2(1.0, 0.0)), f.x), mix(pkR(i + vec2(0.0, 1.0)), pkR(i + 1.0), f.x), f.y);
        diffuseColor.rgb = mix(diffuseColor.rgb, mix(tas, diffuseColor.rgb * (0.62 + 0.76 * ot), cim), yak); }`);
  };
  m.customProgramCacheKey = function () { return (anahtar?.call(this) ?? '') + '|bazit-park-tas3'; }; return m;
}
