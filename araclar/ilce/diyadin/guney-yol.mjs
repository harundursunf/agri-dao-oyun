// Diyadin (guney-yol): sokakların elle düzeltmeleri (araclar/mahalle-kur.mjs okur; araclar/mahalle-duzelt.py yazar). Numara: veri/sehir.json yollar sırası. Koordinat: dünya (x, z).
export const MAHALLE = "Diyadin", DOSYA = "guney-yol", CARSI = 0;
export const SINIR = [285.0, 205.3, 308.2, 229.7, 334.5, 248.1, 369.8, 290.0, 407.3, 321.3, 624.1, 473.8, 638.7, 482.2, 651.0, 737.1, 631.9, 852.7, 610.9, 876.7, 574.5, 930.1, 538.7, 1063.5, 653.9, 1367.1, 572.3, 1399.5, 542.8, 1407.2, 540.1, 1438.1, 542.8, 1407.2, 540.1, 1381.2, 505.8, 1288.5, 396.2, 1032.6, 362.0, 941.4, 252.7, 562.6, 216.4, 439.9, 185.8, 358.6, 185.8, 335.2, 188.7, 316.7, 213.5, 266.4, 227.9, 247.7];
export const ASFALT = {}, SON = {}, SIRA = {};
export const YUZEY = {}, UC = {}, ARAYA = {};
export const GENIS = {};
export const TAM = { // uyduda köşe köşe düzeltilen eksenler; ortak köşeler iki yolda da aynı sayı
};
export const EK = [ // başka dosyada sabitlenmiş yollar
];
export const YENI = [ // haritada olmayan sokaklar
  {"s": "toprak", "g": 3.0, "p": [343.44, 503.41, 346.2, 508.8, 352.5, 525.0, 357.0, 532.0, 364.0, 534.0]},
];
export const ZEMIN = [
];
