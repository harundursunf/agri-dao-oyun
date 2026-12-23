// Mehmet Akif Ersoy Mahallesi (maersoy): sokakların elle düzeltmeleri (araclar/mahalle-kur.mjs okur; araclar/mahalle-duzelt.py yazar). Numara: veri/sehir.json yollar sırası. Koordinat: dünya (x, z).
export const MAHALLE = "Mehmet Akif Ersoy Mahallesi", DOSYA = "maersoy", CARSI = 0;
export const SINIR = [900.0, 75.0, 1405.0, 295.0, 1480.0, 330.0, 1480.0, 620.0, 900.0, 620.0];
export const ASFALT = {}, SON = {}, SIRA = {};
export const YUZEY = {}, UC = {}, ARAYA = {};
export const GENIS = {};
export const TAM = { // uyduda köşe köşe düzeltilen eksenler; ortak köşeler iki yolda da aynı sayı
  1109: [1752.1, 530.5, 1744.5, 531.5, 1737.5, 526.5, 1731.0, 522.2, 1724.0, 517.7, 1716.0, 513.0, 1709.5, 510.0, 1702.5, 507.5, 1694, 503.9, 1684.53, 505.03, 1675.07, 506.17, 1665.6, 507.3, 1658.1, 508.7, 1647.9, 510, 1639.33, 509.93, 1630.77, 509.87, 1622.2, 509.8, 1613.63, 509.73, 1605.07, 509.67, 1596.5, 509.6, 1586, 509.5, 1575.5, 509.4, 1566.18, 509.01, 1556.86, 508.62, 1547.54, 508.24, 1538.22, 507.85, 1528.9, 507.46, 1519.58, 507.07, 1510.26, 506.68, 1500.94, 506.3, 1491.62, 505.91, 1482.3, 505.52, 1473.31, 504.42, 1464.37, 502.17, 1455.42, 499.91, 1446.96, 499.11, 1438.49, 498.3],
  1119: [1042.48, 271.65, 1039.3, 279.36, 1035.74, 286.27, 1030.37, 291.59, 1028, 296.49, 1024.9, 307.84, 1022.06, 313.1, 1016.19, 318.77, 1008.14, 331.08, 1003.79, 337.15, 997.09, 340.91, 990.88, 344.46, 988.88, 346.33, 982.58, 352.92, 976.18, 359.61, 969.81, 366.26, 965.26, 371.94, 961.62, 378.48, 957.19, 385.59, 955.69, 393.17, 950.21, 402.43],
};
export const EK = [ // başka dosyada sabitlenmiş yollar
];
export const YENI = [ // haritada olmayan sokaklar
  {"s": "toprak", "g": 5.0, "p": [1301.14, 377.17, 1304.5, 386.0, 1308.5, 394.5, 1313.48, 401.69]},
];
export const KALDIR = [1167]; // gerçekte olmayan ya da iki kez kayıtlı yollar
export const ZEMIN = [
];
