// Patikalar ve park yeri (ornek/tendurek-yol.js). Kamera yüksekliği yerden (stüdyo zemin.y'ye ekler): 'arazi' parçası da kurulmalı, yoksa krater dışında yer çizilmez.
// 'yol' tendurek.js PARCALAR listesinde olmalı; yoksa stüdyo patikayı kurmaz. Araç yolunun şeridini oyunda koyler.js çizer, burada yalnız son 45 m'nin zemini görünür
export const PARCA = ['krater', 'arazi', 'yol'];
export const KARELER = [
  ['zirve patikası, üstünde', -22069.5, 1.7, 17719, -22049, 0, 17757, 60],
  ['park yeri ve yolun ucu', -22124, 6, 17592, -22086, 0, 17574, 62],
  ['krater dibine iniş', -22330, 40, 18000, -22300, 0, 18230, 60],
  ['zirve patikası, üstünde', -22069.5, 1.7, 17719, -22049, 0, 17757, 60, 'kar'],
];
