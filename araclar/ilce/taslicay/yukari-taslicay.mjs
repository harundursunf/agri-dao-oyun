// Yukarı Taşlıçay (yukari-taslicay): sokakların elle düzeltmeleri (araclar/mahalle-kur.mjs okur; araclar/mahalle-duzelt.py yazar). Numara: veri/sehir.json yollar sırası. Koordinat: dünya (x, z).
export const MAHALLE = "Yukarı Taşlıçay", DOSYA = "yukari-taslicay", CARSI = 0;
export const SINIR = [2350.0, -1950.0, 2850.0, -1950.0, 2850.0, -1420.0, 2350.0, -1420.0];
export const ASFALT = {}, SON = {}, SIRA = {};
export const YUZEY = {}, UC = {}, ARAYA = {};
export const GENIS = {"283": 3};
export const TAM = { // uyduda köşe köşe düzeltilen eksenler; ortak köşeler iki yolda da aynı sayı
  283: [2621.0, -1675.0, 2621.0, -1687.0, 2617.0, -1697.0, 2608.5, -1709.0, 2603.0, -1722.0, 2602.0, -1733.0, 2598.74, -1739.14],
};
export const EK = [ // başka dosyada sabitlenmiş yollar
];
export const YENI = [ // haritada olmayan sokaklar
  {"s": "toprak", "g": 4.0, "p": [2686.1, -1671.38, 2683.0, -1660.0, 2681.0, -1640.0, 2679.0, -1620.0, 2677.6, -1604.0, 2678.0, -1586.0, 2682.0, -1574.0, 2688.0, -1565.0, 2691.0, -1552.0, 2688.0, -1536.0, 2681.0, -1518.0, 2673.0, -1504.0, 2662.0, -1490.0, 2650.0, -1479.0, 2636.0, -1472.0, 2622.0, -1471.0, 2608.0, -1474.0, 2598.0, -1482.0, 2588.0, -1498.0, 2580.0, -1514.0, 2575.19, -1526.66]},
];
export const ZEMIN = [
];
