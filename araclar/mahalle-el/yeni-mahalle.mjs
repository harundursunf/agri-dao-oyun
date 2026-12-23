// Yeni Mahalle (yeni-mahalle): sokakların elle düzeltmeleri (araclar/mahalle-kur.mjs okur; araclar/mahalle-duzelt.py yazar). Numara: veri/sehir.json yollar sırası. Koordinat: dünya (x, z).
export const MAHALLE = "Yeni Mahalle", DOSYA = "yeni-mahalle", CARSI = 0;
export const SINIR = [-3794.2, -4750.0, -3844.0, -4488.0, -3701.0, -4121.0, -3972.0, -4098.0, -4571.0, -4070.0, -4673.0, -4392.0, -4705.0, -4629.0, -4755.9, -4750.0];
export const ASFALT = {}, SON = {}, SIRA = {};
export const YUZEY = {}, UC = {}, ARAYA = {};
export const GENIS = {};
export const TAM = { // uyduda köşe köşe düzeltilen eksenler; ortak köşeler iki yolda da aynı sayı
  882: [-4400.87, -4366.87, -4387.06, -4365.93, -4372.05, -4366.56, -4363.08, -4366.39, -4342.37, -4363.49, -4297.91, -4359.4, -4283.3, -4356.8, -4247.89, -4353.77, -4221.86, -4350.96, -4211.85, -4350.05, -4199.87, -4348.26, -4186.01, -4346.81, -4156.42, -4342.54, -4141.22, -4342.99, -4138.25, -4342.66, -4129.46, -4340.86, -4112.31, -4333.32, -4108.59, -4332.62, -4104.35, -4332.26, -4096.0, -4331.0, -4089.0, -4329.67, -4080.33, -4328.67, -4070.3, -4327.81, -4059.09, -4324.44, -4045.52, -4322.14, -4027.37, -4320.93, -4009.05, -4321.15, -3996.92, -4320.59, -3979.07, -4316.98, -3961.01, -4315.31, -3943.01, -4312.78, -3921.87, -4311.61, -3885.81, -4307.38, -3864.64, -4306.45, -3848.96, -4304.56],
  916: [-4400.87, -4366.87, -4423.0, -4366.33, -4453.0, -4363.33, -4486.33, -4359.67],
};
export const EK = [ // başka dosyada sabitlenmiş yollar
];
export const YENI = [ // haritada olmayan sokaklar
];
export const ZEMIN = [
];
export const SARI = 0; // 0: sarımsı toprak ağaç sayılmaz
