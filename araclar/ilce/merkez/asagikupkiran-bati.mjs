// Aşağı Küpkıran Mahallesi (asagikupkiran-bati): sokakların elle düzeltmeleri (araclar/mahalle-kur.mjs okur; araclar/mahalle-duzelt.py yazar). Numara: veri/sehir.json yollar sırası. Koordinat: dünya (x, z).
export const MAHALLE = "Aşağı Küpkıran Mahallesi", DOSYA = "asagikupkiran-bati", CARSI = 0;
export const SINIR = [-97.0, 1325.0, 300.0, 1330.0, 300.0, 2100.0, -131.0, 2100.0, -131.0, 1511.0];
export const ASFALT = {}, SON = {}, SIRA = {};
export const YUZEY = {}, UC = {}, ARAYA = {};
export const GENIS = {};
export const TAM = { // uyduda köşe köşe düzeltilen eksenler; ortak köşeler iki yolda da aynı sayı
  295: [391.5, 1923.3, 386.3, 1917.2, 379.0, 1908.9, 373.5, 1904.2, 367.0, 1899.6, 362.0, 1896.6, 357.0, 1892.6, 351.0, 1886.8, 345.83, 1878.42, 342.36, 1875.49, 336.18, 1867.27, 328.96, 1861.45, 321.06, 1859.41, 309.5, 1859.46, 300.68, 1858.93, 291.87, 1858.39, 283.05, 1857.86, 274.72, 1858.83, 266.38, 1859.8, 258.03, 1860.59, 249.66, 1861.27, 241.31, 1862.25, 232.93, 1863.76, 224.88, 1866.5, 216.82, 1869.24, 209.3, 1873.5, 201.89, 1877.71, 193.61, 1879.7, 189.05, 1880.29, 179.15, 1880.61, 169.12, 1880.95, 158.35, 1883.09, 149.66, 1886.16, 141, 1889.22, 131.96, 1890.89, 122.68, 1889.91, 104.54, 1891.53, 99.32, 1892.87, 91.19, 1894.75, 83.1, 1895.38, 74.95, 1895.45, 66.75, 1895.53, 57.96, 1895.61, 52.51, 1895.5, 49.21, 1893.09, 42.04, 1888.76, 35.35, 1885.68, 28.92, 1882.54],
};
export const EK = [ // başka dosyada sabitlenmiş yollar
];
export const YENI = [ // haritada olmayan sokaklar
  {"s": "toprak", "g": 4.0, "p": [248.88, 1506.4, 249.8, 1518.0, 249.3, 1532.0, 248.0, 1550.0, 245.0, 1570.0, 240.0, 1588.0, 233.5, 1603.0, 231.3, 1620.0, 231.0, 1640.0]},
];
export const KALDIR = [319]; // gerçekte olmayan ya da iki kez kayıtlı yollar
export const ZEMIN = [
];
