// Yeni (yeni): sokakların elle düzeltmeleri (araclar/mahalle-kur.mjs okur; araclar/mahalle-duzelt.py yazar). Numara: veri/sehir.json yollar sırası. Koordinat: dünya (x, z).
export const MAHALLE = "Yeni", DOSYA = "yeni", CARSI = 0;
export const SINIR = [-250.8, 221.0, -79.7, 169.1, -38.3, 249.4, -157.2, 523.8, -180.5, 566.9, -200.2, 592.2, -211.5, 600.2, -211.5, 600.2, -256.6, 702.5, -340.0, 668.0, -420.9, 631.4, -375.5, 544.3, -340.7, 464.6, -288.3, 283.9];
export const ASFALT = {}, SON = {}, SIRA = {};
export const YUZEY = {}, UC = {}, ARAYA = {};
export const GENIS = {};
export const TAM = { // uyduda köşe köşe düzeltilen eksenler; ortak köşeler iki yolda da aynı sayı
};
export const EK = [ // başka dosyada sabitlenmiş yollar
  {"eski": 55, "uc": "bas", "sil": 36, "p": [-188.3, 577.7, -195.41, 576.43, -202.52, 575.16, -213.16, 571.15, -224.3, 567.94, -233.32, 566.24, -242.35, 564.54, -251.33, 562.45, -260.31, 560.36, -264.34, 558.42, -266.92, 555.49, -267.74, 552.0, -267.89, 544.67, -268.04, 537.33, -267.19, 528.67, -265.3, 519.0, -263.5, 508.0, -264.0, 498.0, -266.8, 490.5, -272.0, 484.5, -280.0, 480.0, -292.0, 477.0, -305.0, 475.0, -320.0, 472.0, -333.0, 469.0, -340.7, 464.6], "sabit": 1},
];
export const YENI = [ // haritada olmayan sokaklar
  {"s": "ana", "g": 9.0, "p": [-437.4, 673.6, -428.6, 649.2, -420.9, 631.4, -416.8, 623.6]},
];
export const KALDIR = [36]; // gerçekte olmayan ya da iki kez kayıtlı yollar
export const ZEMIN = [
];
