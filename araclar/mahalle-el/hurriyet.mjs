// Hürriyet (hurriyet): sokakların elle düzeltmeleri (araclar/mahalle-kur.mjs okur; araclar/mahalle-duzelt.py yazar). Numara: veri/sehir.json yollar sırası. Koordinat: dünya (x, z).
export const MAHALLE = "Hürriyet", DOSYA = "hurriyet", CARSI = 0;
export const SINIR = [-4876.9, -5050.0, -4877.0, -5043.0, -4792.0, -4461.0, -4579.0, -4269.0, -4579.0, -4094.0, -5451.0, -3964.0, -5698.6, -5050.0];
export const ASFALT = {}, SON = {}, SIRA = {};
export const YUZEY = {}, UC = {}, ARAYA = {};
export const GENIS = {};
export const TAM = { // uyduda köşe köşe düzeltilen eksenler; ortak köşeler iki yolda da aynı sayı
};
export const EK = [ // başka dosyada sabitlenmiş yollar
  {"eski": 880, "uc": "bas", "sil": 32, "p": [-5015.4, -3986.93, -5017.0, -4002.33, -5017.67, -4011.33, -5019.33, -4035.0, -5020.9, -4061.97, -5023.13, -4076.93, -5024.68, -4101.11, -5027.76, -4128.15, -5032.5, -4142.5, -5031.49, -4158.57, -5032.99, -4164.8, -5035, -4167.8, -5038.9, -4210.1, -5040.7, -4228.2, -5042.3, -4264.1, -5043, -4305.5, -5043.7, -4343.3, -5048.3, -4412, -5051.4, -4476.9, -5051.9, -4544.8, -5054.1, -4599.4, -5061.7, -4743.9, -5063.8, -4782.1, -5065.6, -4814.9, -5066.1, -4839.4, -5066.4, -4850.3, -5067.2, -4909.9, -5072.6, -5011.4, -5077.2, -5084.2, -5080.2, -5098.7, -5083, -5109.3, -5088.4, -5144.8], "sabit": 1},
];
export const YENI = [ // haritada olmayan sokaklar
];
export const ZEMIN = [
];
export const SARI = 0; // 0: sarımsı toprak ağaç sayılmaz
