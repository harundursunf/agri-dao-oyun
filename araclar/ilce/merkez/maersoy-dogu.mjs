// Mehmet Akif Ersoy Mahallesi (maersoy-dogu): sokakların elle düzeltmeleri (araclar/mahalle-kur.mjs okur; araclar/mahalle-duzelt.py yazar). Numara: veri/sehir.json yollar sırası. Koordinat: dünya (x, z).
export const MAHALLE = "Mehmet Akif Ersoy Mahallesi", DOSYA = "maersoy-dogu", CARSI = 0;
export const SINIR = [1480.0, 330.0, 1711.0, 419.0, 2100.0, 400.0, 2100.0, 900.0, 1480.0, 900.0];
export const ASFALT = {}, SON = {}, SIRA = {};
export const YUZEY = {}, UC = {}, ARAYA = {};
export const GENIS = {"1155": 5};
export const TAM = { // uyduda köşe köşe düzeltilen eksenler; ortak köşeler iki yolda da aynı sayı
  1155: [1659.1, 402.2, 1658.1, 412.8, 1652.5, 420.0, 1651.0, 430.0, 1650.5, 445.0, 1650.5, 460.0, 1650.5, 475.0, 1651.0, 488.0, 1653.0, 498.0, 1658.1, 508.7],
  1169: [1663.1, 594.3, 1655.7, 589.0, 1654.0, 580.0, 1651.5, 570.0, 1649.0, 560.0, 1647.0, 552.0, 1648.0, 543.0, 1650.0, 534.0, 1651.5, 525.5, 1653.6, 516.5, 1658.1, 508.7],
};
export const EK = [ // başka dosyada sabitlenmiş yollar
];
export const YENI = [ // haritada olmayan sokaklar
];
export const KALDIR = [1158]; // gerçekte olmayan ya da iki kez kayıtlı yollar
export const ZEMIN = [
];
