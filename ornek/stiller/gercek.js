// 5. Gerçekçi gündüz: fiziksel tabanlı malzeme, fiziksel gök ve ondan gelen ortam ışığı, hava pusu,
// kodla üretilen yüzey dokusu. Renkler Doğubayazıt yazının kuru bozkırına, sıvalı/briket binalarına göre.
import * as THREE from 'three';
import { PALET } from '../sahne.js';
import { dokuEkle, gokKur } from './ortak.js';

const yumusak = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

export const gercekPalet = {
  arazi: { yesil: '#7c8150', bozkir: '#a8946a', kahve: '#8a7358', kaya: '#5e534a', gri: '#77726c', kar: '#f2f4f7' },
  yol: { ana: '#3c3b3a', ara: '#444341', sokak: '#4e4c49', servis: '#585551', toprak: '#8b795f', tas: '#7b7266' },
  su: '#4d686c', cizgi: '#d8d5cb',
  cephe: ['#d8cfbf', '#cbbfa8', '#bfb5a5', '#d6c7ad', '#b8afa3', '#c9b59a', '#a9a39b', '#d1c4b8', '#9d9890', '#c4b8a0', '#e0d8cb', '#b3a58f'],
  cati: ['#6f6a64', '#7a746c', '#5e6266', '#7b5446', '#8a8378'],
  tas: '#b8946a', tasCati: '#9a7b58', kavakGovde: '#5a4636', kavakTac: '#566f3a',
  araba: { govde: '#9e3b2b', cam: '#1f262c', krom: '#c9c5bc' },
};

const YERLESIM = new THREE.Color('#a39a8b');
const BAZALT = new THREE.Color('#4b4542'), LAV = new THREE.Color('#6b4535'), BUZUL = new THREE.Color('#e4eef6');
export function gercekAraziRengi(h, tan, r, c, sinif = 0, ek = null) {
  const A = PALET.arazi;
  if (sinif === 80) return c.copy(PALET.su);
  c.copy(A.yesil).lerp(A.bozkir, Math.min(1, Math.max(0, yumusak(1590, 1720, h) * 0.85 + (r - 0.5) * 0.35)));
  if (sinif === 40) c.lerp(A.yesil, 0.55);              // tarla
  else if (sinif === 50) c.lerp(YERLESIM, 0.6);          // yerleşim
  else if (sinif === 60) c.lerp(A.kahve, 0.35);          // çıplak / seyrek
  else if (sinif === 10 || sinif === 20) c.lerp(A.yesil, 0.7).multiplyScalar(0.85); // ağaç, çalı
  c.lerp(A.kahve, yumusak(0.18, 0.4, tan));
  c.lerp(A.kaya, yumusak(0.5, 0.9, tan));
  c.lerp(A.gri, yumusak(2600, 3200, h) * 0.7);
  if (h > 2500) { // volkanik dağ: koyu bazalt, yer yer kızıl lav akıntıları
    c.lerp(BAZALT, yumusak(2500, 3400, h) * 0.7);
    if (r > 0.6) c.lerp(LAV, yumusak(2700, 3900, h) * 0.45);
  }
  // kar sınırı ~4.150 m; kuzey yamaçta ~300 m, vadi/oluklarda ~800 m daha aşağı iner (ışınsal kar dilleri); dik kayada tutmaz
  const sinir = 4150 - 300 * (ek?.kuzey ?? 0) - 800 * (ek?.cukur ?? 0) + (r - 0.5) * 160;
  const kar = yumusak(sinir - 110, sinir + 110, h) * (1 - 0.75 * yumusak(1.0, 1.8, tan));
  c.lerp(A.kar, kar);
  if (h > 4650) c.lerp(BUZUL, 0.5 * (1 - yumusak(1.2, 2, tan))); // zirve buzulu
  return c.multiplyScalar(0.92 + 0.16 * r);
}

export function gercekMalzeme(tur, oz, THREE) {
  const std = (ek) => new THREE.MeshStandardMaterial({ ...oz, metalness: 0, ...ek });
  if (tur === 'arazi') return dokuEkle(std({ flatShading: false, roughness: 0.97 }), [[3, 0.1], [22, 0.12], [160, 0.08]], { sari: 0.5, sariOlcek: 240, kaya: true });
  if (tur === 'yol') return dokuEkle(std({ roughness: 0.9 }), [[1.2, 0.08], [18, 0.06]]);
  if (tur === 'bina') return dokuEkle(std({ roughness: 0.88 }), [[2.5, 0.05]]);
  if (tur === 'agac') return std({ roughness: 0.95 });
  if (tur === 'araba') return std({ roughness: 0.42, metalness: 0.15 });
  return null;
}

export default {
  ad: 'Gerçekçi gündüz',
  palet: gercekPalet,
  araziRengi: gercekAraziRengi,
  malzeme: gercekMalzeme,
  ortam(o) {
    gokKur(o, { yukseklik: 50, azimut: 235, bulaniklik: 2.6, rayleigh: 1.1, mie: 0.004, pozlama: 0.55, gunesGucu: 1.7, ortamGucu: 0.5, sis: '#c2ccd4', sisYogunluk: 2.0e-5 });
    o.gunes.shadow.radius = 2;
  },
};
