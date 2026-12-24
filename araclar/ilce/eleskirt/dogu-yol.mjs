// İstiklal (dogu-yol): sokakların elle düzeltmeleri (araclar/mahalle-kur.mjs okur; araclar/mahalle-duzelt.py yazar). Numara: veri/sehir.json yollar sırası. Koordinat: dünya (x, z).
export const MAHALLE = "İstiklal", DOSYA = "dogu-yol", CARSI = 0;
export const SINIR = [890.0, -347.0, 2250.0, -480.0, 2250.0, -120.0, 850.0, -150.0, 569.4, -151.6, 650.8, -197.5, 705.6, -207.0, 727.3, -216.1, 766.9, -244.3, 871.8, -335.8];
export const ASFALT = {}, SON = {}, SIRA = {};
export const YUZEY = {}, UC = {}, ARAYA = {};
export const GENIS = {};
export const TAM = { // uyduda köşe köşe düzeltilen eksenler; ortak köşeler iki yolda da aynı sayı
  273: [891.1, -344.8, 890.5, -337.0, 894.0, -326.0, 898.0, -308.0, 901.0, -294.0, 904.4, -276.0, 907.0, -260.0, 907.5, -246.5, 903.0, -238.0, 895.0, -231.0, 887.0, -227.0],
  275: [984.7, -369.0, 984.57, -363.4, 984.93, -355.4, 988.73, -347.27, 992.53, -339.15, 995.36, -332.36, 998.19, -325.57, 1001.19, -316.53, 1004.19, -307.5, 1007.19, -298.47, 1010.19, -289.43, 1012.76, -280.98, 1013.21, -277.34, 1014.88, -273.36, 1017.29, -269.35, 1020.28, -265.91, 1026.45, -260.91],
  276: [907.5, -246.5, 912.0, -241.5, 920.0, -238.5, 930.0, -240.0, 950.0, -245.0, 970.0, -250.0, 990.0, -254.0, 1010.0, -258.6, 1026.45, -260.91],
  280: [1195.7, -395.7, 1193.0, -389.0, 1193.0, -380.0, 1192.4, -364.0, 1191.0, -344.0, 1190.0, -331.0, 1192.5, -324.8, 1200.0, -323.8, 1211.8, -324.51, 1224.0, -325.3, 1232.0, -326.0, 1239.75, -327.0],
};
export const EK = [ // başka dosyada sabitlenmiş yollar
];
export const YENI = [ // haritada olmayan sokaklar
];
export const ZEMIN = [
];
