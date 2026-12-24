// Tutak (bahce): sokakların elle düzeltmeleri (araclar/mahalle-kur.mjs okur; araclar/mahalle-duzelt.py yazar). Numara: veri/sehir.json yollar sırası. Koordinat: dünya (x, z).
export const MAHALLE = "Tutak", DOSYA = "bahce", CARSI = 0;
export const SINIR = [-482.8, -204.6, -530.5, -203.4, -536, 26.2, -456.5, 31.7, -448.3, 26.5, -431, -39.1, -423.1, -42.8, -378.5, -45.1, -309.8, -110.2, -230.6, -129.2, -222.7, -146.6, -265, -157.6, -301.9, -180.3, -324.1, -184.9, -350, -160, -364, -139, -411.3, -152.9, -440.4, -172.6, -494.3, -186.8, -501.9, -202.6];
export const ASFALT = {}, SON = {}, SIRA = {};
export const YUZEY = {}, UC = {}, ARAYA = {};
export const GENIS = {"83": 4};
export const TAM = { // uyduda köşe köşe düzeltilen eksenler; ortak köşeler iki yolda da aynı sayı
  83: [-532.1, -110.2, -545, -110.6, -555, -111, -575, -112.7, -600, -113.6, -615, -115, -625, -116.2, -635.65, -117.88, -645.22, -118.59, -654.8, -119.3],
};
export const EK = [ // başka dosyada sabitlenmiş yollar
];
export const YENI = [ // haritada olmayan sokaklar
];
export const ZEMIN = [
];
