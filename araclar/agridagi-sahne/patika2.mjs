import { duraklar as D, kare, yer } from './patika-yer.mjs';
const T = 'Tırmanış patikası', G = 'Güney rotası', U = 'Uçurum seyir patikası';
export const PARCA = ['arazi', 'yol', 'donati'];
export const KARELER = [
  kare('patika yakından, 2.600 m', T, 2300, 0.2, 1.5, 9, 0, 62),
  kare('güney rotası (OSM), kar', G, yer(G, D.osmKamp2.x, D.osmKamp2.z) - 60, 0, 1.8, 22, 0, 62, 'kar'),
  kare('zikzak dönemeci, 3.700 m', T, yer(T, 13580, -17884) - 9, 0.3, 1.7, 12, 0.1, 62),
  kare('uçurum patikası, gün doğumu', U, yer(U, D.ucurumSeyir.x, D.ucurumSeyir.z) - 160, 0.4, 2, 40, 0, 62, 'gun'),
];
