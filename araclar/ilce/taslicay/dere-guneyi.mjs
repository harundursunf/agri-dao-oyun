// Taşlıçay (dere-guneyi): sokakların elle düzeltmeleri (araclar/mahalle-kur.mjs okur; araclar/mahalle-duzelt.py yazar). Numara: veri/sehir.json yollar sırası. Koordinat: dünya (x, z).
export const MAHALLE = "Taşlıçay", DOSYA = "dere-guneyi", CARSI = 0;
export const SINIR = [60.0, 540.0, 400.0, 470.0, 700.0, 430.0, 700.0, 900.0, 600.0, 1020.0, 250.0, 1020.0, -150.0, 820.0, -150.0, 660.0];
export const ASFALT = {}, SON = {}, SIRA = {};
export const YUZEY = {}, UC = {}, ARAYA = {};
export const GENIS = {"102": 4, "114": 4};
export const TAM = { // uyduda köşe köşe düzeltilen eksenler; ortak köşeler iki yolda da aynı sayı
  102: [-33.87, 657.7, -28.98, 655.69, -25.13, 655.45, -12.1, 658.35, -1.87, 659.77, 8.36, 661.18, 16.76, 663.16, 25.0, 665.0, 32.0, 668.8, 38.5, 675.0],
  114: [570.5, 566.0, 566.0, 552.0, 561.5, 539.0, 556.0, 528.5, 546.0, 523.0, 529.0, 521.0, 507.0, 519.8, 490.0, 519.3, 475.85, 517.11],
};
export const EK = [ // başka dosyada sabitlenmiş yollar
  {"eski": 71, "uc": "bas", "sil": 99, "p": [61.31, 533.27, 61.75, 538.08, 63.18, 546.96, 64.61, 555.84, 66.04, 564.72, 68.73, 576.61, 69.66, 585.95, 70.6, 595.3, 73.15, 603.64, 73.11, 606.63, 75.27, 614.79, 77.44, 622.94, 79.6, 631.1, 83.1, 639.3, 86.7, 646.7, 90.3, 654.1, 93.9, 661.5, 92.8, 670.9], "sabit": 1},
];
export const YENI = [ // haritada olmayan sokaklar
  {"s": "sokak", "g": 4.0, "p": [92.8, 670.9, 83.8, 671.3, 70.0, 671.6, 58.0, 673.0, 48.0, 675.2, 38.5, 675.0, 37.8, 682.0, 37.4, 690.0, 36.2, 700.0, 32.5, 707.0, 28.5, 711.3]},
];
export const ZEMIN = [
];
