// Patnos'un camileri: uydudan (yer, boy, yön, minare gölgesi) ve videolardan okunan ölçüler. Çizim: patnos-cami.js
//   Koordinat oyunun metresi (x doğu, z güney); aci: caminin doğu ekseninin güneye dönüşü (derece). Yerler dam kayması düşülerek tabana indirildi.
//   Kaynak: Esri uydu görüntüsü ve OSM (yer), Harun'un videoları v1, v2, v4, v8, v11 ve 25 Aralık 2026 cami videoları (büyük cami, avlu, eski taş cami). Küçük camilerin cephesi TAHMİN: uydudan yalnız dam, boy, yön, minare görünür.

// ---- Büyük cami (merkez) ----
export const BUYUK = { O: [-58.6, -30.4], aci: 7.5 };
// Avlu çiti, kuzeybatıdan saat yönünde; kapı kuzey yüzünde
export const AVLU = [[-72.8, -82.8], [-6.9, -50], [-5, -42.5], [-13.1, -20], [-20, -2.5], [-35.3, 23.1], [-115.6, 5.9], [-87.5, -57.8], [-82.2, -60.3]];
export const KAPI = { yer: [-51, -71.95], yari: 2.4 };
export const SADIRVAN = [-52.8, -60.4];
export const KAMELYA = [[-42.2, -52.2], [-32.2, -46.5], [-22.9, -41.5], [-13.1, -37.2], [-76.6, -42.6]];
export const CIM = [
  [[-70.1, -73.9], [-65.1, -72.2], [-66.3, -65.8], [-71.9, -68.1]], [[-73.4, -65.9], [-67, -63.4], [-67.8, -57.5], [-74.5, -59.7]], [[-62.2, -73.1], [-58.3, -72.2], [-61.3, -54.1], [-64.5, -54.5]],
  [[-81.7, -48.1], [-70, -45.8], [-71.1, -37.8], [-82.8, -39.1]], [[-39.8, -57.3], [-32.5, -53.8], [-34.4, -44.4], [-41, -48.1]], [[-29.6, -51.9], [-22.8, -48.8], [-24.4, -40], [-30.6, -43.1]], [[-20, -46.9], [-13.1, -43.1], [-15, -35], [-21.5, -38.5]], [[-45, -5], [-33.8, -2.5], [-36.9, 3.1], [-45, 5.6]],
];
export const BANK = [[-37.8, -30.6], [-34.1, -29.7]];
// süslü çift kollu avlu direkleri (videoda görülen düzen; metre yeri yaklaşık)
export const DIREK = [[-57, -66.5], [-45.6, -58.8], [-36.4, -60], [-31, -53.6], [-21.6, -48.6], [-42.6, -43.6], [-31.6, -39.2], [-68.4, -51.8], [-66.4, -40.6], [-23.6, -33.2]];
// avlunun yapraklı ağaçları: çim yatakların içinde [x, z, boy]; videolardaki sıklık, tek tek yeri yaklaşık. Aşağıdaki [u, v] caminin yerel metresi
export const AVLU_AGAC = [[-15, -38.4, 5.2], [-15.6, -30, 4.8], [-18, -27.8, 5.4], [-7.4, -39.2, 4.4], [-7.2, -27, 4.6], [-23.2, -12.6, 5.4], [-23, -6.9, 4.8], [-15.4, -12.4, 4.6], [20.6, -25.3, 5.2], [17.4, -20.9, 4.6], [31.2, -21.4, 5.4], [27.8, -17.3, 4.8], [38.4, -18.4, 5.2], [39.9, -13.4, 4.8]].map(([u, v, h]) => { const r = (BUYUK.aci * Math.PI) / 180, k = (n) => Math.round(n * 10) / 10; return [k(BUYUK.O[0] + Math.cos(r) * u - Math.sin(r) * v), k(BUYUK.O[1] + Math.sin(r) * u + Math.cos(r) * v), h]; });
// Hizmet yapısı: avlunun batısında, koyu kırma damlı
export const HIZMET = { O: [-101.5, -4.5], aci: 12, en: 11, boy: 15 };

// ---- Eski taş cami ----
export const TAS = { O: [-96.3, -73.1], aci: 8, en: 16.2, boy: 26.2, min: [-103.9, -85.9] };
export const MEYDAN = [[-74.5, -84.5], [-83.6, -61], [-88.6, -58.6], [-107.5, -61.5], [-106.6, -88], [-105.6, -102.5]];
export const TAS_DUVAR = [[-107.3, -62], [-106.6, -87.5]];

// ---- İki minareli, çok kubbeli büyük cami (merkezin doğusu) ----
export const DOGU = { O: [358.6, -87.9], aci: 9.5, min: [[348.7, -103.5], [372.8, -98.5]] };

// ---- Küçük camiler ----
//   m: taban merkezi, a: açı, en × boy (doğu-batı × kuzey-güney), h: saçak, dam: kirma | duz | piramit, kubbe: { r, v, h } (v: merkezden güneye), min: [x, z, boy], s: şerefe sayısı, bant: gövdede kırmızı bilezikler,
//   ek: [x0, z0, x1, z1, yükseklik, dam rengi] dünya eksenli ek yapı, d: duvar, r: dam, mr: minare gövdesi, kum: çizim kümesi (masaüstünde 5, telefonda 3)
const GRI = '#b4b9ba', KIRMIZI = '#8f3f37', KIREMIT = '#7c342c', KAHVE = '#6d5247', PEMBE = '#b27a70', GUMUS = '#b9bec2', TURKUAZ = '#a3bdbd', MAVI = '#a9c6d2';
export const KUCUK = [
  { ad: 'guney-1', kum: 0, m: [-1252.8, 4217.7], a: -1.5, en: 12.4, boy: 13.8, h: 5, r: GRI, min: [-1259.6, 4216.5, 21], d: '#ddd6c6' },
  { ad: 'guney-2', kum: 0, m: [-1244.4, 2440], a: 3, en: 17, boy: 11.8, h: 4.5, r: PEMBE, min: [-1241, 2448.3, 21], d: '#e2dccf' },
  { ad: 'guney-3', kum: 0, m: [-1090.4, 2013.1], a: -9, en: 10.4, boy: 17.8, h: 4, r: GRI, min: [-1098.3, 2007, 20], ek: [-1093.3, 2000.5, -1089.8, 2005.5, 3, GRI], d: '#dcd5c8' },
  { ad: 'guney-4', kum: 0, m: [-1215.5, 950.2], a: 4, en: 9.6, boy: 15.6, h: 5.5, r: KIRMIZI, min: [-1222.6, 944.3, 25], d: '#e4dfd2' },
  { ad: 'guney-7', kum: 0, m: [-1001.8, 1454.9], a: 10, en: 13, boy: 10.7, h: 7, r: GRI, min: [-1008.5, 1449.3, 28], d: '#dfd8c9' },
  { ad: 'bati-1', kum: 1, m: [-1949, 239.3], a: 4, en: 12.8, boy: 16.6, h: 4.5, r: KAHVE, min: [-1952.5, 227.5, 18.5], d: '#d5cebf' },
  { ad: 'bati-2', kum: 1, m: [-1376.8, 328.7], a: 1, en: 12.2, boy: 14.8, h: 4.5, r: KIREMIT, min: [-1382, 318.8, 21], ek: [-1380.5, 317.6, -1369.5, 321.5, 3, MAVI], d: '#e0dacd' },
  { ad: 'otogar', kum: 1, m: [-2316.5, -556.8], a: 13, en: 8.8, boy: 11.6, h: 4.2, dam: 'duz', r: '#a7a49c', kubbe: { r: 4, v: 1.5, h: 3.4, on: 2, onR: 1.1, onV: -4.3 }, min: [-2321, -561, 15], d: '#ddd6c8' },
  { ad: 'sekizgen', kum: 1, m: [-2545.7, -512.2], a: 0, en: 15.2, boy: 15.2, h: 6, dam: 'piramit', r: TURKUAZ, min: [-2555.3, -514.5, 22], ek: [-2553, -527.5, -2547, -522.4, 4, '#4d5358'], d: '#e3ded2' },
  { ad: 'kuzeybati', kum: 1, m: [-2851.8, -947.3], a: 10, en: 12.6, boy: 13.4, h: 8, dam: 'duz', r: '#a9a59c', kubbe: { r: 5.9, v: -0.5, h: 5 }, min: [-2859.8, -954.5, 18], revak: [5, 4, KIRMIZI], d: '#dfd9cb' },
  { ad: 'merkez-bati', kum: 2, m: [-588.6, 167], a: 12, en: 13.4, boy: 18.6, h: 7, r: KIRMIZI, min: [-579, 157.6, 24], ek: [-579.8, 160.8, -576, 165.8, 3, KIRMIZI], d: '#e2dbcc' },
  { ad: 'park', kum: 2, m: [-15.7, 494.5], a: 15.5, en: 11, boy: 21, h: 6, r: '#b6cbd0', min: [-21.9, 491.7, 28], s: 2, mr: '#dde4e6', d: '#d0d8d1' },
  { ad: 'merkez-guney', kum: 2, m: [407.8, 531.8], a: 4, en: 11, boy: 15.4, h: 5, r: KAHVE, min: [402.2, 529, 25], d: '#dcd5c6' },
  { ad: 'merkez-orta', kum: 2, m: [194.6, 129.7], a: 15, en: 11, boy: 14, h: 5, r: GRI, min: [186.9, 123.3, 20], teras: [3.1, 3.5], d: '#e2d9c4' },
  { ad: 'kubbeli-dogu', kum: 2, m: [667, 582.4], a: 1, en: 11.3, boy: 16.5, h: 6, dam: 'duz', r: '#aaa79f', kubbe: { r: 5.4, v: 3, h: 4.6, on: 3, onR: 1.3, onV: -6.3 }, d: '#dcd6ca' },
  { ad: 'merkez-gb', kum: 2, m: [-553.8, 1131.9], a: 9, en: 13.2, boy: 14.7, h: 6, r: '#9a6a52', min: [-557.8, 1122.6, 20], tasMin: true, mr: '#8f8578', ek: [-555.4, 1120.8, -549.2, 1124.6, 3, '#9aa0a0'], d: '#ddd0b2' }, // Temmuz 2024 sokak kaydı (no 362): 2 katlı krem, paslı sac dam, camekânlı giriş, taş minare; minarenin yeri ve boyu TAHMİN
  { ad: 'kuzey-1', kum: 3, m: [-40.5, -1158.6], a: 13, en: 10, boy: 21.5, h: 4.5, r: PEMBE, min: [-45.5, -1164.4, 19], d: '#ded7c9', gomulu: true },
  { ad: 'kuzey-2', kum: 3, m: [-390.2, -773], a: 2, en: 12, boy: 16, h: 6.5, r: KIRMIZI, min: [-397, -778.7, 25], ek: [-393.2, -783.7, -387.2, -781, 3, MAVI], d: '#e0cfc6' },
  { ad: 'kuzey-3', kum: 3, m: [-431.8, -1411.5], a: -2, en: 11, boy: 14.2, h: 5.5, r: KAHVE, min: [-438.8, -1417.5, 17], mr: '#8f8578', tasMin: true, d: '#d8d0c0' },
  { ad: 'kuzey-4', kum: 3, m: [216.3, -1291.4], a: 0.5, en: 11, boy: 14.4, h: 5.5, r: KAHVE, min: [209.5, -1297.3, 30], d: '#e1dbce' },
  { ad: 'kuzey-5', kum: 3, m: [366, -1224.9], a: 1.5, en: 11, boy: 14.6, h: 4.5, r: GRI, min: [358.9, -1231, 30], ek: [372, -1222, 374.6, -1217.3, 3, GRI], d: '#ddd7ca' },
  { ad: 'dogu-1', kum: 4, m: [541.2, -520.1], a: 10, en: 11.4, boy: 18.3, h: 4.5, r: '#85796d', min: [535.3, -529.5, 24], d: '#dfd8c8' },
  { ad: 'dogu-2', kum: 4, m: [448.5, -741.3], a: 10, en: 11.2, boy: 13.4, h: 4.5, r: KIRMIZI, min: [448.6, -750, 22], d: '#e3ddd0' },
  { ad: 'dogu-3', kum: 4, m: [724.4, -1223.6], a: 3, en: 10, boy: 12, h: 4.5, r: '#9d8d80', min: [719.6, -1233.2, 20], d: '#d9d2c3' },
  { ad: 'dogu-4', kum: 4, m: [1231.7, -501.3], a: 4, en: 12, boy: 19.7, h: 5.5, r: '#b06d5c', min: [1225, -507.3, 26], ek: [1229.5, -513.6, 1233.9, -511.5, 3, '#b06d5c'], d: '#e2dccd' },
  { ad: 'dogu-5', kum: 4, m: [1548.5, -1373.1], a: 7, en: 10.4, boy: 13.8, h: 6, r: GRI, min: [1543.6, -1381, 27], d: '#ddd0b2' }, // Aralık 2023 sokak kaydı (no 437): 2 katlı, krem sıva, kemerli pencere, taş etek
  { ad: 'dogu-6', kum: 4, m: [2292.4, -407.5], a: 7.5, en: 14.2, boy: 19.8, h: 5, r: '#83483b', min: [2281.3, -403.5, 22], d: '#e0d9cb' },
  { ad: 'gd-1061', kum: 2, m: [976.1, 1372.2], a: 10, en: 9.8, boy: 12.4, h: 6, r: GRI, min: [967.7, 1375.4, 22], d: '#cbcac4', bant: true }, // Aralık 2023 sokak kaydı (no 529): 2 katlı açık gri, gri kırma dam, kırmızı bantlı tek şerefeli beyaz minare; minarenin tam yeri ve boyu TAHMİN
  { ad: 'gb-411', kum: 1, m: [-1826, 896.3], a: 9.5, en: 15.2, boy: 16.2, h: 6.5, r: '#a8544c', min: [-1821.4, 909.6, 16], d: '#8db093', bant: true }, // Aralık 2023 sokak kaydı (no 549): 2 katlı yeşil, kemerli beyaz pencere, kırmızımsı dam, kırmızı bilezikli beyaz minare; minare boyu TAHMİN
  { ad: 'gb-606', kum: 0, m: [-1411.2, 3106.9], a: 1, en: 12, boy: 19, h: 6.5, r: GRI, min: [-1418.9, 3095, 18], kr: '#4f7f5c', d: '#e6d9a0' }, // Kasım 2023 sokak kaydı (no 639): 2 katlı açık sarı, gri kırma dam, yeşil külahlı tek şerefeli minare; minarenin yeri gölgesinden, boyu TAHMİN
  { ad: 'gb-710', kum: 1, m: [-3191.8, 1913.6], a: -10, en: 11.5, boy: 15, h: 6.5, r: GRI, min: [-3199.3, 1906.4, 22], kr: '#d6d8d4', d: '#e4dfd2', bant: true }, // Temmuz 2024 sokak kaydı (no 710): 2 katlı kirli beyaz, üst sıra kemerli, gri kırma dam, beyaz tek şerefeli minare; yeri iki yönün kesişiminden, boyu TAHMİN
  { ad: 'kd-432', kum: 4, m: [1566.2, -1897.2], a: 16.5, en: 13, boy: 16.8, h: 6.5, r: '#b6bbb7', min: [1564.5, -1910.5, 22], mr: '#e6e6e0', kr: '#d6d8d4', bant: true, d: '#93b89c' }, // Aralık 2023 sokak kaydı (no 431-433): 2 katlı yeşil sıva, gri kırma dam, kırmızı bantlı tek şerefeli minare; minare yeri uydudan, boyu sokaktan ölçüldü
  { ad: 'kd-606', kum: 4, m: [2200.3, -2154.2], a: 3.5, en: 13.2, boy: 16.2, h: 4.6, r: GRI, min: [2194.1, -2164.3, 20.5], mr: '#e6e6e0', kr: '#e2e3df', bant: true, d: '#dba9a4' }, // Aralık 2023 sokak kaydı (no 606): tek yüksek katlı pembe sıva, gri kırma dam, kırmızı bantlı minare; yeri gölgesinden, boyu sokaktan
  { ad: 'kd-593', kum: 4, m: [2183.3, -1529], a: 15.5, en: 8.2, boy: 19.8, h: 5, r: PEMBE, min: [2180.3, -1539.5, 32], s: 2, mr: '#e2ddd0', kr: '#c4c8c8', d: '#d59468' }, // Aralık 2023 ve Temmuz 2024 sokak kaydı (no 593): turuncu sıvalı uzun yapı, pembe dam (uydu 2025), iki şerefeli minare; boyu sokaktan iki yerden (30 ve 34 m)
  { ad: 'gb-678', kum: 1, m: [-2463.2, 1185], a: -1.5, en: 11.2, boy: 14.3, h: 4, r: GRI, min: [-2459.7, 1176.2, 25], mr: '#e8e8e4', kr: '#e2e3df', bant: true, d: '#93b0d6' }, // Temmuz 2024 sokak kaydı (no 678, 679): tek katlı açık mavi, kemerli pencere, gri kırma dam, kırmızı bantlı tek şerefeli minare; boyu sokaktan
];
