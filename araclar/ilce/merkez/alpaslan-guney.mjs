// Alpaslan Mahallesi (alpaslan-guney): sokakların elle düzeltmeleri (araclar/mahalle-kur.mjs okur; araclar/mahalle-duzelt.py yazar). Numara: veri/sehir.json yollar sırası. Koordinat: dünya (x, z).
export const MAHALLE = "Alpaslan Mahallesi", DOSYA = "alpaslan-guney", CARSI = 60;
export const SINIR = [-50.0, 880.0, 130.0, 905.0, 435.0, 925.0, 520.0, 1100.0, 603.0, 1290.0, 300.0, 1318.0, -97.0, 1310.0];
export const ASFALT = {}, SON = {}, SIRA = {};
export const YUZEY = {}, UC = {}, ARAYA = {};
export const GENIS = {"885": 5};
export const TAM = { // uyduda köşe köşe düzeltilen eksenler; ortak köşeler iki yolda da aynı sayı
  944: [58.82, 1269, 57.56, 1258.76, 56.99, 1250.28, 56.29, 1241.74, 52.88, 1233.72, 51.35, 1225.37, 50.11, 1216.98, 48.64, 1204.41, 47.1, 1197.17, 40.12, 1198.14, 32.76, 1199.99, 25.4, 1201.84, 13.14, 1203.99, 5.77, 1209.64, -1.98, 1215.34, -10.63, 1214.71, -17.19, 1215.65, -23.2, 1215.74, -31.34, 1214.95, -39.51, 1214.05, -47.65, 1212.97, -56.36, 1212.82, -65.06, 1212.66, -73.77, 1212.51, -80.88, 1211.3, -88.7, 1210.1],
  955: [75.31, 993.78, 64.65, 992.27, 53.88, 990.75, 43.77, 990.89, 33.76, 991.5, 25.83, 992.17, 19.6, 992.86, 9.66, 992.25, 1.24, 990.79, -7.23, 991.35, -15.67, 991.33, -25.27, 992.49, -34.8, 992.88, -44.41, 993.17, -58.1, 994.9],
};
export const EK = [ // başka dosyada sabitlenmiş yollar
  {"eski": 950, "uc": "bas", "sil": 3, "p": [-97.3, 1310, -88.7, 1210.1, -58.1, 994.9], "sabit": 1},
];
export const YENI = [ // haritada olmayan sokaklar
];
export const ZEMIN = [
];
