// Büyük Ağrı (buyuk-agri-kb): sokakların elle düzeltmeleri (araclar/mahalle-kur.mjs okur; araclar/mahalle-duzelt.py yazar). Numara: veri/sehir.json yollar sırası. Koordinat: dünya (x, z).
export const MAHALLE = "Büyük Ağrı", DOSYA = "buyuk-agri-kb", CARSI = 0;
export const SINIR = [-7900.0, -6750.0, -7245.0, -6750.0, -7262.0, -6300.0, -7292.0, -5950.0, -7185.0, -5690.0, -7065.0, -5520.0, -6845.0, -5510.0, -6700.0, -5490.0, -6700.0, -5062.0, -7340.0, -5062.0, -7540.0, -5380.0, -7900.0, -5480.0];
export const ASFALT = {}, SON = {}, SIRA = {};
export const YUZEY = {}, UC = {"623": ["son", -7491.5, -5992.5]}, ARAYA = {};
export const GENIS = {"623": 7};
export const TAM = { // uyduda köşe köşe düzeltilen eksenler; ortak köşeler iki yolda da aynı sayı
  838: [-7242.8, -6859.0, -7249.82, -6766.03, -7246.6, -6762.77, -7244.7, -6756.59, -7243.2, -6750.45, -7242.88, -6741.37, -7245.78, -6711.43, -7247.44, -6687.43, -7252.71, -6633.53, -7254.55, -6606.53, -7255.3, -6585.47, -7257.75, -6564.54, -7258.67, -6546.51, -7261.2, -6522.57, -7264.56, -6456.82, -7265.26, -6450.88, -7268.38, -6436.13, -7269.23, -6415.21, -7271.57, -6394.41, -7272.53, -6376.5, -7276.22, -6337.81, -7278.5, -6287.02, -7280.73, -6266.21, -7285.02, -6239.57, -7284.98, -6233.57, -7283.56, -6221.46, -7283.58, -6215.47, -7286.8, -6185.74, -7290.5, -6126.31, -7292.39, -6111.43, -7293.33, -6075.52, -7295.32, -6057.64, -7296.12, -6045.7, -7297.21, -6009.8, -7299.66, -5977.0, -7295.0, -5962.0, -7295.0, -5945.0, -7296.3, -5930.0],
};
export const EK = [ // başka dosyada sabitlenmiş yollar
];
export const YENI = [ // haritada olmayan sokaklar
];
export const ZEMIN = [
];
export const SARI = 0; // 0: sarımsı toprak ağaç sayılmaz
