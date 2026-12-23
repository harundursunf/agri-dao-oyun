// Patikalar (ornek/agridagi-yol.js). Kamera yüksekliği yerden; yerler json'daki hattan bulunur (patika-yer.mjs).
import { kare, yer } from './patika-yer.mjs';
const T = 'Tırmanış patikası', K = 'Küçük Ağrı patikası';
export const PARCA = ['arazi', 'yol', 'donati'];
export const KARELER = [
  kare('1. kampa varırken', T, yer(T, 13083, -16435) - 46, 0.5, 1.9, 40, 0.5),
  ['3.700 m zikzaklar', 13640, 45, -17800, 13740, 0, -18080, 62],
  ['Küçük Ağrı zikzakları', 23800, 50, -13280, 24040, 0, -13560, 62],
  kare('kayak ile zirve arası, yaz', T, yer(T, 14383, -19280) - 45, 0, 1.8, 30, 0.2),
];
