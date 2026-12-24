// Diyadin (dogu-ust): sokakların elle düzeltmeleri (araclar/mahalle-kur.mjs okur; araclar/mahalle-duzelt.py yazar). Numara: veri/sehir.json yollar sırası. Koordinat: dünya (x, z).
export const MAHALLE = "Diyadin", DOSYA = "dogu-ust", CARSI = 0;
export const SINIR = [830.0, -444.1, 830.0, -1080.0, 1330.0, -1290.0, 1307.0, -687.8, 1290.0, -560.0, 1178.7, -93.6, 1093.9, -127.0, 1057.0, -146.8, 1026.6, -154.8, 995.3, -76.6, 1001.1, -76.9, 995.3, -76.6, 1026.6, -154.8, 885.6, -195.2, 820.2, -230.9, 826.1, -294.7, 810.1, -437.7];
export const ASFALT = {}, SON = {}, SIRA = {};
export const YUZEY = {}, UC = {}, ARAYA = {"313": [1110.76, -117.97]};
export const GENIS = {};
export const TAM = { // uyduda köşe köşe düzeltilen eksenler; ortak köşeler iki yolda da aynı sayı
};
export const EK = [ // başka dosyada sabitlenmiş yollar
];
export const YENI = [ // haritada olmayan sokaklar
  {"s": "toprak", "g": 3.5, "p": [1110.76, -117.97, 1116.5, -128.0, 1121.3, -136.0, 1126.0, -148.0, 1133.0, -158.5, 1142.0, -167.5, 1149.0, -174.0]},
];
export const KALDIR = [310]; // gerçekte olmayan ya da iki kez kayıtlı yollar
export const ZEMIN = [
];
