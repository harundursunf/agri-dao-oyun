// Tutak (dogu-mezra): sokakların elle düzeltmeleri (araclar/mahalle-kur.mjs okur; araclar/mahalle-duzelt.py yazar). Numara: veri/sehir.json yollar sırası. Koordinat: dünya (x, z).
export const MAHALLE = "Tutak", DOSYA = "dogu-mezra", CARSI = 0;
export const SINIR = [440, -800, 450, -900, 650, -960, 690, -1000, 850, -1010, 850, -900, 770, -870, 580, -760, 430, -650, 365, -650, 375, -725];
export const ASFALT = {}, SON = {}, SIRA = {};
export const YUZEY = {}, UC = {}, ARAYA = {};
export const GENIS = {};
export const TAM = { // uyduda köşe köşe düzeltilen eksenler; ortak köşeler iki yolda da aynı sayı
};
export const EK = [ // başka dosyada sabitlenmiş yollar
];
export const YENI = [ // haritada olmayan sokaklar
  {"s": "toprak", "g": 3.5, "p": [563.73, -904.37, 571, -893, 570.6, -880, 568.3, -868, 563.7, -838, 563.2, -815]},
  {"s": "toprak", "g": 3.5, "p": [448.87, -808.23, 458, -812, 468, -815, 484, -811]},
  {"s": "toprak", "g": 3.5, "p": [762.56, -979.69, 765.5, -964, 772, -948]},
  {"s": "sokak", "g": 4.5, "p": [376.17, -725.11, 380.5, -716, 382.5, -697, 385, -683, 390, -674, 398, -669]},
];
export const ZEMIN = [
];
