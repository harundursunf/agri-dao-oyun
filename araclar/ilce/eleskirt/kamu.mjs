// İstiklal (kamu): sokakların elle düzeltmeleri (araclar/mahalle-kur.mjs okur; araclar/mahalle-duzelt.py yazar). Numara: veri/sehir.json yollar sırası. Koordinat: dünya (x, z).
export const MAHALLE = "İstiklal", DOSYA = "kamu", CARSI = 0;
export const SINIR = [301.6, 37.3, 515.6, -109.2, 569.4, -151.6, 850.0, -150.0, 1020.0, 40.0, 1082.5, 297.3, 835.0, 262.9, 537.0, 221.1, 452.2, 208.9, 457.3, 119.9, 426.9, -49.6];
export const ASFALT = {}, SON = {}, SIRA = {};
export const YUZEY = {}, UC = {}, ARAYA = {};
export const GENIS = {};
export const TAM = { // uyduda köşe köşe düzeltilen eksenler; ortak köşeler iki yolda da aynı sayı
  255: [713.0, -32.5, 709.5, -20.0, 707.5, -10.0, 706.3, 0.0, 705.8, 10.0, 705.4, 20.0, 705.0, 30.0, 704.5, 40.0, 703.8, 50.0, 703.0, 60.0, 702.3, 70.0, 702.0, 80.0, 702.0, 90.0, 702.2, 100.0, 702.8, 110.0, 703.8, 120.0, 704.3, 130.0, 704.3, 140.0, 703.6, 150.0, 702.8, 160.0, 702.2, 170.0, 702.0, 180.0, 702.6, 190.0, 704.2, 198.0, 704.6, 206.0, 704.2, 215.0, 703.4, 225.0, 703.0, 235.0, 703.4, 243.6],
};
export const EK = [ // başka dosyada sabitlenmiş yollar
];
export const YENI = [ // haritada olmayan sokaklar
];
export const KALDIR = [259]; // gerçekte olmayan ya da iki kez kayıtlı yollar
export const ZEMIN = [
];
