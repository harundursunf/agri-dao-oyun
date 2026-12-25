// Diyadin (okullar): sokakların elle düzeltmeleri (araclar/mahalle-kur.mjs okur; araclar/mahalle-duzelt.py yazar). Numara: veri/sehir.json yollar sırası. Koordinat: dünya (x, z).
export const MAHALLE = "Diyadin", DOSYA = "okullar", CARSI = 0;
export const SINIR = [253.2, -189.6, 517.1, -264.3, 554.2, -278.3, 551.1, -289.7, 554.2, -278.3, 671.8, -387.1, 830.0, -444.1, 810.1, -437.7, 826.1, -294.7, 820.2, -230.9, 885.6, -195.2, 1026.6, -154.8, 995.3, -76.6, 1001.1, -76.9, 687.3, -51.4, 357.9, -22.4, 288.7, -11.1, 294.8, -105.9];
export const ASFALT = {}, SON = {}, SIRA = {};
export const YUZEY = {}, UC = {"304": ["son", 801.58, -110.92]}, ARAYA = {"296": [788.55, -57.7], "294": [821.38, -226.26], "303": [821.38, -226.26]};
export const GENIS = {};
export const TAM = { // uyduda köşe köşe düzeltilen eksenler; ortak köşeler iki yolda da aynı sayı
  303: [788.55, -57.7, 790.5, -64.0, 791.5, -72.0, 793.0, -82.0, 795.5, -92.0, 799.0, -101.0, 801.58, -110.92, 803.04, -116.07, 804.38, -126.51, 805.71, -136.88, 807.02, -147.21, 808.58, -154.95, 810.13, -162.71, 811.69, -170.47, 813.02, -178.48, 814.35, -186.47, 815.68, -194.46, 817.01, -202.47, 818.02, -209.64, 819.1, -216.79, 820.73, -224.03, 824.07, -235.51, 824.55, -244.41, 825.76, -256.27, 826.98, -263.6, 826.3, -271.2, 828.32, -278.95, 829.4, -286.83, 829.7, -294.84, 829.2, -300.96, 827.93, -306.97, 824.27, -316.92, 821.57, -326.92, 819.52, -338.78, 818.88, -346.79, 818.23, -354.79, 817.59, -362.8, 815.9, -375, 815.41, -385.78, 814.92, -396.57, 813.6, -408.8, 812.22, -415.94, 810.84, -423.09, 810.47, -430.39, 810.1, -437.7],
};
export const EK = [ // başka dosyada sabitlenmiş yollar
];
export const YENI = [ // haritada olmayan sokaklar
];
export const KALDIR = [244]; // gerçekte olmayan ya da iki kez kayıtlı yollar
export const ZEMIN = [
];
