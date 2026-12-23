// Patikalar (ornek/agridagi-yol.js). Kamera yüksekliği yerden; yerler json'daki hattan bulunur (patika-yer.mjs).
import { kare, yer } from './patika-yer.mjs';
const T = 'Tırmanış patikası';
export const PARCA = ['arazi', 'yol', 'donati'];
export const KARELER = [
  kare('1. kampa varırken', T, yer(T, 13083, -16435) - 60, 0, 1.8, 14, 0.6),
  ['3.700 m zikzaklar', 13500, 150, -17560, 13740, 0, -18080, 55],
  ['Küçük Ağrı zikzakları', 23640, 150, -13040, 24030, 0, -13540, 58],
  kare('kayak ile zirve arası, yaz', T, yer(T, 14383, -19280) - 60, 0, 1.7, 12, 0.2),
];
