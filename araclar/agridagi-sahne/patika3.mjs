import { duraklar as D, kare, yer } from './patika-yer.mjs';
const T = 'Tırmanış patikası', K = 'Küçük Ağrı patikası';
export const PARCA = ['arazi', 'yol', 'donati'];
export const KARELER = [
  ['Eli, başlangıç', D.eli.x - 6, 7, D.eli.z + 12, D.eli.x + 6, 0, D.eli.z - 40, 62],
  ['2. kamp ve pist yanı', D.kamp2.x - 30, 40, D.kamp2.z + 40, D.kayak.x, 0, D.kayak.z + 60, 60],
  kare('Küçük Ağrı, dönemeç', K, yer(K, 23986, -13189) - 16, 0, 1.8, 14, 0, 64),
  kare('Küçük Ağrı, gece', K, yer(K, 23986, -13189) - 60, 0, 1.8, 14, 0, 64, 'gece'),
];
