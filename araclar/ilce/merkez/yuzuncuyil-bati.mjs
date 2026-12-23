// 100. Yıl Mahallesi (yuzuncuyil-bati): sokakların elle düzeltmeleri (araclar/mahalle-kur.mjs okur; araclar/mahalle-duzelt.py yazar). Numara: veri/sehir.json yollar sırası. Koordinat: dünya (x, z).
export const MAHALLE = "100. Yıl Mahallesi", DOSYA = "yuzuncuyil-bati", CARSI = 0;
export const SINIR = [-1060.0, 1400.0, -1060.0, 2250.0, -1650.0, 2250.0, -1650.0, 1400.0];
export const ASFALT = {}, SON = {}, SIRA = {};
export const YUZEY = {}, UC = {}, ARAYA = {};
export const GENIS = {};
export const TAM = { // uyduda köşe köşe düzeltilen eksenler; ortak köşeler iki yolda da aynı sayı
  183: [-1077.9, 1654, -1081.87, 1647.04, -1084.15, 1645.7, -1086.59, 1644.33, -1095.65, 1643.58, -1104.48, 1643.59, -1113.32, 1643.59, -1122.17, 1643.41, -1129.86, 1643.81, -1137.39, 1645.27, -1144.77, 1647.57, -1154.49, 1648.33, -1164.12, 1648.79, -1167.17, 1650.29, -1173.27, 1652.91, -1179.03, 1658.7, -1184.64, 1664.76, -1190.86, 1670.19, -1196.82, 1675.9, -1203.31, 1683.61, -1209.81, 1691.33, -1216.3, 1699.04, -1223.39, 1707.07, -1228.94, 1716.4, -1235.21, 1722.09, -1241.31, 1728.04, -1246.43, 1734.76, -1251.56, 1741.48, -1256.05, 1749.47, -1259.82, 1757.63, -1263.57, 1764.22, -1267.33, 1770.81, -1277.22, 1779.52, -1289.26, 1780.99, -1298.09, 1778.72, -1306.59, 1776.3, -1316.26, 1772.85, -1326.45, 1770.35, -1336.48, 1767.21, -1346.5, 1764.55, -1356.45, 1761.9, -1366.31, 1759.27, -1373.87, 1756.65, -1381.68, 1754.24, -1389.96, 1753.79, -1401.21, 1748.7, -1408.01, 1745.03, -1417.3, 1738.6],
};
export const EK = [ // başka dosyada sabitlenmiş yollar
];
export const YENI = [ // haritada olmayan sokaklar
];
export const ZEMIN = [
];
