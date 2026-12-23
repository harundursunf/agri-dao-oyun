// Taşlıçay (hastane): sokakların elle düzeltmeleri (araclar/mahalle-kur.mjs okur; araclar/mahalle-duzelt.py yazar). Numara: veri/sehir.json yollar sırası. Koordinat: dünya (x, z).
export const MAHALLE = "Taşlıçay", DOSYA = "hastane", CARSI = 0;
export const SINIR = [-482.0, -655.0, -384.0, -756.0, -117.0, -542.0, -30.0, -410.0, 40.0, -310.0, -80.0, -225.0, -100.0, -245.0, -240.0, -395.0, -430.0, -595.0];
export const ASFALT = {}, SON = {}, SIRA = {};
export const YUZEY = {}, UC = {}, ARAYA = {};
export const GENIS = {"155": 4.5};
export const TAM = { // uyduda köşe köşe düzeltilen eksenler; ortak köşeler iki yolda da aynı sayı
  152: [-115.9, -528.9, -111.92, -537.72, -106.02, -544.98, -100.07, -552.28, -92.72, -557.86, -86.18, -564.13, -79.52, -570.37],
  155: [-118.67, -396.27, -133.4, -402.77, -140.23, -405.53, -149.5, -407.6, -155.0, -409.7, -163.0, -413.0, -172.0, -416.7, -181.0, -419.7, -189.0, -425.0, -194.51, -429.33, -196.19, -431.31, -203.24, -440.01, -207.63, -450.09, -212.52, -457.39, -218.71, -465.19, -224.87, -472.92, -231.02, -480.66],
  158: [-29.6, -406.4, -23.04, -410.69, -16.46, -414.53, -7.88, -417.54, 3.26, -423.03],
  169: [-172.3, -585.6, -167.33, -590.53, -165.11, -594.0, -163.42, -599.8, -163.49, -607.62, -165.81, -615.73, -169.14, -621.78, -172.49, -627.88],
  220: [-417.99, -779.85, -413.12, -773.16, -408.26, -766.47, -400.4, -758.08, -395.61, -751.02, -393.5, -745.8],
};
export const EK = [ // başka dosyada sabitlenmiş yollar
];
export const YENI = [ // haritada olmayan sokaklar
];
export const ZEMIN = [
];
