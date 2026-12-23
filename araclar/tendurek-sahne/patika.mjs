// Patikalar ve park yeri (ornek/tendurek-yol.js). Kamera yüksekliği yerden (stüdyo zemin.y'ye ekler): 'arazi' parçası da kurulmalı, yoksa krater dışında yer çizilmez.
// Araç yolunun şeridini oyunda koyler.js çizer; burada yalnız son 45 m'sinin zemini görünür
export const PARCA = ['krater', 'arazi', 'gol', 'yol'];
export const KARELER = [
  ['göl kıyısı patikasının ucu', -17973, 1.7, 17306.5, -18012, 0, 17290, 62],
  ['park yeri ve yolun ucu', -22124, 6, 17592, -22086, 0, 17574, 62],
  ['krater dibine iniş', -22330, 40, 18000, -22300, 0, 18230, 60],
  ['zirve patikası, üstünde', -22069.5, 1.7, 17719, -22049, 0, 17757, 60, 'kar'],
];
