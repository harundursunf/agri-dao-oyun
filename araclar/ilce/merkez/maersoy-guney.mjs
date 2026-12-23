// Mehmet Akif Ersoy Mahallesi (maersoy-guney): sokakların elle düzeltmeleri (araclar/mahalle-kur.mjs okur; araclar/mahalle-duzelt.py yazar). Numara: veri/sehir.json yollar sırası. Koordinat: dünya (x, z).
export const MAHALLE = "Mehmet Akif Ersoy Mahallesi", DOSYA = "maersoy-guney", CARSI = 0;
export const SINIR = [900.0, 620.0, 1480.0, 620.0, 1480.0, 1250.0, 900.0, 1250.0];
export const ASFALT = {}, SON = {}, SIRA = {};
export const YUZEY = {"1161": "toprak"}, UC = {}, ARAYA = {};
export const GENIS = {};
export const TAM = { // uyduda köşe köşe düzeltilen eksenler; ortak köşeler iki yolda da aynı sayı
};
export const EK = [ // başka dosyada sabitlenmiş yollar
];
export const YENI = [ // haritada olmayan sokaklar
  {"s": "sokak", "g": 5.0, "p": [1426.94, 911.33, 1435.0, 907.0, 1442.69, 900.91]},
  {"s": "sokak", "g": 5.0, "p": [1442.69, 900.91, 1453.0, 901.0, 1463.04, 902.82]},
  {"s": "toprak", "g": 5.0, "p": [1386.28, 668.14, 1397.0, 655.0, 1408.0, 645.0, 1420.0, 637.5, 1432.5, 627.5, 1441.0, 620.0, 1447.01, 615.13]},
  {"s": "toprak", "g": 4.0, "p": [1247.72, 1045.05, 1256.0, 1045.0, 1264.0, 1049.0, 1269.0, 1055.5, 1273.5, 1063.0, 1273.3, 1075.0, 1272.7, 1085.0, 1272.51, 1094.2]},
];
export const ZEMIN = [
];
