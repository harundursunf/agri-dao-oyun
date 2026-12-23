// Fevzi Çakmak Mahallesi (fcakmak): sokakların elle düzeltmeleri (araclar/mahalle-kur.mjs okur; araclar/mahalle-duzelt.py yazar). Numara: veri/sehir.json yollar sırası. Koordinat: dünya (x, z).
export const MAHALLE = "Fevzi Çakmak Mahallesi", DOSYA = "fcakmak", CARSI = 0;
export const SINIR = [-540.0, 120.0, -548.0, 590.0, -560.0, 722.0, -690.0, 705.0, -815.0, 688.0, -850.0, 420.0, -890.0, 125.0];
export const ASFALT = {}, SON = {}, SIRA = {};
export const YUZEY = {}, UC = {}, ARAYA = {};
export const GENIS = {"726": 3};
export const TAM = { // uyduda köşe köşe düzeltilen eksenler; ortak köşeler iki yolda da aynı sayı
  726: [-611.26, 377.46, -609.7, 389.0, -609.8, 400.0, -609.6, 411.0, -608.3, 414.8, -604.0, 416.8, -599.0, 416.6, -591.77, 415.8, -584.46, 415.7, -575.89, 416.09, -567.34, 416.71],
};
export const EK = [ // başka dosyada sabitlenmiş yollar
];
export const YENI = [ // haritada olmayan sokaklar
];
export const ZEMIN = [
];
